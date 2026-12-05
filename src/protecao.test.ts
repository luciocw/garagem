import { beforeEach, describe, expect, it, vi } from 'vitest';
import { garagemVazia } from './catalogo';
import { registrarServico } from './registros';
import { situacoes } from './calculos';
import { lerGaragem } from './validacao';
import type { Garagem } from './types';

const banco = new Map<string, unknown>();
vi.mock('idb-keyval', () => ({
  get: async (k: string) => banco.get(k),
  keys: async () => [...banco.keys()],
  del: async (k: string) => void banco.delete(k),
  set: async (k: string, v: unknown) => void banco.set(k, v),
}));

const { carregarGaragem, DadosIlegiveis } = await import('./armazenamento');

const comLeituraQuebrada = (): Record<string, unknown> => ({
  ...JSON.parse(JSON.stringify(garagemVazia())),
  odometro: [
    { id: 'a', data: '2026-01-01', km: 1000 },
    { id: 'b', data: '2026-1-2', km: 2000 },
  ],
});

describe('leitura dos dados salvos', () => {
  beforeEach(() => banco.clear());

  it('importar backup continua estrito: um registro inválido recusa o arquivo', () => {
    expect(lerGaragem(comLeituraQuebrada())).toBeNull();
  });

  it('no modo tolerante descarta só o registro inválido', () => {
    expect(lerGaragem(comLeituraQuebrada(), { tolerante: true })?.odometro).toEqual([{ id: 'a', data: '2026-01-01', km: 1000 }]);
  });

  it('abre sem dados quando o aparelho está vazio', async () => {
    expect(await carregarGaragem()).toEqual(garagemVazia());
  });

  it('com um registro quebrado, mantém o resto e guarda uma cópia intacta', async () => {
    const salvo = comLeituraQuebrada();
    banco.set('garagem-v1', salvo);
    const g = await carregarGaragem();
    expect(g.odometro).toHaveLength(1);
    const copias = [...banco.entries()].filter(([k]) => k.startsWith('garagem-v1-copia-'));
    expect(copias).toHaveLength(1);
    expect(copias[0]?.[1]).toEqual(salvo);
    expect(banco.get('garagem-v1')).toBe(salvo);
  });

  it('se nada puder ser lido, avisa em vez de abrir vazio', async () => {
    banco.set('garagem-v1', { versao: 99 });
    await expect(carregarGaragem()).rejects.toBeInstanceOf(DadosIlegiveis);
    expect(banco.get('garagem-v1')).toEqual({ versao: 99 });
  });
});

describe('registrar serviço', () => {
  const comOleo = (): Garagem => {
    const g = garagemVazia();
    return { ...g, servicos: g.servicos.map((s) => (s.id === 'oleo' ? { ...s, ultimaData: '2026-11-30', ultimoKm: 161000 } : s)) };
  };
  const oleo = (g: Garagem) => g.servicos.find((s) => s.id === 'oleo');

  it('um registro antigo vai para o histórico sem mudar a última troca', () => {
    const g = registrarServico(comOleo(), { itemId: 'oleo', data: '2024-06-01', km: 143000, valor: 300, obs: '' });
    expect(oleo(g)?.ultimaData).toBe('2026-11-30');
    expect(oleo(g)?.ultimoKm).toBe(161000);
    expect(g.historico).toHaveLength(1);
    expect(situacoes(g, '2026-12-05').find((s) => s.id === 'oleo')?.situacao).toBe('Em dia');
  });

  it('um registro mais recente (ou do mesmo dia) atualiza a última troca', () => {
    const g = registrarServico(comOleo(), { itemId: 'oleo', data: '2027-11-20', km: 170500, valor: null, obs: 'sintético' });
    expect(oleo(g)?.ultimaData).toBe('2027-11-20');
    expect(oleo(g)?.obs).toBe('sintético');
    const mesmoDia = registrarServico(comOleo(), { itemId: 'oleo', data: '2026-11-30', km: 161050, valor: null, obs: '' });
    expect(oleo(mesmoDia)?.ultimoKm).toBe(161050);
  });

  it('sem data anterior, compara pela quilometragem', () => {
    const g = garagemVazia();
    const base = { ...g, servicos: g.servicos.map((s) => (s.id === 'filtro_ar' ? { ...s, ultimoKm: 150000 } : s)) };
    const antigo = registrarServico(base, { itemId: 'filtro_ar', data: '2023-01-01', km: 120000, valor: null, obs: '' });
    expect(antigo.servicos.find((s) => s.id === 'filtro_ar')?.ultimoKm).toBe(150000);
  });

  it('ignora um item que não existe', () => {
    const g = comOleo();
    expect(registrarServico(g, { itemId: 'xyz', data: '2026-12-01', km: null, valor: null, obs: '' })).toBe(g);
  });
});
