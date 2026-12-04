import { fmtKm, fmtMesAno, semParenteses } from '../formato';
import type { Servico, SituacaoServico } from '../types';

interface Props {
  servicos: Servico[];
  situacoes: SituacaoServico[];
  onRegistrar: (servicoId: string) => void;
}

const quando = (s: SituacaoServico): string => {
  if (s.situacao === 'Vencido') return s.faltaKm !== null && s.faltaKm < 0 ? `passou ${fmtKm(-s.faltaKm)}` : 'vencido';
  if (s.vencePor === 'km' && s.faltaKm !== null) return `faltam ${fmtKm(s.faltaKm)}`;
  return fmtMesAno(s.proximaData ?? s.previsao);
};

export const Desgaste = ({ servicos, situacoes, onRegistrar }: Props) => {
  const nome = (id: string): string => servicos.find((s) => s.id === id)?.item ?? id;
  const comUso = situacoes
    .filter((s): s is SituacaoServico & { uso: number } => s.uso !== null)
    .sort((a, b) => b.uso - a.uso);
  const semRegistro = situacoes.filter((s) => s.situacao === 'Sem registro');

  return (
    <section className="cartao" id="desgaste">
      <div className="cabeca">
        <h2>Desgaste</h2>
        <span className="suave">% do intervalo já usado</span>
      </div>
      {comUso.length === 0 ? <p className="suave">Registre as últimas trocas para ver o desgaste de cada item.</p> : null}
      <div className="barras">
        {comUso.map((s) => {
          const alerta = s.situacao === 'Vencido' || s.situacao === 'Perto de vencer';
          const pct = Math.min(s.uso, 1) * 100;
          return (
            <div className="barra-linha" key={s.id}>
              <div className="barra-topo">
                <span>{nome(s.id)}</span>
                <span className={alerta ? 'alerta' : undefined}>{quando(s)}</span>
              </div>
              <div className="barra" role="img" aria-label={`${nome(s.id)}: ${Math.round(pct)}% do intervalo usado`}>
                <span className={alerta ? 'laranja' : undefined} style={{ width: `${Math.max(1, pct)}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      {semRegistro.length > 0 ? (
        <div className="sem-historico">
          <p className="suave">Sem histórico ainda. Toque para registrar quando fizer:</p>
          <div className="chips">
            {semRegistro.map((s) => (
              <button key={s.id} type="button" className="chip" onClick={() => onRegistrar(s.id)}>
                {semParenteses(nome(s.id))}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
};
