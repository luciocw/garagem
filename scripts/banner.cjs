// Gera as imagens do banner a partir dos HTML em docs/divulgacao/.
// Uso: node scripts/banner.cjs   (precisa do Playwright com o Chromium instalado)
const path = require('node:path');
const { chromium } = require('playwright');

const pasta = path.join(__dirname, '..', 'docs', 'divulgacao');
const tamanhos = [[1280, 640], [1080, 1080]];

(async () => {
  const navegador = await chromium.launch();
  for (const [largura, altura] of tamanhos) {
    const pagina = await navegador.newPage({ viewport: { width: largura, height: altura } });
    await pagina.goto(`file://${path.join(pasta, `banner-${largura}x${altura}.html`)}`);
    await pagina.evaluate(() => document.fonts.ready);
    const saida = path.join(pasta, `banner-${largura}x${altura}.png`);
    await pagina.screenshot({ path: saida });
    console.log(`gerado: ${path.relative(process.cwd(), saida)}`);
    await pagina.close();
  }
  await navegador.close();
})();
