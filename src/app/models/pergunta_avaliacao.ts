import { AvaliacaoTrl } from "./avaliacao_trl";
import { Pergunta } from "./pergunta";

export class PerguntaAvaliacao {

  idPerguntaAvaliacao!: number;
  avaliacaoTrl!: AvaliacaoTrl;
  pergunta!: Pergunta;
  resposta!: number;
}
