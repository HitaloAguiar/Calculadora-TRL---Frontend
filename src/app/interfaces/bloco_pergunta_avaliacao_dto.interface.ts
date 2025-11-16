import { PerguntaAvaliacaoDTO } from "./pergunta_avaliacao_dto.interface";

export interface BlocoPerguntaAvaliacaoDTO {

  idBlocoPergunta: number;
  perguntas: PerguntaAvaliacaoDTO[];
}
