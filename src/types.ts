export interface Servico {
  id: string;
  ordem: number;
  item: string;
  ultimaData: string | null;
  ultimoKm: number | null;
  intervaloKm: number | null;
  intervaloMeses: number | null;
  obs: string;
}

export interface LeituraKm {
  id: string;
  data: string;
  km: number;
}

export interface Abastecimento {
  id: string;
  data: string;
  km: number;
  litros: number;
  valor: number;
}

export interface Conta {
  id: string;
  ordem: number;
  item: string;
  vencimento: string | null;
  valor: number | null;
  pago: boolean;
  obs: string;
  /** Quando paga, cria a conta do ano seguinte (IPVA, licenciamento, seguro…). */
  repete: boolean;
  /** Id da conta que gerou esta (quando veio de uma conta que se repete). */
  origem: string | null;
}

export interface Anotacao {
  id: string;
  texto: string;
  data: string;
  resolvido: boolean;
}

export interface RegistroServico {
  id: string;
  itemId: string;
  item: string;
  data: string;
  km: number | null;
  valor: number | null;
  obs: string;
}

export interface Garagem {
  versao: 1;
  veiculo: string;
  ultimoBackup: string | null;
  servicos: Servico[];
  odometro: LeituraKm[];
  abastecimentos: Abastecimento[];
  contas: Conta[];
  anotacoes: Anotacao[];
  historico: RegistroServico[];
}

export type SituacaoItem = 'Vencido' | 'Perto de vencer' | 'Em dia' | 'Sem registro';

export interface SituacaoServico {
  id: string;
  proximoKm: number | null;
  proximaData: string | null;
  faltaKm: number | null;
  faltaDias: number | null;
  previsao: string | null;
  vencePor: 'km' | 'data' | null;
  uso: number | null;
  situacao: SituacaoItem;
}

export type Pendencia =
  | { tipo: 'item'; id: string; ref: string; titulo: string; detalhe: string; peso: number }
  | { tipo: 'conta'; id: string; ref: string; titulo: string; detalhe: string; peso: number }
  | { tipo: 'nota'; id: string; ref: string; titulo: string; detalhe: string; peso: number }
  | { tipo: 'backup'; id: string; ref: string; titulo: string; detalhe: string; peso: number };
