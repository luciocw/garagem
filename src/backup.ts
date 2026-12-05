import { hojeIso } from './datas';
import { lerGaragem } from './validacao';
import type { Garagem } from './types';

export const nomeArquivoBackup = (agora: Date = new Date()): string => `garagem-backup-${hojeIso(agora)}.json`;

export const baixarJson = (conteudo: unknown, nomeArquivo: string): void => {
  const blob = new Blob([JSON.stringify(conteudo, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const baixarBackup = (g: Garagem): void => baixarJson(g, nomeArquivoBackup());

export type ResultadoCompartilhar = 'compartilhado' | 'cancelado' | 'indisponivel';

/** Abre a folha de compartilhar do celular. Distingue "a pessoa cancelou" de "o aparelho não permite". */
export const compartilharBackup = async (g: Garagem): Promise<ResultadoCompartilhar> => {
  const arquivo = new File([JSON.stringify(g, null, 2)], nomeArquivoBackup(), { type: 'application/json' });
  if (!navigator.canShare?.({ files: [arquivo] })) return 'indisponivel';
  try {
    await navigator.share({ files: [arquivo], title: 'Backup da Garagem' });
    return 'compartilhado';
  } catch (erro) {
    return erro instanceof DOMException && erro.name === 'AbortError' ? 'cancelado' : 'indisponivel';
  }
};

export type ResultadoImportacao = { ok: true; garagem: Garagem } | { ok: false; erro: string };

export const lerArquivoBackup = async (arquivo: File): Promise<ResultadoImportacao> => {
  const conteudo = await arquivo.text();
  let json: unknown;
  try {
    json = JSON.parse(conteudo);
  } catch {
    return { ok: false, erro: 'O arquivo não é um JSON válido.' };
  }
  const garagem = lerGaragem(json);
  if (!garagem) return { ok: false, erro: 'O arquivo não parece um backup da Garagem.' };
  return { ok: true, garagem };
};
