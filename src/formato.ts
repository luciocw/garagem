const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const umaCasa = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const duasCasas = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const TRACO = '—';

export const fmtKm = (n: number | null): string => (n === null ? TRACO : `${inteiro.format(n)} km`);
export const fmtInt = (n: number | null): string => (n === null ? TRACO : inteiro.format(n));
export const fmtDec1 = (n: number | null): string => (n === null ? TRACO : umaCasa.format(n));
export const fmtDec2 = (n: number | null): string => (n === null ? TRACO : duasCasas.format(n));
export const fmtReais = (n: number | null): string => (n === null ? TRACO : reais.format(n));

export const fmtData = (iso: string | null): string => {
  if (!iso) return TRACO;
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
};

export const fmtMesAno = (iso: string | null): string => {
  if (!iso) return TRACO;
  const [y, m] = iso.split('-');
  const mes = MESES[Number(m) - 1];
  return mes ? `${mes}/${y}` : TRACO;
};

export const fmtHojeCurto = (agora: Date = new Date()): string =>
  `${DIAS[agora.getDay()] ?? ''}, ${String(agora.getDate()).padStart(2, '0')}/${String(agora.getMonth() + 1).padStart(2, '0')}`;

export const semParenteses = (texto: string): string => texto.replace(/\s*\(.*\)$/, '');

export const minusculaInicial = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);
