import { fmtData, fmtDec1, fmtDec2, fmtKm, fmtReais } from '../formato';
import type { Consumo, ResumoCombustivel } from '../calculos';
import type { Abastecimento } from '../types';

interface Props {
  resumo: ResumoCombustivel;
  abastecimentos: Abastecimento[];
  consumo: Consumo[];
  onAnotar: () => void;
}

export const Combustivel = ({ resumo, abastecimentos, consumo, onAnotar }: Props) => {
  const recentes = [...abastecimentos].sort((a, b) => b.km - a.km).slice(0, 5);
  const porId = new Map(consumo.map((c) => [c.id, c]));
  return (
    <section className="cartao" id="combustivel">
      <h2>Combustível</h2>
      {resumo.quantidade < 2 ? (
        <p className="suave grande">Anote dois tanques cheios seguidos e o consumo em km/l aparece aqui.</p>
      ) : (
        <div className="numeros">
          <div><span className="suave">Consumo</span><b>{fmtDec1(resumo.mediaKmL)} km/l</b></div>
          <div><span className="suave">Custo por km</span><b>{fmtReais(resumo.custoKm)}</b></div>
          <div><span className="suave">Gasto registrado</span><b>{fmtReais(resumo.gastoTotal)}</b></div>
        </div>
      )}
      <ul className="lista">
        {recentes.map((r) => {
          const c = porId.get(r.id);
          return (
            <li key={r.id}>
              <span className="lista-texto">
                <span>{fmtData(r.data)} · {fmtKm(r.km)}</span>
                <span className="suave">
                  {fmtDec2(r.litros)} L · {fmtReais(r.valor)}
                  {c?.precoLitro != null ? ` · ${fmtReais(c.precoLitro)}/L` : ''}
                </span>
              </span>
              <b>{c?.kmL != null ? `${fmtDec1(c.kmL)} km/l` : '—'}</b>
            </li>
          );
        })}
      </ul>
      <button className="botao laranja" type="button" onClick={onAnotar}>Anotar abastecimento</button>
    </section>
  );
};
