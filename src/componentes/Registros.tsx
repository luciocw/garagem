import { useState, type ReactNode } from 'react';
import { fmtData, fmtDec2, fmtKm, fmtReais } from '../formato';
import { marcarAnotacao, removerAbastecimento, removerAnotacao, removerLeitura, removerRegistroServico, type Edicao } from '../registros';
import type { Garagem } from '../types';

type Aba = Edicao['tipo'];

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'km', rotulo: 'Km' },
  { id: 'tanque', rotulo: 'Tanques' },
  { id: 'servico', rotulo: 'Serviços' },
  { id: 'nota', rotulo: 'Notas' },
];

const POR_PAGINA = 10;

interface Props {
  garagem: Garagem;
  onSalvar: (alteracao: (g: Garagem) => Garagem) => Promise<boolean>;
  onCorrigir: (edicao: Edicao) => void;
}

interface Linha {
  id: string;
  data: string;
  titulo: ReactNode;
  detalhe: ReactNode;
  selo?: { texto: string; tom: string };
  edicao: Edicao;
  apagar: (g: Garagem) => Garagem;
  extra?: { rotulo: string; alteracao: (g: Garagem) => Garagem };
}

const linhas = (g: Garagem, aba: Aba): Linha[] => {
  if (aba === 'km') {
    return g.odometro.map((r) => ({
      id: r.id, data: r.data, titulo: fmtKm(r.km), detalhe: fmtData(r.data),
      edicao: { tipo: 'km', registro: r }, apagar: (x) => removerLeitura(x, r.id),
    }));
  }
  if (aba === 'tanque') {
    return g.abastecimentos.map((r) => ({
      id: r.id, data: r.data, titulo: `${fmtData(r.data)} · ${fmtKm(r.km)}`, detalhe: `${fmtDec2(r.litros)} L · ${fmtReais(r.valor)}`,
      edicao: { tipo: 'tanque', registro: r }, apagar: (x) => removerAbastecimento(x, r.id),
    }));
  }
  if (aba === 'servico') {
    return g.historico.map((r) => ({
      id: r.id, data: r.data, titulo: r.item,
      detalhe: [fmtData(r.data), r.km !== null ? fmtKm(r.km) : null, r.valor !== null ? fmtReais(r.valor) : null, r.obs || null]
        .filter(Boolean)
        .join(' · '),
      edicao: { tipo: 'servico', registro: r }, apagar: (x) => removerRegistroServico(x, r.id),
    }));
  }
  return g.anotacoes.map((n) => ({
    id: n.id, data: n.data, titulo: n.texto, detalhe: `Anotado em ${fmtData(n.data)}`,
    selo: n.resolvido ? { texto: 'Resolvida', tom: 'ok' } : { texto: 'Aberta', tom: 'atencao' },
    edicao: { tipo: 'nota', registro: n }, apagar: (x) => removerAnotacao(x, n.id),
    extra: { rotulo: n.resolvido ? 'Reabrir' : 'Resolver', alteracao: (x) => marcarAnotacao(x, n.id, !n.resolvido) },
  }));
};

export const Registros = ({ garagem, onSalvar, onCorrigir }: Props) => {
  const [aba, setAba] = useState<Aba>('km');
  const [todos, setTodos] = useState(false);
  // Mais recentes primeiro; no mesmo dia, o último registrado primeiro.
  const lista = linhas(garagem, aba)
    .map((l, i) => ({ l, i }))
    .sort((a, b) => b.l.data.localeCompare(a.l.data) || b.i - a.i)
    .map(({ l }) => l);
  const visiveis = todos ? lista : lista.slice(0, POR_PAGINA);

  const apagar = (alteracao: Linha['apagar']) => {
    if (window.confirm('Apagar este registro? Não dá para desfazer.')) void onSalvar(alteracao);
  };

  return (
    <section className="cartao" id="registros">
      <div className="cabeca">
        <h2>Registros</h2>
        <span className="suave">corrigir ou apagar</span>
      </div>
      <div className="abas" role="tablist" aria-label="Tipo de registro">
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            className="mini"
            aria-selected={aba === a.id}
            onClick={() => {
              setAba(a.id);
              setTodos(false);
            }}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      {lista.length === 0 ? <p className="suave">Nada registrado aqui ainda.</p> : null}
      <ul className="lista">
        {visiveis.map(({ extra, ...l }) => (
          <li key={l.id}>
            <span className="lista-texto">
              <span>{l.titulo}</span>
              <span className="suave">{l.detalhe}</span>
            </span>
            <span className="lista-direita">
              {l.selo ? <span className={`selo ${l.selo.tom}`}>{l.selo.texto}</span> : null}
              {extra ? (
                <button className="mini" type="button" onClick={() => void onSalvar(extra.alteracao)}>{extra.rotulo}</button>
              ) : null}
              <button className="mini" type="button" onClick={() => onCorrigir(l.edicao)}>Corrigir</button>
              <button className="mini" type="button" onClick={() => apagar(l.apagar)}>Apagar</button>
            </span>
          </li>
        ))}
      </ul>
      {lista.length > POR_PAGINA ? (
        <button className="mini" type="button" onClick={() => setTodos((v) => !v)}>
          {todos ? 'Mostrar menos' : `Mostrar todos (${lista.length})`}
        </button>
      ) : null}
    </section>
  );
};
