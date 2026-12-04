import type { Garagem, Servico } from './types';

type ModeloServico = Omit<Servico, 'ultimaData' | 'ultimoKm'>;

/**
 * Itens de manutenção com os intervalos do plano Toyota para o RAV4 2.0 CVT
 * (revisão a cada 10 mil km ou 12 meses). Sem nenhum dado pessoal.
 */
const MODELOS: ModeloServico[] = [
  { id: 'oleo', ordem: 1, item: 'Óleo e filtro de óleo', intervaloKm: 10000, intervaloMeses: 12, obs: 'Manual: 10 mil km ou 12 meses (5 mil km ou 6 meses em uso severo)' },
  { id: 'filtro_ar', ordem: 2, item: 'Filtro de ar do motor', intervaloKm: 20000, intervaloMeses: 24, obs: 'Manual: inspecionar a cada revisão, trocar revisão sim, revisão não' },
  { id: 'filtro_cabine', ordem: 3, item: 'Filtro de cabine (ar-condicionado)', intervaloKm: 10000, intervaloMeses: 12, obs: 'Manual: inspecionar a cada revisão' },
  { id: 'rodizio', ordem: 4, item: 'Rodízio e alinhamento', intervaloKm: 10000, intervaloMeses: 12, obs: 'Manual: inspecionar pneus a cada revisão' },
  { id: 'pastilhas', ordem: 5, item: 'Pastilhas de freio (inspeção e limpeza)', intervaloKm: 10000, intervaloMeses: 12, obs: 'Manual: inspecionar a cada revisão' },
  { id: 'bateria', ordem: 6, item: 'Bateria', intervaloKm: null, intervaloMeses: 36, obs: 'Costuma durar de 2 a 4 anos' },
  { id: 'pneus', ordem: 7, item: 'Pneus (troca)', intervaloKm: 45000, intervaloMeses: 60, obs: '' },
  { id: 'cvt', ordem: 8, item: 'Fluido do câmbio CVT', intervaloKm: 80000, intervaloMeses: 48, obs: 'Manual: 80 mil km ou 48 meses em uso severo' },
  { id: 'arrefecimento', ordem: 9, item: 'Líquido de arrefecimento', intervaloKm: 160000, intervaloMeses: null, obs: 'Manual: primeira troca aos 160 mil km, depois a cada 80 mil km' },
  { id: 'fluido_freio', ordem: 10, item: 'Fluido de freio', intervaloKm: 40000, intervaloMeses: 48, obs: 'Manual: 40 mil km ou 48 meses' },
  { id: 'velas', ordem: 11, item: 'Velas de ignição', intervaloKm: 100000, intervaloMeses: 120, obs: 'Manual: 100 mil km' },
];

export const garagemVazia = (): Garagem => ({
  versao: 1,
  veiculo: 'Meu carro',
  ultimoBackup: null,
  servicos: MODELOS.map((m) => ({ ...m, ultimaData: null, ultimoKm: null })),
  odometro: [],
  abastecimentos: [],
  contas: [],
  anotacoes: [],
  historico: [],
});

export const novoId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
