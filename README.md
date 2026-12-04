# Garagem

App (PWA) para acompanhar a manutenção do carro: pendências, desgaste de cada item, custos, combustível e contas (IPVA, seguro).

**Os dados ficam só no aparelho** (IndexedDB do navegador). Nada é enviado para servidor nenhum e este repositório não guarda nenhum dado pessoal — só o código.

## Usar no celular

1. Abra https://luciocw.github.io/garagem/ no Safari (iPhone) ou Chrome (Android).
2. Adicione à tela de início (Safari: Compartilhar → Adicionar à Tela de Início; Chrome: menu → Instalar app).
3. Para trazer dados de outro aparelho, use **Importar backup** no fim da tela.

Funciona offline depois da primeira abertura.

## Backup

Como tudo fica no aparelho, faça **Exportar backup** de vez em quando e guarde o arquivo (Drive, iCloud, e-mail). O app lembra quando o último backup tem mais de 30 dias. Arquivos `garagem-backup-*.json` estão no `.gitignore` para nunca irem parar no repositório.

## Desenvolvimento

```bash
npm install
npm run dev      # servidor local
npm test         # testes dos cálculos e da leitura de backup
npm run build    # gera dist/
```

React + TypeScript + Vite, React Query para ler/gravar os dados, `idb-keyval` para o IndexedDB e `vite-plugin-pwa` para o modo offline. O deploy no GitHub Pages roda a cada push na `main` (`.github/workflows/deploy.yml`).

Os intervalos de manutenção seguem o plano Toyota do RAV4 2.0 CVT (revisão a cada 10 mil km ou 12 meses) e ficam em `src/catalogo.ts`.
