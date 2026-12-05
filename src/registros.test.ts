import { afterEach, describe, expect, it, vi } from 'vitest';
import { consumoPorAbastecimento, custos12Meses, kmAtual, pendencias } from './calculos';
import { garagemVazia } from './catalogo';
import { dataLocalDe, isIsoData } from './datas';
import { criarFila } from './fila';
import {
  avisoKm, desfazerPagamento, pagarConta, registrarServico, removerConta, removerRegistroServico, semRegistroEditado,
} from './registros';
import { compartilharBackup } from './backup';
import { lerGaragem } from './validacao';
import type { Conta, Garagem } from './types';

const oleo = (g: Garagem) => g.servicos.find((s) => s.id === 'oleo');

const comDuasTrocas = (): Garagem => {
  let g = garagemVazia();
  g = registrarServico(g, { itemId: 'oleo', data: '2025-11-30', km: 151000, valor: 400, obs: '' });
  g = registrarServico(g, { itemId: 'oleo', data: '2026-11-30', km: 161000, valor: 430, obs: '' });
  return g;
};

describe('apagar e corrigir registros', () => {
  it('apagar a última troca volta para a anterior e tira a leitura de km criada junto', () => {
    const g = comDuasTrocas();
    const ultima = g.historico.find((h) => h.data === '2026-11-30');
    const depois = removerRegistroServico(g, ultima?.id ?? '');
    expect(oleo(depois)?.ultimaData).toBe('2025-11-30');
    expect(oleo(depois)?.ultimoKm).toBe(151000);
    expect(depois.historico).toHaveLength(1);
    expect(depois.odometro.map((o) => o.km)).toEqual([151000]);
  });

  it('apagar a única troca deixa o item sem registro', () => {
    const g = registrarServico(garagemVazia(), { itemId: 'oleo', data: '2026-11-30', km: 161000, valor: null, obs: '' });
    const depois = removerRegistroServico(g, g.historico[0]?.id ?? '');
    expect(oleo(depois)?.ultimaData).toBeNull();
    expect(oleo(depois)?.ultimoKm).toBeNull();
  });

  it('apagar uma troca antiga não mexe na última troca', () => {
    const g = comDuasTrocas();
    const antiga = g.historico.find((h) => h.data === '2025-11-30');
    expect(oleo(removerRegistroServico(g, antiga?.id ?? ''))?.ultimaData).toBe('2026-11-30');
  });

  it('corrigir um km digitado errado troca o registro em vez de somar outro', () => {
    const g: Garagem = { ...garagemVazia(), odometro: [{ id: 'a', data: '2026-12-01', km: 1610000 }] };
    const corrigido = ((x: Garagem) => ({ ...x, odometro: [...x.odometro, { id: 'b', data: '2026-12-01', km: 161000 }] }))(
      semRegistroEditado(g, { tipo: 'km', registro: { id: 'a', data: '2026-12-01', km: 1610000 } }),
    );
    expect(kmAtual(corrigido)).toBe(161000);
    expect(corrigido.odometro).toHaveLength(1);
  });
});

describe('conferência do km', () => {
  const g: Garagem = {
    ...garagemVazia(),
    odometro: [
      { id: 'a', data: '2026-11-01', km: 160000 },
      { id: 'b', data: '2026-12-01', km: 161000 },
    ],
  };
  it('aceita um km coerente', () => expect(avisoKm(g, '2026-12-05', 161300)).toBeNull());
  it('avisa quando é menor que um registro anterior', () => expect(avisoKm(g, '2026-12-05', 16100)).toMatch(/menor/));
  it('avisa quando é maior que um registro posterior', () => expect(avisoKm(g, '2026-11-15', 170000)).toMatch(/maior/));
  it('avisa quando parece digitado com um zero a mais', () => expect(avisoKm(g, '2026-12-05', 1610000)).toMatch(/alto/));
  it('aceita um km antigo no lugar certo da linha do tempo', () => expect(avisoKm(g, '2026-11-15', 160500)).toBeNull());
});

describe('contas que se repetem', () => {
  const ipva: Conta = { id: 'c1', ordem: 1, item: 'IPVA', vencimento: '2026-01-31', valor: 3000, pago: false, obs: '', repete: true, origem: null };
  const base = (): Garagem => ({ ...garagemVazia(), contas: [ipva] });

  it('pagar cria a do ano seguinte, uma vez só', () => {
    const g = pagarConta(pagarConta(base(), 'c1'), 'c1');
    expect(g.contas).toHaveLength(2);
    expect(g.contas[1]).toMatchObject({ item: 'IPVA', vencimento: '2027-01-31', pago: false, origem: 'c1', repete: true });
  });

  it('desfazer o pagamento tira a do ano seguinte', () => {
    const g = desfazerPagamento(pagarConta(base(), 'c1'), 'c1');
    expect(g.contas).toEqual([ipva]);
  });

  it('conta que não se repete só é marcada como paga', () => {
    const g = pagarConta({ ...garagemVazia(), contas: [{ ...ipva, repete: false }] }, 'c1');
    expect(g.contas).toHaveLength(1);
    expect(g.contas[0]?.pago).toBe(true);
  });

  it('remover a conta original não apaga a do ano seguinte', () => {
    const g = removerConta(pagarConta(base(), 'c1'), 'c1');
    expect(g.contas).toHaveLength(1);
    expect(g.contas[0]?.origem).toBeNull();
  });

  it('backups antigos (sem os campos novos) continuam válidos', () => {
    const antigo = JSON.parse(JSON.stringify({ ...garagemVazia(), contas: [{ id: 'x', ordem: 1, item: 'Seguro', vencimento: null, valor: null, pago: false, obs: '' }] }));
    expect(lerGaragem(antigo)?.contas[0]).toMatchObject({ repete: false, origem: null });
  });
});

describe('pendências de contas', () => {
  it('conta só vira pendência perto do vencimento (ou sem data)', () => {
    const conta = (id: string, vencimento: string | null): Conta => ({ id, ordem: 1, item: id, vencimento, valor: null, pago: false, obs: '', repete: false, origem: null });
    const g: Garagem = { ...garagemVazia(), contas: [conta('longe', '2027-12-01'), conta('perto', '2026-12-20'), conta('sem-data', null)] };
    expect(pendencias(g, [], '2026-12-05').filter((p) => p.tipo === 'conta').map((p) => p.ref)).toEqual(['perto', 'sem-data']);
  });
});

describe('pontos menores', () => {
  it('recusa datas que não existem', () => {
    expect(isIsoData('2026-02-31')).toBe(false);
    expect(isIsoData('2028-02-29')).toBe(true);
  });

  it('usa a data local do último backup', () => {
    expect(dataLocalDe('2026-12-01T10:00:00.000Z')).toMatch(/^2026-12-0[12]$/);
    expect(dataLocalDe('lixo-qualquer')).toBe('lixo-qualq');
  });

  it('custo por km usa os km rodados nos últimos 12 meses', () => {
    const g: Garagem = {
      ...garagemVazia(),
      odometro: [
        { id: 'a', data: '2025-06-01', km: 140000 },
        { id: 'b', data: '2025-12-01', km: 150000 },
        { id: 'c', data: '2026-12-01', km: 160000 },
      ],
      historico: [{ id: 'h', itemId: 'oleo', item: 'Óleo', data: '2026-06-01', km: null, valor: 500, obs: '' }],
    };
    expect(custos12Meses(g, '2026-12-05').custoKm).toBe(0.05);
  });

  it('não calcula km/l com dois tanques no mesmo km', () => {
    const g: Garagem = {
      ...garagemVazia(),
      abastecimentos: [
        { id: 'x', data: '2026-12-01', km: 161000, litros: 50, valor: 300 },
        { id: 'y', data: '2026-12-01', km: 161000, litros: 10, valor: 60 },
      ],
    };
    expect(consumoPorAbastecimento(g).map((c) => c.kmL)).toEqual([null, null]);
  });

  it('a fila salva uma alteração por vez, na ordem', async () => {
    const naFila = criarFila();
    const ordem: number[] = [];
    const espera = (n: number, ms: number) => naFila(() => new Promise<void>((r) => setTimeout(() => { ordem.push(n); r(); }, ms)));
    await Promise.all([espera(1, 20), espera(2, 0), naFila(() => Promise.reject(new Error('x'))).catch(() => {}), espera(3, 0)]);
    expect(ordem).toEqual([1, 2, 3]);
  });
});

describe('backup cancelado', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('distingue cancelar de não conseguir compartilhar', async () => {
    vi.stubGlobal('navigator', { canShare: () => true, share: () => Promise.reject(new DOMException('x', 'AbortError')) });
    expect(await compartilharBackup(garagemVazia())).toBe('cancelado');
    vi.stubGlobal('navigator', { canShare: () => true, share: () => Promise.reject(new Error('falhou')) });
    expect(await compartilharBackup(garagemVazia())).toBe('indisponivel');
    vi.stubGlobal('navigator', {});
    expect(await compartilharBackup(garagemVazia())).toBe('indisponivel');
    vi.stubGlobal('navigator', { canShare: () => true, share: () => Promise.resolve() });
    expect(await compartilharBackup(garagemVazia())).toBe('compartilhado');
  });
});
