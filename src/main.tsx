import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { pedirArmazenamentoPersistente } from './armazenamento';
import { ErroDados } from './componentes/ErroDados';
import './estilos.css';

const cliente = new QueryClient({
  defaultOptions: {
    queries: { staleTime: Infinity, gcTime: Infinity, refetchOnWindowFocus: false, retry: false, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
});

registerSW({ immediate: true });
void pedirArmazenamentoPersistente();

const raiz = document.getElementById('root');
if (raiz) {
  createRoot(raiz).render(
    <StrictMode>
      <QueryClientProvider client={cliente}>
        <ErroDados>
          <Suspense fallback={<p className="carregando">Carregando…</p>}>
            <App />
          </Suspense>
        </ErroDados>
      </QueryClientProvider>
    </StrictMode>,
  );
}
