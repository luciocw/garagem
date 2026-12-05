import { DIA_MS, dataLocalDe, diasEntre, isoParaMs, msParaIso, somaMeses } from './datas';
import type { Abastecimento, Garagem, Pendencia, SituacaoServico } from './types';

export const LIMITE_KM = 1500;
export const LIMITE_DIAS = 45;
export const DIAS_SEM_BACKUP = 30;

interface Ponto {
  t: number;
  km: number;
}

const pontos = (g: Garagem): Ponto[] => {
  const p: Ponto[] = [];
  for (const r of g.odometro) p.push({ t: isoParaMs(r.data), km: r.km });
  for (const r of g.abastecimentos) p.push({ t: isoParaMs(r.data), km: r.km });
  for (const s of g.servicos) {
    if (s.ultimaData !== null && s.ultimoKm !== null) p.push({ t: isoParaMs(s.ultimaData), km: s.ultimoKm });
  }
  return p.filter((x) => !Number.isNaN(x.t)).sort((a, b) => a.t - b.t);
};

export const kmAtual = (g: Garagem): number | null => {
  const todos = pontos(g).map((x) => x.km);
  for (const s of g.servicos) if (s.ultimoKm !== null) todos.push(s.ultimoKm);
  if (todos.length === 0) return null;
  return Math.max(...todos);
};

export const kmPorDia = (g: Garagem): number | null => {
  const p = pontos(g);
  const a = p[0];
  const b = p[p.length - 1];
  if (!a || !b || p.length < 2) return null;
  const dias = (b.t - a.t) / DIA_MS;
  if (dias < 30 || b.km <= a.km) return null;
  return (b.km - a.km) / dias;
};

export const kmPorMes = (g: Garagem): number | null => {
  const r = kmPorDia(g);
  return r === null ? null : Math.round(r * 30.44);
};

export const situacoes = (g: Garagem, hoje: string): SituacaoServico[] => {
  const km = kmAtual(g);
  const ritmo = kmPorDia(g);
  const hojeMs = isoParaMs(hoje);
  return g.servicos.map((s) => {
    const proxKm = s.ultimoKm !== null && s.intervaloKm !== null ? s.ultimoKm + s.intervaloKm : null;
    const proxDataMs = s.ultimaData !== null && s.intervaloMeses !== null ? somaMeses(s.ultimaData, s.intervaloMeses) : null;
    const faltaKm = proxKm !== null && km !== null ? proxKm - km : null;
    const faltaDias = proxDataMs !== null ? Math.round((proxDataMs - hojeMs) / DIA_MS) : null;
    const porKmMs = faltaKm !== null && ritmo !== null ? hojeMs + (Math.max(faltaKm, 0) / ritmo) * DIA_MS : null;
    const datas = [proxDataMs, porKmMs].filter((v): v is number => v !== null);

    const usoKm = s.ultimoKm !== null && s.intervaloKm && km !== null ? (km - s.ultimoKm) / s.intervaloKm : null;
    const usoTempo =
      proxDataMs !== null && s.ultimaData !== null
        ? (hojeMs - isoParaMs(s.ultimaData)) / (proxDataMs - isoParaMs(s.ultimaData))
        : null;
    const usos = [usoKm, usoTempo].filter((v): v is number => v !== null);

    const vencePor: SituacaoServico['vencePor'] =
      proxDataMs !== null && (porKmMs === null || proxDataMs <= porKmMs) ? 'data' : proxKm !== null ? 'km' : null;

    const situacao: SituacaoServico['situacao'] = (() => {
      if (proxKm === null && proxDataMs === null) return 'Sem registro';
      if ((faltaKm !== null && faltaKm < 0) || (faltaDias !== null && faltaDias < 0)) return 'Vencido';
      if ((faltaKm !== null && faltaKm <= LIMITE_KM) || (faltaDias !== null && faltaDias <= LIMITE_DIAS)) {
        return 'Perto de vencer';
      }
      return 'Em dia';
    })();

    return {
      id: s.id,
      proximoKm: proxKm,
      proximaData: proxDataMs !== null ? msParaIso(proxDataMs) : null,
      faltaKm,
      faltaDias,
      previsao: datas.length > 0 ? msParaIso(Math.min(...datas)) : null,
      vencePor,
      uso: usos.length > 0 ? Math.round(Math.max(...usos) * 100) / 100 : null,
      situacao,
    };
  });
};

export interface ProximaTroca {
  item: string;
  quando: string;
}

export const proximaTroca = (g: Garagem, sit: SituacaoServico[]): ProximaTroca | null => {
  const ordenadas = sit
    .filter((s): s is SituacaoServico & { previsao: string } => s.previsao !== null)
    .sort((a, b) => a.previsao.localeCompare(b.previsao));
  const prox = ordenadas[0];
  if (!prox) return null;
  const servico = g.servicos.find((s) => s.id === prox.id);
  return { item: servico?.item ?? prox.id, quando: prox.previsao };
};

export interface StatusConta {
  texto: string;
  dias: number | null;
}

export const statusConta = (vencimento: string | null, pago: boolean, hoje: string): StatusConta => {
  if (pago) return { texto: 'Pago', dias: null };
  if (vencimento === null) return { texto: 'Sem data', dias: null };
  const dias = diasEntre(hoje, vencimento);
  if (dias < 0) return { texto: `Vencida há ${-dias} dias`, dias };
  if (dias === 0) return { texto: 'Vence hoje', dias };
  return { texto: `Vence em ${dias} dias`, dias };
};

export const pendencias = (g: Garagem, sit: SituacaoServico[], hoje: string): Pendencia[] => {
  const lista: Pendencia[] = [];
  for (const s of sit) {
    if (s.situacao !== 'Vencido' && s.situacao !== 'Perto de vencer') continue;
    const nome = g.servicos.find((x) => x.id === s.id)?.item ?? s.id;
    lista.push({ tipo: 'item', id: `item-${s.id}`, ref: s.id, titulo: `Trocar: ${nome}`, detalhe: s.situacao, peso: s.situacao === 'Vencido' ? 0 : 1 });
  }
  for (const c of g.contas) {
    if (c.pago) continue;
    const st = statusConta(c.vencimento, c.pago, hoje);
    // Conta com data só vira pendência perto do vencimento (como os itens de manutenção).
    if (st.dias !== null && st.dias > LIMITE_DIAS) continue;
    lista.push({ tipo: 'conta', id: `conta-${c.id}`, ref: c.id, titulo: `Pagar: ${c.item}`, detalhe: st.texto, peso: st.dias !== null && st.dias < 0 ? 0 : 2 });
  }
  for (const n of g.anotacoes) {
    if (n.resolvido) continue;
    lista.push({ tipo: 'nota', id: `nota-${n.id}`, ref: n.id, titulo: `Revisão: ${n.texto}`, detalhe: n.data, peso: 3 });
  }
  const temDados = g.historico.length + g.odometro.length + g.contas.length + g.anotacoes.length > 0;
  const semBackup = g.ultimoBackup === null || diasEntre(dataLocalDe(g.ultimoBackup), hoje) > DIAS_SEM_BACKUP;
  if (temDados && semBackup) {
    lista.push({
      tipo: 'backup',
      id: 'backup',
      ref: 'backup',
      titulo: 'Fazer backup dos dados',
      detalhe: g.ultimoBackup === null ? 'Nenhum backup ainda' : `Último em ${dataLocalDe(g.ultimoBackup)}`,
      peso: 4,
    });
  }
  return lista.sort((a, b) => a.peso - b.peso);
};

export interface Custos {
  total: number;
  manutencao: number;
  combustivel: number;
  custoKm: number | null;
}

/**
 * Km rodados desde uma data: da última leitura antes dela (ou da primeira dentro do período)
 * até a maior quilometragem registrada no período.
 */
export const kmRodadosDesde = (g: Garagem, desde: string): number | null => {
  const desdeMs = isoParaMs(desde);
  const p = pontos(g);
  const dentro = p.filter((x) => x.t >= desdeMs);
  const antes = p.filter((x) => x.t < desdeMs).at(-1);
  const inicio = antes ?? dentro[0];
  if (!inicio || dentro.length === 0) return null;
  const rodado = Math.max(...dentro.map((x) => x.km)) - inicio.km;
  return rodado > 0 ? rodado : null;
};

export const custos12Meses = (g: Garagem, hoje: string): Custos => {
  const desde = msParaIso(isoParaMs(hoje) - 365 * DIA_MS);
  const noPeriodo = (data: string): boolean => data >= desde;
  const manutencao = g.historico.filter((r) => noPeriodo(r.data)).reduce((t, r) => t + (r.valor ?? 0), 0);
  const combustivel = g.abastecimentos.filter((r) => noPeriodo(r.data)).reduce((t, r) => t + r.valor, 0);
  const total = manutencao + combustivel;
  const rodado = kmRodadosDesde(g, desde);
  const r2 = (v: number): number => Math.round(v * 100) / 100;
  return {
    total: r2(total),
    manutencao: r2(manutencao),
    combustivel: r2(combustivel),
    custoKm: rodado !== null && total > 0 ? r2(total / rodado) : null,
  };
};

const ordenarPorKm = (lista: Abastecimento[]): Abastecimento[] => [...lista].sort((a, b) => a.km - b.km);

export interface Consumo {
  id: string;
  kmL: number | null;
  precoLitro: number | null;
}

export const consumoPorAbastecimento = (g: Garagem): Consumo[] => {
  const lista = ordenarPorKm(g.abastecimentos);
  return lista.map((r, i) => {
    const anterior = lista[i - 1];
    const rodado = anterior ? r.km - anterior.km : 0;
    const kmL = rodado > 0 && r.litros > 0 ? Math.round((rodado / r.litros) * 10) / 10 : null;
    const precoLitro = r.litros > 0 && r.valor > 0 ? Math.round((r.valor / r.litros) * 100) / 100 : null;
    return { id: r.id, kmL, precoLitro };
  });
};

export interface ResumoCombustivel {
  mediaKmL: number | null;
  custoKm: number | null;
  gastoTotal: number | null;
  quantidade: number;
}

export const resumoCombustivel = (g: Garagem): ResumoCombustivel => {
  const lista = ordenarPorKm(g.abastecimentos);
  const gasto = lista.reduce((t, r) => t + r.valor, 0);
  const primeiro = lista[0];
  const ultimo = lista[lista.length - 1];
  if (!primeiro || !ultimo || lista.length < 2) {
    return { mediaKmL: null, custoKm: null, gastoTotal: lista.length > 0 ? Math.round(gasto * 100) / 100 : null, quantidade: lista.length };
  }
  const rodado = ultimo.km - primeiro.km;
  const depois = lista.slice(1);
  const litros = depois.reduce((t, r) => t + r.litros, 0);
  const valor = depois.reduce((t, r) => t + r.valor, 0);
  return {
    mediaKmL: litros > 0 && rodado > 0 ? Math.round((rodado / litros) * 10) / 10 : null,
    custoKm: rodado > 0 && valor > 0 ? Math.round((valor / rodado) * 100) / 100 : null,
    gastoTotal: Math.round(gasto * 100) / 100,
    quantidade: lista.length,
  };
};
