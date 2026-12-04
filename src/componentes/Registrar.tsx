import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { novoId } from '../catalogo';
import { hojeIso } from '../datas';
import { campoNumero, campoTexto } from '../formulario';
import type { Garagem, Servico } from '../types';

export type Formulario = 'km' | 'tanque' | 'servico' | 'nota';

interface Props {
  aberto: Formulario;
  servicoInicial: string | null;
  servicos: Servico[];
  erro: boolean;
  onSalvar: (alteracao: (g: Garagem) => Garagem) => Promise<boolean>;
  onFechar: () => void;
}

const Acoes = ({ onFechar }: { onFechar: () => void }) => (
  <div className="acoes">
    <button className="botao" type="submit">Salvar</button>
    <button className="botao secundario" type="button" onClick={onFechar}>Cancelar</button>
  </div>
);

const Campo = ({ rotulo, children, largo = false }: { rotulo: string; children: ReactNode; largo?: boolean }) => (
  <label className={largo ? 'largo' : undefined}>
    {rotulo}
    {children}
  </label>
);

export const Registrar = ({ aberto, servicoInicial, servicos, erro, onSalvar, onFechar }: Props) => {
  const caixa = useRef<HTMLElement>(null);
  const hoje = hojeIso();

  useEffect(() => {
    caixa.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [aberto, servicoInicial]);

  const enviar = (montar: (dados: FormData) => ((g: Garagem) => Garagem) | null) => async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const alteracao = montar(new FormData(ev.currentTarget));
    if (!alteracao) return;
    if (await onSalvar(alteracao)) onFechar();
  };

  const salvarKm = enviar((d) => {
    const data = campoTexto(d, 'data');
    const km = campoNumero(d, 'km');
    if (!data || km === null || km <= 0) return null;
    return (g) => ({ ...g, odometro: [...g.odometro, { id: novoId(), data, km }] });
  });

  const salvarTanque = enviar((d) => {
    const data = campoTexto(d, 'data');
    const km = campoNumero(d, 'km');
    const litros = campoNumero(d, 'litros');
    const valor = campoNumero(d, 'valor');
    if (!data || km === null || litros === null || litros <= 0 || valor === null) return null;
    return (g) => ({ ...g, abastecimentos: [...g.abastecimentos, { id: novoId(), data, km, litros, valor }] });
  });

  const salvarServico = enviar((d) => {
    const id = campoTexto(d, 'item');
    const data = campoTexto(d, 'data');
    const km = campoNumero(d, 'km');
    const valor = campoNumero(d, 'valor');
    const obs = campoTexto(d, 'obs');
    const servico = servicos.find((s) => s.id === id);
    if (!servico || !data) return null;
    return (g) => ({
      ...g,
      servicos: g.servicos.map((s) => (s.id === id ? { ...s, ultimaData: data, ultimoKm: km, obs: obs || s.obs } : s)),
      historico: [...g.historico, { id: novoId(), itemId: id, item: servico.item, data, km, valor, obs }],
      odometro: km !== null ? [...g.odometro, { id: novoId(), data, km }] : g.odometro,
    });
  });

  const salvarNota = enviar((d) => {
    const texto = campoTexto(d, 'texto');
    if (!texto) return null;
    return (g) => ({ ...g, anotacoes: [...g.anotacoes, { id: novoId(), texto, data: hoje, resolvido: false }] });
  });

  return (
    <section className="cartao" id="registrar" ref={caixa}>
      {aberto === 'km' ? (
        <form className="form" onSubmit={salvarKm}>
          <h3>Atualizar quilometragem</h3>
          <Campo rotulo="Data"><input type="date" name="data" defaultValue={hoje} required /></Campo>
          <Campo rotulo="Km no painel do carro"><input type="number" name="km" min="0" step="1" inputMode="numeric" required autoFocus /></Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {aberto === 'tanque' ? (
        <form className="form" onSubmit={salvarTanque}>
          <h3>Abastecimento com tanque cheio</h3>
          <Campo rotulo="Data"><input type="date" name="data" defaultValue={hoje} required /></Campo>
          <Campo rotulo="Km no painel"><input type="number" name="km" min="0" step="1" inputMode="numeric" required autoFocus /></Campo>
          <Campo rotulo="Litros"><input type="number" name="litros" min="0" step="0.01" inputMode="decimal" required /></Campo>
          <Campo rotulo="Valor total (R$)"><input type="number" name="valor" min="0" step="0.01" inputMode="decimal" required /></Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {aberto === 'servico' ? (
        <form className="form" onSubmit={salvarServico} key={servicoInicial ?? 'servico'}>
          <h3>Serviço feito</h3>
          <Campo rotulo="Item">
            <select name="item" defaultValue={servicoInicial ?? servicos[0]?.id}>
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>{s.item}</option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Data"><input type="date" name="data" defaultValue={hoje} required /></Campo>
          <Campo rotulo="Km (se souber)"><input type="number" name="km" min="0" step="1" inputMode="numeric" /></Campo>
          <Campo rotulo="Quanto custou (R$)"><input type="number" name="valor" min="0" step="0.01" inputMode="decimal" /></Campo>
          <Campo rotulo="Observação" largo><input type="text" name="obs" maxLength={200} /></Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {aberto === 'nota' ? (
        <form className="form" onSubmit={salvarNota}>
          <h3>Anotação para a próxima revisão</h3>
          <Campo rotulo="O que comentar com o mecânico" largo><input type="text" name="texto" maxLength={300} required autoFocus /></Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {erro ? <p className="nao-salvo">Não foi possível salvar no aparelho.</p> : null}
    </section>
  );
};
