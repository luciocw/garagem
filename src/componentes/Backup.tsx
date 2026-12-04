import { useRef, useState, type ChangeEvent } from 'react';
import { baixarBackup, compartilharBackup, lerArquivoBackup } from '../backup';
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

  const registrarBackup = () => onSalvar((g) => ({ ...g, ultimoBackup: new Date().toISOString() }));

  const exportar = async () => {
    const marcado: Garagem = { ...garagem, ultimoBackup: new Date().toISOString() };
    const compartilhou = await compartilharBackup(marcado);
    if (!compartilhou) baixarBackup(marcado);
    await registrarBackup();
    setAviso({ tipo: 'ok', texto: 'Backup gerado. Guarde o arquivo num lugar seguro (Drive, iCloud, e-mail para você).' });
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
        <span className="suave">{garagem.ultimoBackup ? `Último backup: ${fmtData(garagem.ultimoBackup.slice(0, 10))}` : 'Nenhum backup ainda'}</span>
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
    </section>
  );
};
