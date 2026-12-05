import { useRef, useState, type ChangeEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apagarCopia, lerCopia, listarCopias, type CopiaSeguranca } from '../armazenamento';
import { baixarBackup, baixarJson, compartilharBackup, lerArquivoBackup } from '../backup';
import { dataLocalDe } from '../datas';
import { fmtData } from '../formato';
import type { Garagem } from '../types';

interface Props {
  garagem: Garagem;
  onSalvar: (alteracao: (g: Garagem) => Garagem) => Promise<boolean>;
}

type Aviso = { tipo: 'ok' | 'erro'; texto: string } | null;

export const Backup = ({ garagem, onSalvar }: Props) => {
  const entrada = useRef<HTMLInputElement>(null);
  const [aviso, setAviso] = useState<Aviso>(null);
  const cliente = useQueryClient();
  const copias = useQuery({ queryKey: ['copias'], queryFn: listarCopias }).data ?? [];

  const baixarCopia = async (c: CopiaSeguranca) => {
    baixarJson(await lerCopia(c.chave), `garagem-copia-${dataLocalDe(c.feitaEm)}.json`);
  };

  const descartarCopia = async (c: CopiaSeguranca) => {
    if (!window.confirm('Apagar esta cópia de segurança? Baixe antes se quiser guardar.')) return;
    await apagarCopia(c.chave);
    await cliente.invalidateQueries({ queryKey: ['copias'] });
  };

  const exportar = async () => {
    const agora = new Date().toISOString();
    const marcado: Garagem = { ...garagem, ultimoBackup: agora };
    const resultado = await compartilharBackup(marcado);
    if (resultado === 'cancelado') {
      setAviso({ tipo: 'erro', texto: 'Backup cancelado. Nada foi salvo.' });
      return;
    }
    if (resultado === 'indisponivel') baixarBackup(marcado);
    const ok = await onSalvar((g) => ({ ...g, ultimoBackup: agora }));
    setAviso(
      ok
        ? { tipo: 'ok', texto: 'Backup gerado. Guarde o arquivo num lugar seguro (Drive, iCloud, e-mail para você).' }
        : { tipo: 'erro', texto: 'O arquivo foi gerado, mas não deu para registrar a data do backup.' },
    );
  };

  const importar = async (ev: ChangeEvent<HTMLInputElement>) => {
    const arquivo = ev.currentTarget.files?.[0];
    ev.currentTarget.value = '';
    if (!arquivo) return;
    const resultado = await lerArquivoBackup(arquivo);
    if (!resultado.ok) {
      setAviso({ tipo: 'erro', texto: resultado.erro });
      return;
    }
    const confirmar = window.confirm('Importar este backup vai substituir todos os dados deste aparelho. Continuar?');
    if (!confirmar) return;
    const ok = await onSalvar(() => resultado.garagem);
    setAviso(ok ? { tipo: 'ok', texto: 'Backup importado.' } : { tipo: 'erro', texto: 'Não foi possível salvar no aparelho.' });
  };

  return (
    <section className="cartao" id="backup">
      <div className="cabeca">
        <h2>Seus dados</h2>
        <span className="suave">{garagem.ultimoBackup ? `Último backup: ${fmtData(dataLocalDe(garagem.ultimoBackup))}` : 'Nenhum backup ainda'}</span>
      </div>
      <p className="suave">
        Tudo fica guardado só neste aparelho. Faça um backup de vez em quando: se trocar de celular ou limpar o navegador, é com ele que você recupera.
      </p>
      <div className="acoes">
        <button className="botao" type="button" onClick={() => void exportar()}>Exportar backup</button>
        <button className="botao secundario" type="button" onClick={() => entrada.current?.click()}>Importar backup</button>
        <input ref={entrada} type="file" accept="application/json,.json" hidden onChange={(ev) => void importar(ev)} />
      </div>
      {aviso ? <p className={aviso.tipo === 'erro' ? 'nao-salvo' : 'suave'}>{aviso.texto}</p> : null}
      {copias.length > 0 ? (
        <div className="sem-historico">
          <p className="suave">
            Alguns registros estavam com problema e ficaram de fora. Uma cópia de como os dados estavam foi guardada:
          </p>
          <ul className="lista">
            {copias.map((c) => (
              <li key={c.chave}>
                <span>Cópia de {fmtData(dataLocalDe(c.feitaEm))}</span>
                <span className="lista-direita">
                  <button className="mini" type="button" onClick={() => void baixarCopia(c)}>Baixar</button>
                  <button className="mini" type="button" onClick={() => void descartarCopia(c)}>Apagar</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
};
