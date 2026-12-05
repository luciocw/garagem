import { useState, type FormEvent } from 'react';
import { LIMITE_DIAS, statusConta } from '../calculos';
import { campoNumero, campoTexto } from '../formulario';
import { fmtData, fmtReais } from '../formato';
import { adicionarConta, desfazerPagamento, editarConta, pagarConta, removerConta, type DadosConta } from '../registros';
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

/** null = formulário fechado; 'nova' = adicionando; uma conta = editando essa conta. */
type Formulario = null | 'nova' | Conta;

export const Contas = ({ contas, hoje, onSalvar }: Props) => {
  const [form, setForm] = useState<Formulario>(null);
  const ordenadas = [...contas].sort((a, b) => Number(a.pago) - Number(b.pago) || (a.vencimento ?? '9').localeCompare(b.vencimento ?? '9') || a.ordem - b.ordem);
  const editando = form !== null && form !== 'nova' ? form : null;

  const remover = (c: Conta) => {
    if (window.confirm(`Remover "${c.item}"?`)) void onSalvar((g) => removerConta(g, c.id));
  };

  const enviar = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const d = new FormData(ev.currentTarget);
    const dados: DadosConta = {
      item: campoTexto(d, 'conta'),
      vencimento: campoTexto(d, 'vencimento') || null,
      valor: campoNumero(d, 'valor'),
      repete: d.get('repete') === 'sim',
    };
    if (!dados.item) return;
    const ok = await onSalvar((g) => (editando ? editarConta(g, editando.id, dados) : adicionarConta(g, dados)));
    if (ok) setForm(null);
  };

  return (
    <section className="cartao" id="contas">
      <div className="cabeca">
        <h2>Contas</h2>
        <button className="mini" type="button" onClick={() => setForm((f) => (f === null ? 'nova' : null))}>
          {form !== null ? 'Fechar' : 'Adicionar conta'}
        </button>
      </div>
      {ordenadas.length === 0 && form === null ? <p className="suave">IPVA, licenciamento, seguro… adicione para não esquecer.</p> : null}
      <ul className="lista">
        {ordenadas.map((c) => {
          const st = statusConta(c.vencimento, c.pago, hoje);
          const detalhes = [c.vencimento ? fmtData(c.vencimento) : null, c.valor !== null ? fmtReais(c.valor) : null, c.repete ? 'todo ano' : null]
            .filter(Boolean)
            .join(' · ');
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
                  <button className="mini" type="button" onClick={() => void onSalvar((g) => desfazerPagamento(g, c.id))}>Desfazer</button>
                ) : (
                  <button className="mini" type="button" onClick={() => void onSalvar((g) => pagarConta(g, c.id))}>Pagar</button>
                )}
                <button className="mini" type="button" onClick={() => setForm(c)}>Editar</button>
                <button className="mini" type="button" onClick={() => remover(c)} aria-label={`Remover ${c.item}`}>Remover</button>
              </span>
            </li>
          );
        })}
      </ul>
      {form !== null ? (
        <form className="form" onSubmit={enviar} key={editando?.id ?? 'nova'}>
          <h3>{editando ? `Editar ${editando.item}` : 'Nova conta'}</h3>
          <label>Conta<input type="text" name="conta" maxLength={120} defaultValue={editando?.item ?? ''} required autoFocus /></label>
          <label>Vencimento<input type="date" name="vencimento" defaultValue={editando?.vencimento ?? ''} /></label>
          <label>Valor (R$)<input type="number" name="valor" min="0" step="0.01" inputMode="decimal" defaultValue={editando?.valor ?? ''} /></label>
          <label className="marcar largo">
            <input type="checkbox" name="repete" value="sim" defaultChecked={editando?.repete ?? false} />
            Repete todo ano (ao pagar, já cria a do ano seguinte)
          </label>
          <div className="acoes"><button className="botao" type="submit">{editando ? 'Salvar' : 'Adicionar'}</button></div>
        </form>
      ) : null}
    </section>
  );
};
