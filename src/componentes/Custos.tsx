import { fmtData, fmtKm, fmtReais } from '../formato';
import type { Custos as DadosCustos } from '../calculos';
import type { RegistroServico } from '../types';

interface Props {
  custos: DadosCustos;
  historico: RegistroServico[];
}

export const Custos = ({ custos, historico }: Props) => {
  const recentes = [...historico].sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5);
  return (
    <section className="cartao" id="custos">
      <div className="cabeca">
        <h2>Custos</h2>
        <span className="suave">últimos 12 meses</span>
      </div>
      <div className="numeros">
        <div><span className="suave">Total</span><b>{fmtReais(custos.total)}</b></div>
        <div><span className="suave">Manutenção</span><b>{fmtReais(custos.manutencao)}</b></div>
        <div><span className="suave">Combustível</span><b>{fmtReais(custos.combustivel)}</b></div>
      </div>
      <p className="suave">
        Custo por km: <b>{fmtReais(custos.custoKm)}</b>, contando só o que foi registrado aqui.
      </p>
      <ul className="lista">
        {recentes.map((r) => (
          <li key={r.id}>
            <span className="lista-texto">
              <span>{r.item}</span>
              <span className="suave">{[fmtData(r.data), r.km !== null ? fmtKm(r.km) : null].filter(Boolean).join(' · ')}</span>
            </span>
            <b>{fmtReais(r.valor)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
};
