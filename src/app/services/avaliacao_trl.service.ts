import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { BlocoPergunta } from "../models/bloco_pergunta";
import { AvaliacaoTrlDTO } from "../interfaces/avaliacao_trl_dto";
import { AvaliacaoTrl } from "../models/avaliacao_trl";

@Injectable({ providedIn: 'root' })
export class AvaliacaoTrlService {

  private baseURL: string = 'https://calculadora-trl-backend-production.up.railway.app';

  constructor(private http: HttpClient) { }

  // armazenar em memória
  private _lastSubmission: any = null;

  // chave para sessionStorage (opcional)
  private readonly LAST_SUBMISSION_KEY = 'trl_last_submission_v1';

  setLastSubmission(dto: any): void {
    this._lastSubmission = dto;
    try {
      sessionStorage.setItem(this.LAST_SUBMISSION_KEY, JSON.stringify(dto));
    } catch (e) {
      // se sessionStorage indisponível, apenas mantenha em memória
      console.warn('Não foi possível salvar em sessionStorage', e);
    }
  }

  getLastSubmission(): any {
    if (this._lastSubmission) return this._lastSubmission;
    try {
      const raw = sessionStorage.getItem(this.LAST_SUBMISSION_KEY);
      if (raw) {
        this._lastSubmission = JSON.parse(raw);
        return this._lastSubmission;
      }
    } catch (e) {
      // ignore
    }
    return this._lastSubmission;
  }

  clearLastSubmission(): void {
    this._lastSubmission = null;
    try { sessionStorage.removeItem(this.LAST_SUBMISSION_KEY); } catch {}
  }

  getPerguntas(): Observable<BlocoPergunta[]> {
      return this.http.get<BlocoPergunta[]>(`${this.baseURL}/avaliacao-trl/perguntas`);
  }

  save(avaliacaoTrl: AvaliacaoTrlDTO): Observable<AvaliacaoTrl> {
      const avaliacaoTrlDTO = {
          formulario: avaliacaoTrl.formulario
      }

      return this.http.post<AvaliacaoTrl>(`${this.baseURL}/avaliacao-trl/avaliar-nivel-trl`, avaliacaoTrlDTO);
  }
}
