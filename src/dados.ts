import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { carregarGaragem, salvarGaragem } from './armazenamento';
import { criarFila } from './fila';
import type { Garagem } from './types';

const CHAVE_GARAGEM: readonly ['garagem'] = ['garagem'];

export const useGaragem = (): Garagem => useSuspenseQuery({ queryKey: CHAVE_GARAGEM, queryFn: carregarGaragem }).data;

type Alteracao = (atual: Garagem) => Garagem;

/** Um salvamento por vez: cada alteração parte do resultado da anterior (toques rápidos não se perdem). */
const naFila = criarFila();

export interface Salvar {
  salvar: (alteracao: Alteracao) => Promise<boolean>;
  salvando: boolean;
  erro: boolean;
}

export const useSalvar = (): Salvar => {
  const cliente = useQueryClient();
  const mutacao = useMutation({
    mutationFn: async (alteracao: Alteracao) => {
      const atual = cliente.getQueryData<Garagem>(CHAVE_GARAGEM) ?? (await carregarGaragem());
      return salvarGaragem(alteracao(atual));
    },
    onSuccess: (nova) => cliente.setQueryData(CHAVE_GARAGEM, nova),
  });

  const salvar = async (alteracao: Alteracao): Promise<boolean> => {
    try {
      await naFila(() => mutacao.mutateAsync(alteracao));
      return true;
    } catch {
      return false;
    }
  };

  return { salvar, salvando: mutacao.isPending, erro: mutacao.isError };
};
