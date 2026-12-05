import { del, get, keys, set } from 'idb-keyval';
import { garagemVazia } from './catalogo';
import { lerGaragem } from './validacao';
import type { Garagem } from './types';

const CHAVE = 'garagem-v1';
const PREFIXO_COPIA = 'garagem-v1-copia-';

/** Os dados salvos existem, mas não deu para ler nada deles. Nada foi apagado. */
export class DadosIlegiveis extends Error {
  constructor() {
    super('Os dados salvos no aparelho não puderam ser lidos.');
    this.name = 'DadosIlegiveis';
  }
}

/**
 * Lê os dados do aparelho sem nunca trocá-los por uma garagem vazia.
 * Se algum registro estiver fora do formato, guarda uma cópia intacta do que estava salvo
 * e abre só com os registros válidos. Se nada puder ser lido, lança DadosIlegiveis.
 */
export const carregarGaragem = async (): Promise<Garagem> => {
  const salvo: unknown = await get(CHAVE);
  if (salvo === undefined) return garagemVazia();
  const lido = lerGaragem(salvo);
  if (lido) return lido;

  await set(`${PREFIXO_COPIA}${new Date().toISOString()}`, salvo);
  const parcial = lerGaragem(salvo, { tolerante: true });
  if (parcial) return parcial;
  throw new DadosIlegiveis();
};

/** O conteúdo bruto salvo no aparelho, sem validação (para baixar quando não dá para abrir). */
export const lerDadosBrutos = (): Promise<unknown> => get(CHAVE);

export interface CopiaSeguranca {
  chave: string;
  /** Quando a cópia foi feita (ISO). */
  feitaEm: string;
}

/** Cópias guardadas quando os dados do aparelho tinham registros fora do formato. */
export const listarCopias = async (): Promise<CopiaSeguranca[]> =>
  (await keys())
    .filter((k): k is string => typeof k === 'string' && k.startsWith(PREFIXO_COPIA))
    .map((chave) => ({ chave, feitaEm: chave.slice(PREFIXO_COPIA.length) }))
    .sort((a, b) => b.feitaEm.localeCompare(a.feitaEm));

export const lerCopia = (chave: string): Promise<unknown> => get(chave);

export const apagarCopia = (chave: string): Promise<void> => del(chave);

export const salvarGaragem = async (g: Garagem): Promise<Garagem> => {
  await set(CHAVE, g);
  return g;
};

/** Pede ao navegador para não apagar os dados quando faltar espaço. */
export const pedirArmazenamentoPersistente = async (): Promise<boolean> => {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
};
