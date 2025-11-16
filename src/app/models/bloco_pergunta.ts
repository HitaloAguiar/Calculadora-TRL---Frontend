import { Pergunta } from "./pergunta";

export class BlocoPergunta {

  idBlocoPergunta!: number;
  titulo!: string;
  subtitulo!: string;
  descricao!: string;
  dicaParaAlcancarNivel!: string;
  totalPerguntas!: number;
  listaPerguntas!: Pergunta[];
}
