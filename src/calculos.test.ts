import { describe, expect, it } from 'vitest';
import { custos12Meses, kmAtual, kmPorMes, pendencias, resumoCombustivel, situacoes, statusConta } from './calculos';
import { garagemVazia } from './catalogo';
import { lerGaragem } from './validacao';
import type { Garagem } from './types';

const exemplo = (): Garagem => {
  const g = garagemVazia();
  return {
    ...g,
    ultimoBackup: '2026-12-01T10:00:00.000Z',
    servicos: g.servicos.map((s) => {
      if (s.id === 'oleo') return { ...s, ultimaData: '2026-11-30', ultimoKm: 161000 };
      if (s.id === 'filtro_ar') return { ...s, ultimoKm: 150000 };
      return s;
    }),
    odometro: [
      { id: 'a', data: '2024-06-04', km: 143000 },
      { id: 'b', data: '2026-11-30', km: 161000 },
    ],
    historico: [{ id: 'h', itemId: 'oleo', item: 'Óleo', data: '2026-11-30', km: 161000, valor: 430, obs: '' }],
  };
};

describe('cálculos', () => {
  it('usa a maior quilometragem como km atual e calcula a média mensal', () => {
    const g = exemplo();
    expect(kmAtual(g)).toBe(161000);
    expect(kmPorMes(g)).toBe(603);
  });

  it('vence pelo que vier primeiro (km ou data)', () => {
    const sit = situacoes(exemplo(), '2026-12-04');
    const oleo = sit.find((s) => s.id === 'oleo');
    expect(oleo?.proximoKm).toBe(171000);
    expect(oleo?.proximaData).toBe('2027-11-30');
    expect(oleo?.vencePor).toBe('data');
    expect(oleo?.situacao).toBe('Em dia');
    const filtro = sit.find((s) => s.id === 'filtro_ar');
    expect(filtro?.faltaKm).toBe(9000);
    expect(filtro?.vencePor).toBe('km');
  });

  it('marca como vencido quando passa da quilometragem', () => {
    const g = exemplo();
    const sit = situacoes({ ...g, odometro: [...g.odometro, { id: 'c', data: '2027-01-10', km: 172000 }] }, '2027-01-10');
    expect(sit.find((s) => s.id === 'oleo')?.situacao).toBe('Vencido');
  });

  it('lista contas abertas, anotações e lembra do backup antigo', () => {
    const g: Garagem = {
      ...exemplo(),
      ultimoBackup: '2026-10-01T10:00:00.000Z',
      contas: [{ id: 'c1', ordem: 1, item: 'Seguro', vencimento: '2026-12-01', valor: 300, pago: false, obs: '', repete: false, origem: null }],
      anotacoes: [{ id: 'n1', texto: 'Barulho no porta-malas', data: '2026-11-30', resolvido: false }],
    };
    const lista = pendencias(g, situacoes(g, '2026-12-04'), '2026-12-04');
    expect(lista.map((p) => p.tipo)).toEqual(['conta', 'nota', 'backup']);
    expect(lista[0]?.detalhe).toBe('Vencida há 3 dias');
  });

  it('descreve a situação de uma conta', () => {
    expect(statusConta('2026-12-30', false, '2026-12-04')).toEqual({ texto: 'Vence em 26 dias', dias: 26 });
    expect(statusConta(null, false, '2026-12-04').texto).toBe('Sem data');
    expect(statusConta('2026-12-30', true, '2026-12-04').texto).toBe('Pago');
  });

  it('soma custos dos últimos 12 meses', () => {
    const c = custos12Meses(exemplo(), '2026-12-04');
    expect(c.manutencao).toBe(430);
    expect(c.total).toBe(430);
  });

  it('calcula consumo a partir do segundo tanque', () => {
    const g: Garagem = {
      ...exemplo(),
      abastecimentos: [
        { id: 'x', data: '2026-12-01', km: 161100, litros: 50, valor: 300 },
        { id: 'y', data: '2026-12-15', km: 161600, litros: 50, valor: 310 },
      ],
    };
    const r = resumoCombustivel(g);
    expect(r.mediaKmL).toBe(10);
    expect(r.custoKm).toBe(0.62);
  });
});

describe('backup', () => {
  it('aceita um backup válido e recusa um arquivo qualquer', () => {
    const g = exemplo();
    expect(lerGaragem(JSON.parse(JSON.stringify(g)))).toEqual(g);
    expect(lerGaragem({ versao: 1 })).toBeNull();
    expect(lerGaragem('texto')).toBeNull();
  });
});
