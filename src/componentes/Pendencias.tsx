import { fmtData, fmtHojeCurto, fmtKm, fmtInt, fmtMesAno, minusculaInicial } from '../formato';
import type { ProximaTroca } from '../calculos';
import type { Pendencia } from '../types';

interface Props {
  veiculo: string;
  km: number | null;
  kmMes: number | null;
  proxima: ProximaTroca | null;
  itens: Pendencia[];
  hoje: string;
  erro: boolean;
  onResolver: (p: Pendencia) => void;
  onRegistrarTroca: (servicoId: string) => void;
  onBackup: () => void;
}

const detalhe = (p: Pendencia): string => (p.tipo === 'nota' ? `Anotado em ${fmtData(p.detalhe)}` : p.detalhe);

export const Pendencias = ({ veiculo, km, kmMes, proxima, itens, hoje, erro, onResolver, onRegistrarTroca, onBackup }: Props) => (
  <section className="hero" id="pendencias">
    <div className="hero-topo">
      <span>
        {veiculo} · {fmtKm(km)}
        {kmMes !== null ? ` · ${fmtInt(kmMes)} km/mês` : ''}
      </span>
      <span>{fmtHojeCurto(new Date(`${hoje}T12:00:00`))}</span>
    </div>
    <h1 className="hero-titulo">
      {itens.length} {itens.length === 1 ? 'pendência' : 'pendências'}
    </h1>
    {proxima ? (
      <p className="hero-prox">
        Próxima troca: <b>{minusculaInicial(proxima.item)}</b>, por volta de <b>{fmtMesAno(proxima.quando)}</b>.
      </p>
    ) : (
      <p className="hero-prox">Registre a quilometragem e as últimas trocas para ver as previsões.</p>
    )}
    {itens.length === 0 ? <p className="hero-vazio">Nada pendente agora.</p> : null}
    <ul className="pend">
      {itens.map((p) => (
        <li key={p.id}>
          {p.tipo === 'item' || p.tipo === 'backup' ? (
            <>
              <span className="pend-texto">
                <span>{p.titulo}</span>
                <span className="pend-sub">{detalhe(p)}</span>
              </span>
              <button
                type="button"
                className="pend-botao"
                onClick={() => (p.tipo === 'item' ? onRegistrarTroca(p.ref) : onBackup())}
              >
                {p.tipo === 'item' ? 'Registrar troca' : 'Fazer backup'}
              </button>
            </>
          ) : (
            <label>
              <input
                type="checkbox"
                aria-label={p.tipo === 'conta' ? 'Marcar como pago' : 'Marcar como resolvido'}
                onChange={() => onResolver(p)}
              />
              <span className="pend-texto">
                <span>{p.titulo}</span>
                <span className="pend-sub">{detalhe(p)}</span>
              </span>
            </label>
          )}
        </li>
      ))}
    </ul>
    {erro ? <p className="nao-salvo hero-erro">Não foi possível salvar no aparelho.</p> : null}
  </section>
);
