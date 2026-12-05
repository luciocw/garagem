import { Component, type ReactNode } from 'react';
import { lerDadosBrutos } from '../armazenamento';
import { baixarJson, nomeArquivoBackup } from '../backup';

interface Props {
  children: ReactNode;
}

interface Estado {
  erro: boolean;
}

const baixarDadosBrutos = async (): Promise<void> => {
  baixarJson(await lerDadosBrutos(), nomeArquivoBackup().replace('.json', '-recuperacao.json'));
};

/** Se os dados do aparelho não puderem ser lidos, mostra o problema em vez de abrir vazio (e nada é sobrescrito). */
export class ErroDados extends Component<Props, Estado> {
  override state: Estado = { erro: false };

  static getDerivedStateFromError(): Estado {
    return { erro: true };
  }

  override render() {
    if (!this.state.erro) return this.props.children;
    return (
      <main className="app">
        <section className="cartao">
          <h2>Não foi possível abrir seus dados</h2>
          <p>Os dados salvos neste aparelho estão num formato que o app não reconheceu. <b>Nada foi apagado.</b></p>
          <p className="suave">
            Baixe uma cópia do que está salvo e guarde o arquivo: é com ela que os dados podem ser recuperados.
          </p>
          <div className="acoes">
            <button className="botao" type="button" onClick={() => void baixarDadosBrutos()}>Baixar dados salvos</button>
            <button className="botao secundario" type="button" onClick={() => window.location.reload()}>Tentar de novo</button>
          </div>
        </section>
      </main>
    );
  }
}
