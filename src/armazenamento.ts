import { get, set } from 'idb-keyval';
import { garagemVazia } from './catalogo';
import { lerGaragem } from './validacao';
import type { Garagem } from './types';

const CHAVE = 'garagem-v1';

export const carregarGaragem = async (): Promise<Garagem> => {
  const salvo: unknown = await get(CHAVE);
  if (salvo === undefined) return garagemVazia();
  return lerGaragem(salvo) ?? garagemVazia();
};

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
