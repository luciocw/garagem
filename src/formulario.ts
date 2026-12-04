/** Lê campos de um FormData sem conversões inseguras. */
export const campoTexto = (dados: FormData, nome: string): string => {
  const v = dados.get(nome);
  return typeof v === 'string' ? v.trim() : '';
};

export const campoNumero = (dados: FormData, nome: string): number | null => {
  const t = campoTexto(dados, nome).replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};
