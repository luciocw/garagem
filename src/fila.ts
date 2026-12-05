/** Executa as tarefas uma de cada vez, na ordem em que chegaram, mesmo que alguma falhe. */
export const criarFila = () => {
  let ultima: Promise<unknown> = Promise.resolve();
  return <T>(tarefa: () => Promise<T>): Promise<T> => {
    const proxima = ultima.then(tarefa, tarefa);
    ultima = proxima.catch(() => undefined);
    return proxima;
  };
};
