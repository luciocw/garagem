import { novoId } from './catalogo';
import { fmtData, fmtKm } from './formato';
import { diasEntre, somaMesesIso } from './datas';
import type { Abastecimento, Anotacao, Conta, Garagem, LeituraKm, RegistroServico, Servico } from './types';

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

// ---------- apagar registros ----------

export const removerLeitura = (g: Garagem, id: string): Garagem => ({ ...g, odometro: g.odometro.filter((r) => r.id !== id) });

export const removerAbastecimento = (g: Garagem, id: string): Garagem => ({
  ...g,
  abastecimentos: g.abastecimentos.filter((r) => r.id !== id),
});

export const removerAnotacao = (g: Garagem, id: string): Garagem => ({ ...g, anotacoes: g.anotacoes.filter((n) => n.id !== id) });

export const marcarAnotacao = (g: Garagem, id: string, resolvido: boolean): Garagem => ({
  ...g,
  anotacoes: g.anotacoes.map((n) => (n.id === id ? { ...n, resolvido } : n)),
});

const maisRecentePrimeiro = (a: RegistroServico, b: RegistroServico): number =>
  b.data.localeCompare(a.data) || (b.km ?? -1) - (a.km ?? -1);

/**
 * Apaga um serviço do histórico, junto com a leitura de km que ele criou.
 * Se ele era a última troca do item, a última troca volta a ser o registro anterior (ou fica vazia).
 */
export const removerRegistroServico = (g: Garagem, id: string): Garagem => {
  const r = g.historico.find((h) => h.id === id);
  if (!r) return g;
  const historico = g.historico.filter((h) => h.id !== id);
  const leitura = r.km !== null ? g.odometro.find((o) => o.data === r.data && o.km === r.km) : undefined;
  const odometro = leitura ? g.odometro.filter((o) => o.id !== leitura.id) : g.odometro;
  const servicos = g.servicos.map((s) => {
    if (s.id !== r.itemId || s.ultimaData !== r.data || s.ultimoKm !== r.km) return s;
    const anterior = historico.filter((h) => h.itemId === s.id).sort(maisRecentePrimeiro)[0];
    return { ...s, ultimaData: anterior?.data ?? null, ultimoKm: anterior?.km ?? null };
  });
  return { ...g, historico, odometro, servicos };
};

// ---------- corrigir registros ----------

export type Edicao =
  | { tipo: 'km'; registro: LeituraKm }
  | { tipo: 'tanque'; registro: Abastecimento }
  | { tipo: 'servico'; registro: RegistroServico }
  | { tipo: 'nota'; registro: Anotacao };

/** Tira da garagem o registro que está sendo corrigido (a versão corrigida entra no lugar dele). */
export const semRegistroEditado = (g: Garagem, e: Edicao | null): Garagem => {
  if (e === null) return g;
  if (e.tipo === 'km') return removerLeitura(g, e.registro.id);
  if (e.tipo === 'tanque') return removerAbastecimento(g, e.registro.id);
  if (e.tipo === 'servico') return removerRegistroServico(g, e.registro.id);
  return removerAnotacao(g, e.registro.id);
};

// ---------- conferência da quilometragem ----------

/** Mais que isso por dia é quase certamente erro de digitação. */
export const KM_DIA_MAXIMO = 1500;

interface Leitura {
  data: string;
  km: number;
}

const leituras = (g: Garagem): Leitura[] => [
  ...g.odometro.map((r) => ({ data: r.data, km: r.km })),
  ...g.abastecimentos.map((r) => ({ data: r.data, km: r.km })),
];

/** Diz o que parece errado numa quilometragem nova, comparando com as leituras de antes e de depois. */
export const avisoKm = (g: Garagem, data: string, km: number): string | null => {
  const todas = leituras(g);
  const antes = todas.filter((l) => l.data <= data).sort((a, b) => b.km - a.km)[0];
  if (antes && km < antes.km) {
    return `Esse km é menor que o registrado em ${fmtData(antes.data)} (${fmtKm(antes.km)}).`;
  }
  const depois = todas.filter((l) => l.data > data).sort((a, b) => a.km - b.km)[0];
  if (depois && km > depois.km) {
    return `Esse km é maior que o registrado depois, em ${fmtData(depois.data)} (${fmtKm(depois.km)}).`;
  }
  const ultima = todas.filter((l) => l.data <= data).sort((a, b) => b.data.localeCompare(a.data) || b.km - a.km)[0];
  if (ultima) {
    const dias = Math.max(1, diasEntre(ultima.data, data));
    if (km - ultima.km > dias * KM_DIA_MAXIMO) {
      return `Esse km parece alto: ${fmtKm(km - ultima.km)} a mais que em ${fmtData(ultima.data)}.`;
    }
  }
  return null;
};

// ---------- contas ----------

export interface DadosConta {
  item: string;
  vencimento: string | null;
  valor: number | null;
  repete: boolean;
}

export const adicionarConta = (g: Garagem, d: DadosConta): Garagem => ({
  ...g,
  contas: [
    ...g.contas,
    { id: novoId(), ordem: Math.max(0, ...g.contas.map((c) => c.ordem)) + 1, ...d, pago: false, obs: '', origem: null },
  ],
});

export const editarConta = (g: Garagem, id: string, d: DadosConta): Garagem => ({
  ...g,
  contas: g.contas.map((c) => (c.id === id ? { ...c, ...d } : c)),
});

/** Marca como paga. Se a conta se repete, já cria a do ano seguinte (uma vez só). */
export const pagarConta = (g: Garagem, id: string): Garagem => {
  const conta = g.contas.find((c) => c.id === id);
  if (!conta) return g;
  const contas: Conta[] = g.contas.map((c) => (c.id === id ? { ...c, pago: true } : c));
  const jaGerada = g.contas.some((c) => c.origem === id);
  if (conta.repete && conta.vencimento !== null && !jaGerada) {
    contas.push({
      ...conta,
      id: novoId(),
      ordem: Math.max(0, ...g.contas.map((c) => c.ordem)) + 1,
      vencimento: somaMesesIso(conta.vencimento, 12),
      pago: false,
      origem: id,
    });
  }
  return { ...g, contas };
};

/** Volta a conta para "a pagar" e tira a do ano seguinte, se ela ainda não foi paga. */
export const desfazerPagamento = (g: Garagem, id: string): Garagem => ({
  ...g,
  contas: g.contas.filter((c) => !(c.origem === id && !c.pago)).map((c) => (c.id === id ? { ...c, pago: false } : c)),
});

export const removerConta = (g: Garagem, id: string): Garagem => ({
  ...g,
  contas: g.contas.filter((c) => c.id !== id).map((c) => (c.origem === id ? { ...c, origem: null } : c)),
});
