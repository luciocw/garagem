import { useState, type FormEvent } from 'react';
import { LIMITE_DIAS, statusConta } from '../calculos';
import { novoId } from '../catalogo';
import { campoNumero, campoTexto } from '../formulario';
import { fmtData, fmtReais } from '../formato';
import type { Conta, Garagem } from '../types';

interface Props {
  contas: Conta[];
  hoje: string;
  onSalvar: (alteracao: (g: Garagem) => Garagem) => Promise<boolean>;
}

const tom = (pago: boolean, dias: number | null): string => {
  if (pago) return 'ok';
  if (dias !== null && dias < 0) return 'ruim';
  if (dias !== null && dias <= LIMITE_DIAS) return 'atencao';
  return 'neutro';
};

export const Contas = ({ contas, hoje, onSalvar }: Props) => {
  const [adicionando, setAdicionando] = useState(false);
  const ordenadas = [...contas].sort((a, b) => a.ordem - b.ordem);

  const alternarPago = (id: string) => onSalvar((g) => ({ ...g, contas: g.contas.map((c) => (c.id === id ? { ...c, pago: !c.pago } : c)) }));

  const remover = (id: string) => onSalvar((g) => ({ ...g, contas: g.contas.filter((c) => c.id !== id) }));

  const adicionar = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const dados = new FormData(ev.currentTarget);
    const item = campoTexto(dados, 'conta');
    if (!item) return;
    const vencimento = campoTexto(dados, 'vencimento') || null;
    const valor = campoNumero(dados, 'valor');
    const ok = await onSalvar((g) => ({
      ...g,
      contas: [...g.contas, { id: novoId(), ordem: Math.max(0, ...g.contas.map((c) => c.ordem)) + 1, item, vencimento, valor, pago: false, obs: '' }],
    }));
    if (ok) setAdicionando(false);
  };

  return (
    <section className="cartao" id="contas">
      <div className="cabeca">
        <h2>Contas</h2>
        <button className="mini" type="button" onClick={() => setAdicionando((v) => !v)}>
          {adicionando ? 'Fechar' : 'Adicionar conta'}
        </button>
      </div>
      {ordenadas.length === 0 && !adicionando ? <p className="suave">IPVA, licenciamento, seguro… adicione para não esquecer.</p> : null}
      <ul className="lista">
        {ordenadas.map((c) => {
          const st = statusConta(c.vencimento, c.pago, hoje);
          const detalhes = [c.vencimento ? fmtData(c.vencimento) : null, c.valor !== null ? fmtReais(c.valor) : null].filter(Boolean).join(' · ');
          return (
            <li key={c.id}>
              <span className="lista-texto">
                <span>{c.item}</span>
                {detalhes ? <span className="suave">{detalhes}</span> : null}
                {c.obs ? <span className="suave">{c.obs}</span> : null}
              </span>
              <span className="lista-direita">
                <span className={`selo ${tom(c.pago, st.dias)}`}>{st.texto}</span>
                {c.pago ? (
                  <>
                    <button className="mini" type="button" onClick={() => void alternarPago(c.id)}>Desfazer</button>
                    <button className="mini" type="button" onClick={() => void remover(c.id)} aria-label={`Remover ${c.item}`}>Remover</button>
                  </>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
      {adicionando ? (
        <form className="form" onSubmit={adicionar}>
          <label>Conta<input type="text" name="conta" maxLength={120} required autoFocus /></label>
          <label>Vencimento<input type="date" name="vencimento" /></label>
          <label>Valor (R$)<input type="number" name="valor" min="0" step="0.01" inputMode="decimal" /></label>
          <div className="acoes"><button className="botao" type="submit">Adicionar</button></div>
        </form>
      ) : null}
    </section>
  );
};
