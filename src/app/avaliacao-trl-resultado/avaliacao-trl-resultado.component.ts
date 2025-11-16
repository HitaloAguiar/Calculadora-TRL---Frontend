import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { catchError, of } from 'rxjs';

import { AvaliacaoTrlService } from '../services/avaliacao_trl.service';
import { BlocoPergunta } from '../models/bloco_pergunta';
import { AvaliacaoTrl } from '../models/avaliacao_trl';

/* Material */
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from "@angular/material/form-field";

type ResultadoPorBlocoMap = { [key: string]: boolean };
type TotaisPorBlocoMap = { [key: string]: number };

interface BlocoPerformance {
  idBlocoPergunta: number;
  titulo?: string;
  percentual: number;
  respostasPositivas: number;
  totalPerguntas: number;
}

interface PerguntaNegativa {
  idPergunta: number;
  descricao: string;
  idBlocoPergunta: number;
}

@Component({
  selector: 'app-avaliacao-trl-resultado',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatProgressBarModule,
    MatListModule,
    MatIconModule,
    MatChipsModule,
    MatButtonModule,
    MatDividerModule,
    MatExpansionModule,
    MatFormFieldModule
],
  templateUrl: './avaliacao-trl-resultado.component.html',
  styleUrls: ['./avaliacao-trl-resultado.component.css']
})
export class AvaliacaoTrlResultadoComponent implements OnInit {

  loading = false;
  error: string | null = null;

  // the result object returned by the backend (AvaliacaoTrl)
  result?: AvaliacaoTrl | null;

  // blocos (questions metadata) we fetch to show descriptions and counts
  blocos: BlocoPergunta[] = [];

  // derived performance by bloco (used to show bars)
  desempenho: BlocoPerformance[] = [];

  // tips/dicas, either from backend or computed locally
  dicas: string[] = [];

  // perguntas negativas (if we can reconstruct from submitted DTO)
  perguntasNegativas: PerguntaNegativa[] = [];

  // estrutura pronta para mostrar accordions por TRL (1..9)
  dicasPorBloco: { id: number; titulo: string; itens: string[] }[] = [];

  constructor(private service: AvaliacaoTrlService, private router: Router) {}

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading = true;
    this.error = null;

    // 1) try to read result from navigation state (when redirected after POST)
    const navState: any = (history && (history.state || {})) || {};
    const stateResult: AvaliacaoTrl | undefined = navState?.result;
    const stateSubmitted = navState?.submitted; // optional: the DTO we sent

    if (stateResult) {
      this.result = stateResult;
      // concurrently fetch blocos to compute percentages & tips
      this.service.getPerguntas().pipe(
        catchError(err => {
          console.warn('Erro ao buscar blocos para tela de resultado', err);
          return of([] as any[]);
        })
      ).subscribe((blocos: BlocoPergunta[]) => {
        this.blocos = blocos || [];
        this.computeDesempenho();
        // if submitted DTO is available in state, compute perguntasNegativas using it
        if (stateSubmitted) {
          this.computeNegativesFromSubmitted(stateSubmitted);
          this.generateTipsFromNegatives();
        } else {
          // fallback: generate suggestions by bloco using result maps
          this.generateTipsFromResult();
        }
        // monta a estrutura de accordions por bloco
        this.buildDicasPorBloco();
        this.loading = false;
      });
      return;
    }

    // 2) fallback: try to get a stored result from the service (if your service exposes getResultado)
    const svcAny = (this.service as any);
    if (typeof svcAny.getResultado === 'function') {
      const maybe = svcAny.getResultado();
      const obs = (maybe && typeof maybe.subscribe === 'function') ? maybe : of(maybe);
      (obs as any).pipe?.(catchError((e:any) => { this.error = 'Erro ao recuperar resultado'; this.loading = false; return of(null); }));
      (obs as any).subscribe((res: AvaliacaoTrl | null) => {
        if (!res) {
          this.error = 'Nenhum resultado disponível. Faça uma avaliação primeiro.';
          this.loading = false;
          return;
        }
        this.result = res;
        // load blocos and compute
        this.service.getPerguntas().pipe(
          catchError(err => { console.warn(err); return of([] as any[]); })
        ).subscribe((blocos: BlocoPergunta[]) => {
          this.blocos = blocos || [];
          this.computeDesempenho();
          this.generateTipsFromResult();
          this.buildDicasPorBloco();
          this.loading = false;
        });
      });
      return;
    }

    // 3) nothing available
    this.error = 'Nenhum resultado disponível. Faça uma avaliação primeiro.';
    this.loading = false;
  }

  // compute desempenho[] (percentual) using this.result.totalAcertadoPorBloco and this.blocos
  private computeDesempenho(): void {
    this.desempenho = [];

    if (!this.blocos || !this.result) return;

    // tenta obter os totais por bloco do resultado (nomes comuns)
    const rawTotals = (this.result as any).totalAcertadoPorBloco ?? (this.result as any).totalPorBloco ?? null;
    const totalsMap = this.normalizeTotals(rawTotals);

    this.blocos.forEach(b => {
      const total = (b.listaPerguntas && b.listaPerguntas.length) ? b.listaPerguntas.length : (b.totalPerguntas || 0);

      const candidates = [
        String(b.idBlocoPergunta),
        'TRL' + String(b.idBlocoPergunta),
        String(b.titulo),
        String(b.idBlocoPergunta)
      ];

      let acertos = 0;
      for (const c of candidates) {
        if (c === 'undefined' || c === 'null') continue;
        if (totalsMap.hasOwnProperty(c)) {
          acertos = Number(totalsMap[c]) || 0;
          break;
        }
      }

      if (acertos === 0) {
        const fallbackKey = Object.keys(totalsMap).find(k => {
          const m = String(k).match(/\d+/);
          return m && Number(m[0]) === Number(b.idBlocoPergunta);
        });
        if (fallbackKey) acertos = Number(totalsMap[fallbackKey]) || 0;
      }

      const percentual = total > 0 ? Math.round((acertos / total) * 100) : 0;
      const percentualClamped = Math.max(0, Math.min(100, Number(percentual) || 0));

      this.desempenho.push({
        idBlocoPergunta: b.idBlocoPergunta,
        titulo: b.titulo,
        percentual: percentualClamped,
        respostasPositivas: acertos,
        totalPerguntas: total
      });
    });
  }

  // if submitted DTO was passed via state, reconstruct which perguntas were marked "Não"
  private computeNegativesFromSubmitted(submitted: any): void {
    this.perguntasNegativas = [];
    if (!submitted || !Array.isArray(submitted.formulario)) return;

    submitted.formulario.forEach((b: any) => {
      (b.perguntas || []).forEach((p: any) => {
        // considera que resposta 0 -> "Não"
        if (p.resposta === 0 || p.resposta === '0') {
          const descricao = this.findPerguntaDescricao(p.idPergunta) || `Pergunta ${p.idPergunta}`;
          this.perguntasNegativas.push({
            idPergunta: p.idPergunta,
            descricao,
            idBlocoPergunta: b.idBlocoPergunta
          });
        }
      });
    });
  }

  // fallback tips generator when we don't have submitted answers: suggest blocks where result false
  private generateTipsFromResult(): void {
    this.dicas = [];

    const rawResultado = (this.result as any).resultadoPorBloco ?? {};
    const booleanMap = this.normalizeBooleanMap(rawResultado);

    Object.keys(booleanMap).forEach(k => {
      const blocoId = Number(k);
      const ok = booleanMap[blocoId];
      if (!ok) {
        const titulo = this.findBlockTitle(blocoId);
        this.dicas.push(`Revise as perguntas do nível ${titulo}. Aumentar respostas positivas nesse bloco ajuda a evoluir o TRL.`);
      }
    });

    if (this.dicas.length === 0) {
      this.dicas.push('Nenhuma dica específica disponível. Considere revisar as etapas iniciais do desenvolvimento.');
    }
  }

  // when we know negative questions, create tips grouped by bloco
  private generateTipsFromNegatives(): void {
    this.dicas = [];
    const grouped = new Map<number, PerguntaNegativa[]>();
    this.perguntasNegativas.forEach(p => {
      const arr = grouped.get(p.idBlocoPergunta) || [];
      arr.push(p);
      grouped.set(p.idBlocoPergunta, arr);
    });

    grouped.forEach((arr, blocoId) => {
      const blocoTitle = this.findBlockTitle(blocoId);
      // para cada pergunta, adicionar uma dica individual
      arr.forEach(q => {
        this.dicas.push(`No nível ${blocoTitle}: ${q.descricao}`);
      });
    });

    if (this.dicas.length === 0) {
      this.dicas.push('Parabéns! Você atingiu o TRL9, esse é o nível máximo que é possível alcançar.');
    }
  }

  private findPerguntaDescricao(idPergunta: number): string | undefined {
    for (const b of this.blocos || []) {
      const p = (b.listaPerguntas || []).find(pp => pp.idPergunta === idPergunta);
      if (p) return p.descricao;
    }
    return undefined;
  }

  private findBlockTitle(idBloco: number): string {
    const b = (this.blocos || []).find(x => x.idBlocoPergunta === idBloco);
    if (!b) return `TRL${idBloco}`;
    return b.titulo || `TRL ${idBloco}`;
  }

  // choose color for progress bar
  progressColor(p: number): 'primary' | 'accent' | 'warn' {
    if (p >= 75) return 'primary';
    if (p >= 40) return 'accent';
    return 'warn';
  }

  voltar(): void {
    // prioriza history.state.submitted, senão service.getLastSubmission()
    const navSubmitted = history && history.state ? history.state.submitted : null;
    const submitted = navSubmitted || ((this.service as any).getLastSubmission ? (this.service as any).getLastSubmission() : null);
    if (submitted) {
      this.router.navigate(['/'], { state: { submitted } });
    } else {
      this.router.navigate(['/']);
    }
  }

  // novo helper: normaliza diferentes formatos que o backend pode devolver em totalAcertadoPorBloco
  private normalizeTotals(raw: any): Record<string, number> {
    const map: Record<string, number> = {};
    if (!raw) return map;

    if (typeof raw === 'object' && !Array.isArray(raw)) {
      Object.keys(raw).forEach(k => {
        const v = raw[k];
        const num = Number(v ?? 0) || 0;
        map[String(k)] = num;
        const m = String(k).match(/\d+/);
        if (m) {
          map[m[0]] = num;
          map['TRL' + m[0]] = num;
        }
      });
      return map;
    }

    if (Array.isArray(raw) && raw.every(x => typeof x === 'number' || !isNaN(Number(x)))) {
      raw.forEach((val: any, idx: number) => {
        const keyNum = String(idx + 1);
        const trlKey = 'TRL' + (idx + 1);
        const vnum = Number(val) || 0;
        map[keyNum] = vnum;
        map[trlKey] = vnum;
      });
      return map;
    }

    if (Array.isArray(raw)) {
      raw.forEach((item: any) => {
        if (!item) return;
        const id = item.idBlocoPergunta ?? item.id ?? item.bloco ?? item.blockId;
        const v = item.totalAcertado ?? item.acertos ?? item.count ?? item.value ?? 0;
        if (id !== undefined && id !== null) {
          const idStr = String(id);
          const num = Number(v) || 0;
          map[idStr] = num;
          map['TRL' + idStr] = num;
        }
      });
      return map;
    }

    return map;
  }

  private normalizeBooleanMap(raw: any): Record<number, boolean> {
    const map: Record<number, boolean> = {};
    if (!raw) return map;

    if (Array.isArray(raw)) {
      raw.forEach((val, idx) => {
        map[idx + 1] = Boolean(val);
      });
      return map;
    }

    if (typeof raw === 'object') {
      Object.keys(raw).forEach(k => {
        const val = raw[k];
        const m = String(k).match(/\d+/);
        if (m) {
          const id = Number(m[0]);
          map[id] = Boolean(val);
        } else {
          const n = Number(k);
          if (!isNaN(n)) map[n] = Boolean(val);
        }
      });
    }

    return map;
  }

  /**
   * Constrói a estrutura `dicasPorBloco` com 9 blocos (TRL1..TRL9).
   * - se houver perguntas negativas, cada item do accordion é uma pergunta negativa;
   * - senão, se resultadoPorBloco indicar falha para um bloco, colocamos uma dica genérica naquele bloco;
   * - caso contrário, mostra "Nenhuma dica específica".
   */
  private buildDicasPorBloco(): void {
    this.dicasPorBloco = [];

    // agrupa perguntas negativas por bloco (se houver)
    const grouped = new Map<number, PerguntaNegativa[]>();
    (this.perguntasNegativas || []).forEach(p => {
      const arr = grouped.get(p.idBlocoPergunta) || [];
      arr.push(p);
      grouped.set(p.idBlocoPergunta, arr);
    });

    // normaliza resultadoPorBloco para decidir fallback quando necessário
    const rawResultado = (this.result as any)?.resultadoPorBloco ?? {};
    const booleanMap = this.normalizeBooleanMap(rawResultado);

    for (let id = 1; id <= 9; id++) {
      const titulo = this.findBlockTitle(id);
      const arr = grouped.get(id) || [];
      const itens: string[] = [];

      if (arr.length) {
        arr.forEach(q => itens.push(q.descricao));
      } else {
        // fallback: se resultadoPorBloco indicar false -> adiciona dica genérica
        if (booleanMap && booleanMap[id] === false) {
          itens.push(`Revise as perguntas do nível ${titulo}. Aumentar respostas positivas nesse bloco ajuda a evoluir o TRL.`);
        }
      }

      this.dicasPorBloco.push({
        id,
        titulo,
        itens
      });
    }
  }
}
