import { Component, OnInit, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';

import { AvaliacaoTrlService } from '../services/avaliacao_trl.service';
import { BlocoPergunta } from '../models/bloco_pergunta';
import { Pergunta } from '../models/pergunta';
import { AvaliacaoTrlDTO } from '../interfaces/avaliacao_trl_dto';
import { BlocoPerguntaAvaliacaoDTO } from '../interfaces/bloco_pergunta_avaliacao_dto.interface';
import { PerguntaAvaliacaoDTO } from '../interfaces/pergunta_avaliacao_dto.interface';

import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatRadioModule } from '@angular/material/radio';
import { MatDividerModule } from '@angular/material/divider';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA } from '@angular/material/dialog';

import { Router } from '@angular/router';

/* Dialog Component imports */
import { MatDialogRef } from '@angular/material/dialog';
import { MatDialogActions, MatDialogTitle, MatDialogContent } from '@angular/material/dialog';

interface FlatQuestion {
  idPergunta: number;
  descricao: string;
  explicacao?: string;
  idBlocoPerguntaOriginal?: number | null;
}

@Component({
  selector: 'app-avaliacao-trl-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatProgressBarModule,
    MatRadioModule,
    MatDividerModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule
  ],
  templateUrl: './avaliacao-trl-form.component.html',
  styleUrls: ['./avaliacao-trl-form.component.css']
})
export class AvaliacaoTrlFormComponent implements OnInit {
  // raw structure from backend (kept for grouping on send)
  blocos: BlocoPergunta[] = [];

  // flattened questions for single-list UI
  flatQuestions: FlatQuestion[] = [];

  carregando = false;
  erro: string | null = null;
  mensagemSucesso: string | null = null;

  // Reactive form: questions = FormArray of controls
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private service: AvaliacaoTrlService,
    private router: Router,
    private dialog: MatDialog
  ) {
    this.form = this.fb.group({
      questions: this.fb.array([])
      // removed grauTolerancia control
    });
  }

  ngOnInit(): void {
    this.carregarPerguntas();
  }

  /** getters */
  get questionsFormArray(): FormArray {
    return this.form.get('questions') as FormArray;
  }

  questionControl(index: number): FormControl {
    return this.questionsFormArray.at(index) as FormControl;
  }

  carregarPerguntas(): void {
    this.carregando = true;
    this.erro = null;
    this.mensagemSucesso = null;

    this.service.getPerguntas().subscribe({
      next: (blocos) => {
        this.blocos = (blocos || []);
        // flatten all perguntas into a single array while preserving their ids and explanation
        const flat: FlatQuestion[] = [];
        this.blocos.forEach(b => {
          (b.listaPerguntas || []).forEach((p: Pergunta) => {
            flat.push({
              idPergunta: p.idPergunta,
              descricao: p.descricao,
              explicacao: (p as any).explicacao ?? '', // novo campo vindo do backend
              idBlocoPerguntaOriginal: b.idBlocoPergunta
            });
          });
        });
        this.flatQuestions = flat;

        // build FormArray controls (one control per question), with Validators.required
        const arr = this.fb.array(this.flatQuestions.map(() => this.fb.control(null, Validators.required)));
        this.form.setControl('questions', arr);

        const navStateSubmitted = (history && history.state && history.state.submitted) ? history.state.submitted : null;

        if (navStateSubmitted) {
          this.populateFromSubmission(navStateSubmitted);
        } else {
          // fallback: tentar obter da service
          const last = (this.service as any).getLastSubmission ? (this.service as any).getLastSubmission() : null;
          if (last) {
            this.populateFromSubmission(last);
          }
        }

        this.carregando = false;
      },
      error: (err) => {
        console.error('Erro ao carregar perguntas', err);
        this.erro = 'Erro ao carregar perguntas. Veja console para detalhes.';
        this.carregando = false;
      }
    });
  }

  contarRespondidas(): number {
    return this.questionsFormArray.controls.reduce((acc, c) => acc + (c.value !== null && c.value !== undefined ? 1 : 0), 0);
  }

  totalPerguntas(): number {
    return this.flatQuestions.length;
  }

  todasRespondidas(): boolean {
    return this.form.valid && this.totalPerguntas() > 0;
  }

  marcarTudoTouched(): void {
    this.questionsFormArray.controls.forEach(c => c.markAsTouched());
    // removed grauTolerancia touch - não existe mais
  }

  /**
   * Reseta todas as respostas do formulário:
   */
  resetAnswers(clearSavedSubmission = true): void {
    if (!this.form || !this.questionsFormArray) return;

    this.questionsFormArray.controls.forEach(ctrl => {
      ctrl.setValue(null);
      ctrl.markAsPristine();
      ctrl.markAsUntouched();
      ctrl.updateValueAndValidity();
    });

    this.erro = null;
    this.mensagemSucesso = null;

    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.form.updateValueAndValidity();

    try {
      const svcAny = (this.service as any);
      if (clearSavedSubmission && typeof svcAny.clearLastSubmission === 'function') {
        svcAny.clearLastSubmission();
      }
    } catch (e) {
      console.warn('clearLastSubmission indisponível', e);
    }
  }

  montarDto(): AvaliacaoTrlDTO {
    const formulario: BlocoPerguntaAvaliacaoDTO[] = this.blocos.map((bloco) => {
      const perguntasDto: PerguntaAvaliacaoDTO[] = (bloco.listaPerguntas || []).map((p) => {
        const flatIndex = this.flatQuestions.findIndex(fq => fq.idPergunta === p.idPergunta);
        let respostaNum = 0;
        if (flatIndex >= 0 && this.questionsFormArray.at(flatIndex)) {
          const val = this.questionControl(flatIndex).value;
          respostaNum = (val === null || val === undefined) ? 0 : Number(val);
        }
        return { idPergunta: p.idPergunta, resposta: respostaNum };
      });

      return {
        idBlocoPergunta: bloco.idBlocoPergunta,
        perguntas: perguntasDto
      };
    });

    return { formulario } as AvaliacaoTrlDTO;
  }

  enviarAvaliacao(): void {
    this.erro = null;
    this.mensagemSucesso = null;

    this.marcarTudoTouched();

    if (!this.form.valid) {
      this.erro = 'Por favor responda todas as perguntas antes de enviar.';
      return;
    }

    const dto = this.montarDto();

    this.service.setLastSubmission(dto); // garante disponibilidade

    this.carregando = true;
    this.service.save(dto).subscribe({
      next: (resp) => {
        this.carregando = false;
        this.mensagemSucesso = 'Avaliação enviada com sucesso.';
        console.log('Resultado do backend:', resp);

        try {
          const sAny = (this.service as any);
          if (typeof sAny.setResultado === 'function') {
            sAny.setResultado(resp);
          }
        } catch (e) {
          console.warn('setResultado unavailable or failed', e);
        }

        this.router.navigate(['/resultado'], { state: { result: resp, submitted: dto } });
      },
      error: (err) => {
        this.carregando = false;
        console.error('Erro ao enviar avaliação', err);
        this.erro = 'Erro ao enviar avaliação. Veja console para detalhes.';
      }
    });
  }

  respostaTexto(index: number): string {
    const v = this.questionControl(index).value;
    return v === 1 || v === '1' ? 'Sim' : (v === 0 || v === '0' ? 'Não' : '—');
  }

  private populateFromSubmission(submitted: any): void {
    if (!submitted || !Array.isArray(submitted.formulario)) return;

    const respostaMap = new Map<number, any>();
    submitted.formulario.forEach((b: any) => {
      (b.perguntas || []).forEach((p: any) => {
        respostaMap.set(Number(p.idPergunta), p.resposta);
      });
    });

    this.flatQuestions.forEach((fq, idx) => {
      const ctrl = this.questionsFormArray.at(idx);
      if (ctrl) {
        const val = respostaMap.has(fq.idPergunta) ? respostaMap.get(fq.idPergunta) : null;
        ctrl.setValue(val);
      }
    });
  }

  /**
   * Abre dialog simples com a explicação da pergunta
   */
  openExplanation(index: number): void {
    const q = this.flatQuestions[index];
    const text = (q && q.explicacao) ? q.explicacao : 'Sem explicação disponível para esta pergunta.';
    this.dialog.open(QuestionExplanationDialog, {
      data: { text },
      width: '520px'
    });
  }
}


/**
 * Dialog component simples para mostrar explicação.
 * Componente standalone para uso direto com MatDialog.open(...)
 */
@Component({
  selector: 'app-question-explanation-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatButtonModule,
    MatIconModule
  ],
  template: `
    <h2 mat-dialog-title>
      Explicação
    </h2>

    <mat-dialog-content class="dialog-content">
      @if (data.text) {

        <div>
          <div [innerHTML]="data.text"></div>
        </div>
      } @else {

        <ng-template #sem>
          <div>Sem explicação disponível.</div>
        </ng-template>
      }
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-stroked-button mat-dialog-close>Fechar</button>
    </mat-dialog-actions>
  `
})
export class QuestionExplanationDialog {
  constructor(@Inject(MAT_DIALOG_DATA) public data: { text: string }) {}
}
