import { isIsoData } from './datas';
import type { Abastecimento, Anotacao, Conta, Garagem, LeituraKm, RegistroServico, Servico } from './types';

type Registro = Record<string, unknown>;

const isRegistro = (v: unknown): v is Registro => typeof v === 'object' && v !== null && !Array.isArray(v);

const texto = (r: Registro, k: string): string | null => {
  const v = r[k];
  return typeof v === 'string' ? v : null;
};

const textoOuVazio = (r: Registro, k: string): string => texto(r, k) ?? '';

const data = (r: Registro, k: string): string | null => {
  const v = texto(r, k);
  return v !== null && isIsoData(v) ? v : null;
};

const numero = (r: Registro, k: string): number | null => {
  const v = r[k];
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
};

const booleano = (r: Registro, k: string): boolean => r[k] === true;

/**
 * Modo estrito: qualquer registro inválido recusa a lista inteira (usado ao importar um backup).
 * Modo tolerante: descarta só os registros inválidos e mantém o resto (usado ao abrir os dados do aparelho).
 */
const lista = <T>(v: unknown, ler: (r: Registro) => T | null, tolerante: boolean): T[] | null => {
  if (!Array.isArray(v)) return tolerante && v === undefined ? [] : null;
  const saida: T[] = [];
  for (const item of v) {
    const lido = isRegistro(item) ? ler(item) : null;
    if (lido === null) {
      if (tolerante) continue;
      return null;
    }
    saida.push(lido);
  }
  return saida;
};

const lerServico = (r: Registro): Servico | null => {
  const id = texto(r, 'id');
  const item = texto(r, 'item');
  if (!id || !item) return null;
  return {
    id,
    item,
    ordem: numero(r, 'ordem') ?? 99,
    ultimaData: data(r, 'ultimaData'),
    ultimoKm: numero(r, 'ultimoKm'),
    intervaloKm: numero(r, 'intervaloKm'),
    intervaloMeses: numero(r, 'intervaloMeses'),
    obs: textoOuVazio(r, 'obs'),
  };
};

const lerLeitura = (r: Registro): LeituraKm | null => {
  const id = texto(r, 'id');
  const d = data(r, 'data');
  const km = numero(r, 'km');
  if (!id || !d || km === null) return null;
  return { id, data: d, km };
};

const lerAbastecimento = (r: Registro): Abastecimento | null => {
  const id = texto(r, 'id');
  const d = data(r, 'data');
  const km = numero(r, 'km');
  const litros = numero(r, 'litros');
  const valor = numero(r, 'valor');
  if (!id || !d || km === null || litros === null || valor === null) return null;
  return { id, data: d, km, litros, valor };
};

const lerConta = (r: Registro): Conta | null => {
  const id = texto(r, 'id');
  const item = texto(r, 'item');
  if (!id || !item) return null;
  return {
    id,
    item,
    ordem: numero(r, 'ordem') ?? 99,
    vencimento: data(r, 'vencimento'),
    valor: numero(r, 'valor'),
    pago: booleano(r, 'pago'),
    obs: textoOuVazio(r, 'obs'),
    repete: booleano(r, 'repete'),
    origem: texto(r, 'origem'),
  };
};

const lerAnotacao = (r: Registro): Anotacao | null => {
  const id = texto(r, 'id');
  const t = texto(r, 'texto');
  const d = data(r, 'data');
  if (!id || !t || !d) return null;
  return { id, texto: t, data: d, resolvido: booleano(r, 'resolvido') };
};

const lerRegistro = (r: Registro): RegistroServico | null => {
  const id = texto(r, 'id');
  const itemId = texto(r, 'itemId');
  const d = data(r, 'data');
  if (!id || !itemId || !d) return null;
  return {
    id,
    itemId,
    item: texto(r, 'item') ?? itemId,
    data: d,
    km: numero(r, 'km'),
    valor: numero(r, 'valor'),
    obs: textoOuVazio(r, 'obs'),
  };
};

export interface OpcoesLeitura {
  /** Descarta só os registros inválidos em vez de recusar tudo. */
  tolerante?: boolean;
}

/** Lê um backup (ou o que está salvo no aparelho) e devolve null se não tiver o formato esperado. */
export const lerGaragem = (v: unknown, { tolerante = false }: OpcoesLeitura = {}): Garagem | null => {
  if (!isRegistro(v) || v['versao'] !== 1) return null;
  const servicos = lista(v['servicos'], lerServico, tolerante);
  const odometro = lista(v['odometro'], lerLeitura, tolerante);
  const abastecimentos = lista(v['abastecimentos'], lerAbastecimento, tolerante);
  const contas = lista(v['contas'], lerConta, tolerante);
  const anotacoes = lista(v['anotacoes'], lerAnotacao, tolerante);
  const historico = lista(v['historico'], lerRegistro, tolerante);
  if (!servicos || !odometro || !abastecimentos || !contas || !anotacoes || !historico) return null;
  const backup = texto(v, 'ultimoBackup');
  return {
    versao: 1,
    veiculo: texto(v, 'veiculo') ?? 'Meu carro',
    ultimoBackup: backup,
    servicos,
    odometro,
    abastecimentos,
    contas,
    anotacoes,
    historico,
  };
};
