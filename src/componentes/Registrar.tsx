import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { novoId } from '../catalogo';
import { hojeIso } from '../datas';
import { campoNumero, campoTexto } from '../formulario';
import { avisoKm, registrarServico, semRegistroEditado, type Edicao } from '../registros';
import type { Garagem, Servico } from '../types';

export type Formulario = 'km' | 'tanque' | 'servico' | 'nota';

interface Props {
  aberto: Formulario;
  servicoInicial: string | null;
  edicao: Edicao | null;
  garagem: Garagem;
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

const valor = (n: number | null | undefined): string => (n === null || n === undefined ? '' : String(n));

export const Registrar = ({ aberto, servicoInicial, edicao, garagem, servicos, erro, onSalvar, onFechar }: Props) => {
  const caixa = useRef<HTMLElement>(null);
  const hoje = hojeIso();
  const corrigindo = edicao !== null;

  useEffect(() => {
    caixa.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [aberto, servicoInicial, edicao]);

  /** Pergunta antes de salvar uma quilometragem que parece errada. */
  const kmConfere = (data: string, km: number): boolean => {
    const aviso = avisoKm(semRegistroEditado(garagem, edicao), data, km);
    return aviso === null || window.confirm(`${aviso} Salvar mesmo assim?`);
  };

  const enviar = (montar: (dados: FormData) => ((g: Garagem) => Garagem) | null) => async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const alteracao = montar(new FormData(ev.currentTarget));
    if (!alteracao) return;
    if (await onSalvar((g) => alteracao(semRegistroEditado(g, edicao)))) onFechar();
  };

  const salvarKm = enviar((d) => {
    const data = campoTexto(d, 'data');
    const km = campoNumero(d, 'km');
    if (!data || km === null || km <= 0 || !kmConfere(data, km)) return null;
    return (g) => ({ ...g, odometro: [...g.odometro, { id: novoId(), data, km }] });
  });

  const salvarTanque = enviar((d) => {
    const data = campoTexto(d, 'data');
    const km = campoNumero(d, 'km');
    const litros = campoNumero(d, 'litros');
    const valorTotal = campoNumero(d, 'valor');
    if (!data || km === null || litros === null || litros <= 0 || valorTotal === null || !kmConfere(data, km)) return null;
    return (g) => ({ ...g, abastecimentos: [...g.abastecimentos, { id: novoId(), data, km, litros, valor: valorTotal }] });
  });

  const salvarServico = enviar((d) => {
    const itemId = campoTexto(d, 'item');
    const data = campoTexto(d, 'data');
    const km = campoNumero(d, 'km');
    if (!servicos.some((s) => s.id === itemId) || !data) return null;
    if (km !== null && !kmConfere(data, km)) return null;
    const registro = { itemId, data, km, valor: campoNumero(d, 'valor'), obs: campoTexto(d, 'obs') };
    return (g) => registrarServico(g, registro);
  });

  const salvarNota = enviar((d) => {
    const texto = campoTexto(d, 'texto');
    if (!texto) return null;
    const nota = edicao?.tipo === 'nota' ? { ...edicao.registro, texto } : { id: novoId(), texto, data: hoje, resolvido: false };
    return (g) => ({ ...g, anotacoes: [...g.anotacoes, nota] });
  });

  const km = edicao?.tipo === 'km' ? edicao.registro : null;
  const tanque = edicao?.tipo === 'tanque' ? edicao.registro : null;
  const servico = edicao?.tipo === 'servico' ? edicao.registro : null;
  const nota = edicao?.tipo === 'nota' ? edicao.registro : null;
  const chave = edicao?.registro.id ?? servicoInicial ?? 'novo';

  return (
    <section className="cartao" id="registrar" ref={caixa}>
      {aberto === 'km' ? (
        <form className="form" onSubmit={salvarKm} key={chave}>
          <h3>{corrigindo ? 'Corrigir quilometragem' : 'Atualizar quilometragem'}</h3>
          <Campo rotulo="Data"><input type="date" name="data" defaultValue={km?.data ?? hoje} required /></Campo>
          <Campo rotulo="Km no painel do carro">
            <input type="number" name="km" min="0" step="1" inputMode="numeric" defaultValue={valor(km?.km)} required autoFocus />
          </Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {aberto === 'tanque' ? (
        <form className="form" onSubmit={salvarTanque} key={chave}>
          <h3>{corrigindo ? 'Corrigir abastecimento' : 'Abastecimento com tanque cheio'}</h3>
          <Campo rotulo="Data"><input type="date" name="data" defaultValue={tanque?.data ?? hoje} required /></Campo>
          <Campo rotulo="Km no painel">
            <input type="number" name="km" min="0" step="1" inputMode="numeric" defaultValue={valor(tanque?.km)} required autoFocus />
          </Campo>
          <Campo rotulo="Litros">
            <input type="number" name="litros" min="0" step="0.01" inputMode="decimal" defaultValue={valor(tanque?.litros)} required />
          </Campo>
          <Campo rotulo="Valor total (R$)">
            <input type="number" name="valor" min="0" step="0.01" inputMode="decimal" defaultValue={valor(tanque?.valor)} required />
          </Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {aberto === 'servico' ? (
        <form className="form" onSubmit={salvarServico} key={chave}>
          <h3>{corrigindo ? 'Corrigir serviço' : 'Serviço feito'}</h3>
          <Campo rotulo="Item">
            <select name="item" defaultValue={servico?.itemId ?? servicoInicial ?? servicos[0]?.id}>
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>{s.item}</option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Data"><input type="date" name="data" defaultValue={servico?.data ?? hoje} required /></Campo>
          <Campo rotulo="Km (se souber)">
            <input type="number" name="km" min="0" step="1" inputMode="numeric" defaultValue={valor(servico?.km)} />
          </Campo>
          <Campo rotulo="Quanto custou (R$)">
            <input type="number" name="valor" min="0" step="0.01" inputMode="decimal" defaultValue={valor(servico?.valor)} />
          </Campo>
          <Campo rotulo="Observação" largo>
            <input type="text" name="obs" maxLength={200} defaultValue={servico?.obs ?? ''} />
          </Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {aberto === 'nota' ? (
        <form className="form" onSubmit={salvarNota} key={chave}>
          <h3>{corrigindo ? 'Corrigir anotação' : 'Anotação para a próxima revisão'}</h3>
          <Campo rotulo="O que comentar com o mecânico" largo>
            <input type="text" name="texto" maxLength={300} defaultValue={nota?.texto ?? ''} required autoFocus />
          </Campo>
          <Acoes onFechar={onFechar} />
        </form>
      ) : null}

      {erro ? <p className="nao-salvo">Não foi possível salvar no aparelho.</p> : null}
    </section>
  );
};
