export class AvaliacaoTrl {

  id!: number;
  nivelAlcancado!: string;
  descricaoNivelAlcancado!: string;
  dicaParaProximoNivel!: string;
  resultadoPorBloco!: { [bloco: string]: boolean };
  totalAcertadoPorBloco!: { [bloco: string]: number };
}
