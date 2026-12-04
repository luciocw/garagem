import { useState } from 'react';
import { consumoPorAbastecimento, custos12Meses, kmAtual, kmPorMes, pendencias, proximaTroca, resumoCombustivel, situacoes } from './calculos';
import { hojeIso } from './datas';
import { useGaragem, useSalvar } from './dados';
import { Backup } from './componentes/Backup';
import { Combustivel } from './componentes/Combustivel';
import { Contas } from './componentes/Contas';
import { Custos } from './componentes/Custos';
import { Desgaste } from './componentes/Desgaste';
import { IconeKm, IconeNota, IconeServico, IconeTanque } from './componentes/Icones';
import { Pendencias } from './componentes/Pendencias';
import { Registrar, type Formulario } from './componentes/Registrar';
import type { Pendencia } from './types';

const ATALHOS: { id: Formulario; rotulo: string; Icone: () => React.JSX.Element }[] = [
  { id: 'km', rotulo: 'Km', Icone: IconeKm },
  { id: 'tanque', rotulo: 'Tanque', Icone: IconeTanque },
  { id: 'servico', rotulo: 'Serviço', Icone: IconeServico },
  { id: 'nota', rotulo: 'Nota', Icone: IconeNota },
];

export const App = () => {
  const garagem = useGaragem();
  const { salvar, erro } = useSalvar();
  const [aberto, setAberto] = useState<Formulario | null>(null);
  const [servicoInicial, setServicoInicial] = useState<string | null>(null);

  const hoje = hojeIso();
  const sit = situacoes(garagem, hoje);
  const servicosOrdenados = [...garagem.servicos].sort((a, b) => a.ordem - b.ordem);

  const abrir = (form: Formulario, servico: string | null = null) => {
    setServicoInicial(servico);
    setAberto((atual) => (atual === form && servico === null ? null : form));
  };

  const fechar = () => {
    setAberto(null);
    setServicoInicial(null);
  };

  const resolver = (p: Pendencia) => {
    if (p.tipo === 'conta') {
      void salvar((g) => ({ ...g, contas: g.contas.map((c) => (c.id === p.ref ? { ...c, pago: true } : c)) }));
      return;
    }
    if (p.tipo === 'nota') {
      void salvar((g) => ({ ...g, anotacoes: g.anotacoes.map((n) => (n.id === p.ref ? { ...n, resolvido: true } : n)) }));
    }
  };

  const irParaBackup = () => document.getElementById('backup')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <main className="app">
      <Pendencias
        veiculo={garagem.veiculo}
        km={kmAtual(garagem)}
        kmMes={kmPorMes(garagem)}
        proxima={proximaTroca(garagem, sit)}
        itens={pendencias(garagem, sit, hoje)}
        erro={erro && aberto === null}
        onResolver={resolver}
        onRegistrarTroca={(id) => abrir('servico', id)}
        onBackup={irParaBackup}
      />

      <nav className="atalhos" aria-label="Registrar">
        {ATALHOS.map(({ id, rotulo, Icone }) => (
          <button key={id} type="button" className="atalho" aria-pressed={aberto === id} onClick={() => abrir(id)}>
            <Icone />
            {rotulo}
          </button>
        ))}
      </nav>

      {aberto ? (
        <Registrar
          aberto={aberto}
          servicoInicial={servicoInicial}
          servicos={servicosOrdenados}
          erro={erro}
          onSalvar={salvar}
          onFechar={fechar}
        />
      ) : null}

      <div className="grade">
        <Desgaste servicos={garagem.servicos} situacoes={sit} onRegistrar={(id) => abrir('servico', id)} />
        <div className="coluna">
          <Custos custos={custos12Meses(garagem, hoje)} historico={garagem.historico} />
          <Combustivel
            resumo={resumoCombustivel(garagem)}
            abastecimentos={garagem.abastecimentos}
            consumo={consumoPorAbastecimento(garagem)}
            onAnotar={() => abrir('tanque')}
          />
          <Contas contas={garagem.contas} hoje={hoje} onSalvar={salvar} />
        </div>
      </div>

      <Backup garagem={garagem} onSalvar={salvar} />

      <details className="notas">
        <summary>Como os prazos são calculados</summary>
        <ul>
          <li>Cada item vence pelo que vier primeiro: a quilometragem ou o tempo desde a última troca.</li>
          <li>
            Os intervalos seguem o plano de manutenção Toyota do RAV4 2.0 CVT (revisão a cada 10 mil km ou 12 meses). Pneus (45 mil km ou 5
            anos) e bateria (3 anos) são referências gerais.
          </li>
          <li>Um item vira pendência quando vence ou faltam até 1.500 km ou 45 dias.</li>
          <li>A data prevista dos itens por km usa a sua média de km por mês, calculada pelas quilometragens registradas.</li>
        </ul>
      </details>
    </main>
  );
};
