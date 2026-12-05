export const DIA_MS = 86_400_000;

export const isoParaMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

export const msParaIso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const hojeIso = (agora: Date = new Date()): string => {
  const y = agora.getFullYear();
  const m = String(agora.getMonth() + 1).padStart(2, '0');
  const d = String(agora.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const somaMeses = (iso: string, meses: number): number => {
  const d = new Date(isoParaMs(iso));
  d.setUTCMonth(d.getUTCMonth() + meses);
  return d.getTime();
};

export const diasEntre = (deIso: string, ateIso: string): number =>
  Math.round((isoParaMs(ateIso) - isoParaMs(deIso)) / DIA_MS);

/** Aceita só datas que existem (2026-02-31, por exemplo, é recusada). */
export const isIsoData = (v: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const ms = isoParaMs(v);
  return !Number.isNaN(ms) && msParaIso(ms) === v;
};

export const somaMesesIso = (iso: string, meses: number): string => msParaIso(somaMeses(iso, meses));

/** Data local (AAAA-MM-DD) de um instante salvo em ISO; usa os 10 primeiros caracteres se não der para ler. */
export const dataLocalDe = (instante: string): string => {
  const ms = Date.parse(instante);
  return Number.isNaN(ms) ? instante.slice(0, 10) : hojeIso(new Date(ms));
};
