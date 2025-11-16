import { AvaliacaoTrl } from "./avaliacao_trl";
import { BlocoPergunta } from "./bloco_pergunta";

export class BlocoPerguntaAvaliacao {

  idBlocoPergunta!: number;
  avaliacaoTrl!: AvaliacaoTrl;
  blocoPergunta!: BlocoPergunta;
  totalRespostasSim!: number;
}
