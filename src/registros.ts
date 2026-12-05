import { novoId } from './catalogo';
import type { Garagem, Servico } from './types';

export interface NovoServico {
  itemId: string;
  data: string;
  km: number | null;
  valor: number | null;
  obs: string;
}

/** Um registro só vira a "última troca" do item se não for mais antigo que a que já está lá. */
export const ehMaisRecente = (s: Servico, data: string, km: number | null): boolean => {
  if (s.ultimaData !== null) return data >= s.ultimaData;
  if (s.ultimoKm !== null && km !== null) return km >= s.ultimoKm;
  return true;
};

/** Guarda o serviço no histórico e só atualiza a última troca do item quando o registro é o mais recente. */
export const registrarServico = (g: Garagem, r: NovoServico): Garagem => {
  const servico = g.servicos.find((s) => s.id === r.itemId);
  if (!servico) return g;
  const atualiza = ehMaisRecente(servico, r.data, r.km);
  return {
    ...g,
    servicos: atualiza
      ? g.servicos.map((s) => (s.id === r.itemId ? { ...s, ultimaData: r.data, ultimoKm: r.km, obs: r.obs || s.obs } : s))
      : g.servicos,
    historico: [...g.historico, { id: novoId(), itemId: r.itemId, item: servico.item, data: r.data, km: r.km, valor: r.valor, obs: r.obs }],
    odometro: r.km !== null ? [...g.odometro, { id: novoId(), data: r.data, km: r.km }] : g.odometro,
  };
};
