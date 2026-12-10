# Garagem

<p align="center"><img src="docs/divulgacao/banner-1280x640.png" alt="Banner do Garagem: o que vence, quanto custa e o que levar na próxima revisão do seu carro"></p>

Um app simples para fazer o controle básico de um carro: o que está vencendo, quanto ele custa e o que levar na próxima revisão.

Funciona no celular como um app instalado, inclusive sem internet. **Os dados ficam só no aparelho.**

<p align="center"><img src="docs/tela.png" width="320" alt="Tela principal do app com pendências, atalhos e barras de desgaste"></p>

> As imagens usam dados de exemplo.

## O que ele faz

- **Pendências no topo:** itens de manutenção vencidos ou perto de vencer, contas a pagar, anotações para a revisão e um lembrete quando o último backup está velho.
- **Registro rápido:** quatro atalhos para anotar a quilometragem, um abastecimento, um serviço feito (com quanto custou) ou uma observação para o mecânico.
- **Desgaste:** uma barra por item mostrando quanto do intervalo de troca já foi usado, do mais gasto para o menos gasto.
- **Custos:** quanto o carro custou nos últimos 12 meses (manutenção + combustível) e o custo por km rodado no mesmo período.
- **Combustível:** consumo em km/l e preço por litro a partir dos tanques cheios registrados.
- **Contas:** IPVA, licenciamento, seguro ou o que mais precisar, com vencimento e status. Marque **Repete todo ano** e, ao pagar, a conta do ano seguinte já é criada.
- **Registros:** lista de tudo o que foi anotado (km, tanques, serviços e notas), com **Corrigir** e **Apagar**. Notas resolvidas podem ser reabertas.
- **Backup:** exporta e importa todos os dados num arquivo JSON.

## Privacidade

Não existe servidor nem conta. Tudo é gravado no armazenamento do navegador (IndexedDB) do próprio aparelho, e este repositório só tem o código.

Os arquivos de backup (`garagem-backup-*.json`) estão no `.gitignore` para não serem enviados ao repositório nem por engano.

## Como usar

### Instalar no celular

1. Abra **https://luciocw.github.io/garagem/**.
2. Adicione à tela de início:
   - **iPhone (Safari):** Compartilhar → Adicionar à Tela de Início.
   - **Android (Chrome):** menu ⋮ → Instalar app.
3. Abra pelo ícone. A partir daí funciona mesmo sem internet.

> No iPhone, instale pela tela de início. Sites abertos só no Safari podem ter os dados apagados pelo sistema depois de alguns dias sem uso. Apps instalados não.

### Primeiros registros

1. Toque em **Km** e anote a quilometragem do painel.
2. Em **Desgaste**, toque nos itens "sem histórico" e registre a última troca de cada um (data e km, se souber).
3. Em **Contas**, adicione IPVA, seguro e o que mais quiser acompanhar.

Com duas leituras de km separadas por pelo menos 30 dias, o app calcula sua média por mês e passa a prever a data das trocas por km.

Se uma quilometragem parecer errada (menor que uma anterior, maior que uma posterior ou alta demais para os dias que passaram), o app pergunta antes de salvar. Se algo passar mesmo assim, corrija em **Registros**.

### Backup

Em **Seus dados**, use **Exportar backup** e guarde o arquivo no Drive, no iCloud ou num e-mail para você mesmo. Para trocar de celular ou recuperar os dados, use **Importar backup**. Importar substitui tudo o que está no aparelho.

O app avisa quando o último backup tem mais de 30 dias.

Se algum registro salvo no aparelho estiver num formato inesperado, o app abre com os registros que estão bons e guarda uma cópia intacta do que estava salvo. Ele nunca troca seus dados por uma garagem vazia. Se nada puder ser lido, aparece uma tela com o botão **Baixar dados salvos**. As cópias guardadas aparecem em **Seus dados**, para baixar ou apagar.

Se você cancelar a janela de compartilhar ao exportar, nada é baixado e o lembrete de backup continua.

Registrar um serviço com data antiga (para completar o histórico) não muda a "última troca" do item: ela só é atualizada quando o registro é o mais recente.

## Como os prazos são calculados

- Cada item vence pelo que vier primeiro: a quilometragem ou o tempo desde a última troca.
- Vira pendência quando vence ou faltam até **1.500 km** ou **45 dias**. Contas também só aparecem nas pendências a partir de 45 dias do vencimento (ou se não tiverem data).
- A data prevista dos itens por km usa a média de km por mês, calculada a partir das quilometragens registradas.
- Os intervalos vêm do plano de manutenção Toyota para o RAV4 2.0 CVT (revisão a cada 10 mil km ou 12 meses). Pneus (45 mil km ou 5 anos) e bateria (3 anos) são referências gerais.

| Item | Intervalo |
|---|---|
| Óleo e filtro de óleo | 10 mil km ou 12 meses |
| Filtro de ar do motor | 20 mil km ou 24 meses |
| Filtro de cabine, rodízio, pastilhas | inspeção a cada 10 mil km ou 12 meses |
| Fluido de freio | 40 mil km ou 48 meses |
| Fluido do câmbio CVT | 80 mil km ou 48 meses (uso severo) |
| Velas de ignição | 100 mil km |
| Líquido de arrefecimento | primeira troca aos 160 mil km |
| Pneus | 45 mil km ou 5 anos |
| Bateria | 3 anos |

Para usar com outro carro, ajuste a lista em [`src/catalogo.ts`](src/catalogo.ts).

## Por dentro

| | |
|---|---|
| Interface | React 19 + TypeScript (strict) |
| Build | Vite |
| Dados | IndexedDB via `idb-keyval`, lidos e gravados com React Query |
| Offline / instalação | `vite-plugin-pwa` (service worker + manifest) |
| Testes | Vitest |
| Publicação | GitHub Pages, via GitHub Actions |

```
src/
  App.tsx            tela principal
  componentes/       blocos da tela (pendências, registrar, desgaste, custos…)
  calculos.ts        prazos, pendências, custos e consumo (funções puras)
  catalogo.ts        itens de manutenção e intervalos
  registros.ts       registrar, corrigir e apagar registros; contas; conferência do km
  fila.ts            salvamentos um de cada vez
  validacao.ts       leitura segura do backup e dos dados salvos
  armazenamento.ts   leitura e gravação no IndexedDB
  backup.ts          exportar e importar o arquivo JSON
  dados.ts           hooks do React Query
```

## Divulgação

Banners prontos para postar, em [`docs/divulgacao/`](docs/divulgacao/):

| Arquivo | Tamanho | Onde usar |
|---|---|---|
| [`banner-1280x640.png`](docs/divulgacao/banner-1280x640.png) | 1280×640 | Prévia do repositório no GitHub, X, LinkedIn, WhatsApp |
| [`banner-1080x1080.png`](docs/divulgacao/banner-1080x1080.png) | 1080×1080 | Instagram e feeds quadrados |

Para mudar o texto, edite os arquivos `banner-*.html` e gere as imagens de novo com `node scripts/banner.cjs` (precisa do Playwright).

## Desenvolvimento

```bash
npm install
npm run dev     # servidor local em http://localhost:5173/garagem/
npm test        # testes dos cálculos, registros, contas e leitura do backup
npm run build   # gera a pasta dist/
```

Cada pull request roda os testes, o build e o `npm audit` ([`.github/workflows/testes.yml`](.github/workflows/testes.yml)). Cada push na `main` roda os testes, gera o build e publica no GitHub Pages ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)).

O `package.json` tem `overrides` que forçam versões corrigidas de `glob` e `minimatch` usadas pelo `vite-plugin-pwa` no build. Dá para tirar quando o plugin atualizar essas dependências. Na primeira vez, ative em **Settings → Pages → Source: GitHub Actions**.
