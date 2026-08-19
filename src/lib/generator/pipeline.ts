import puppeteer from 'puppeteer';
import type { PlatformConfig } from '@/types';

const PLATFORM_CONFIGS: Record<string, PlatformConfig> = {
  avito: { name: 'Avito', photoWidth: 1280, photoHeight: 960, photoCount: 6 },
  wb: { name: 'Wildberries', photoWidth: 900, photoHeight: 1200, photoCount: 10 },
  ozon: { name: 'Ozon', photoWidth: 900, photoHeight: 900, photoCount: 8 },
};

async function getBrowser() {
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH || undefined;
  return puppeteer.launch({
    headless: true,
    executablePath,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--font-render-hinting=none',
    ],
  });
}

export interface CardPhotoResult {
  index: number;
  buffer: Buffer;
}

export async function generateCardPhotos(params: {
  productName: string;
  title: string;
  bullets: string[];
  cta: string;
  price: number | null;
  productImageBase64: string;
  backgroundBase64?: string;
  platform?: string;
  features?: string;
}): Promise<CardPhotoResult[]> {
  const platform = params.platform || 'avito';
  const config = PLATFORM_CONFIGS[platform] || PLATFORM_CONFIGS.avito;
  const browser = await getBrowser();

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: config.photoWidth, height: config.photoHeight });

    const results: CardPhotoResult[] = [];
    const photoCount = Math.min(config.photoCount, 6); // MVP: max 6

    for (let i = 1; i <= photoCount; i++) {
      const html = buildPhotoHtml(i, params, config);
      await page.setContent(html, { waitUntil: 'load' });
      // Small delay for rendering
      await new Promise((r) => setTimeout(r, 500));

      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 95,
        encoding: 'binary',
      });

      results.push({ index: i, buffer: screenshot as Buffer });
    }

    return results;
  } finally {
    await browser.close();
  }
}

function buildPhotoHtml(
  photoIndex: number,
  params: {
    productName: string;
    title: string;
    bullets: string[];
    cta: string;
    price: number | null;
    productImageBase64: string;
    backgroundBase64?: string;
    features?: string;
  },
  config: PlatformConfig
): string {
  const { productName, title, bullets, cta, price, productImageBase64, backgroundBase64 } = params;
  const priceStr = price ? `${price.toLocaleString('ru-RU')} ₽` : '';
  const bgUrl = backgroundBase64 ? `data:image/png;base64,${backgroundBase64}` : '';
  const productUrl = `data:image/png;base64,${productImageBase64}`;

  const specs = parseFeaturesToSpecs(params.features || '');

  switch (photoIndex) {
    case 1:
      return buildMainPhoto(title, productUrl, bgUrl, priceStr, config);
    case 2:
      return buildInfographics(title, bullets, config);
    case 3:
      return buildCloseUp(productUrl, productName, config);
    case 4:
      return buildInUse(productUrl, bgUrl, productName, config);
    case 5:
      return buildSpecs(specs, config);
    case 6:
      return buildCta(cta, priceStr, config);
    default:
      return buildMainPhoto(title, productUrl, bgUrl, priceStr, config);
  }
}

function buildMainPhoto(
  title: string,
  productUrl: string,
  bgUrl: string,
  price: string,
  config: PlatformConfig
): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${config.photoWidth}px; height: ${config.photoHeight}px; font-family: "Roboto", "Arial", sans-serif; overflow: hidden; position: relative; background: #f5f5f5; }
  .background { position: absolute; inset: 0; background-size: cover; background-position: center; }
  .product-image { position: absolute; bottom: 60px; left: 50%; transform: translateX(-50%); max-width: 800px; max-height: 600px; object-fit: contain; }
  .title-bar { position: absolute; top: 0; left: 0; right: 0; padding: 30px 40px; background: linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0) 100%); }
  .title { font-size: 48px; font-weight: bold; color: #fff; text-shadow: 0 2px 8px rgba(0,0,0,0.5); line-height: 1.2; }
  .price-tag { position: absolute; bottom: 30px; right: 40px; background: #FF6600; color: #fff; padding: 16px 32px; border-radius: 12px; font-size: 36px; font-weight: bold; box-shadow: 0 4px 16px rgba(255,102,0,0.4); }
</style></head><body>
  <div class="background" style="background-image: url('${bgUrl}')"></div>
  <img class="product-image" src="${productUrl}" alt="">
  <div class="title-bar"><div class="title">${escapeHtml(title)}</div></div>
  ${price ? `<div class="price-tag">${escapeHtml(price)}</div>` : ''}
</body></html>`;
}

function buildInfographics(title: string, bullets: string[], config: PlatformConfig): string {
  const bulletHtml = bullets
    .map(
      (b) => `<div class="bullet">
      <div class="bullet-icon"><svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="#fff"/></svg></div>
      <div class="bullet-text">${escapeHtml(b)}</div>
    </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${config.photoWidth}px; height: ${config.photoHeight}px; font-family: "Roboto", "Arial", sans-serif; overflow: hidden; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); display: flex; flex-direction: column; justify-content: center; padding: 60px 80px; }
  .section-title { font-size: 42px; font-weight: bold; color: #fff; margin-bottom: 50px; text-align: center; }
  .bullets { display: flex; flex-direction: column; gap: 30px; }
  .bullet { display: flex; align-items: center; gap: 24px; background: rgba(255,255,255,0.15); backdrop-filter: blur(10px); border-radius: 16px; padding: 24px 32px; border: 1px solid rgba(255,255,255,0.2); }
  .bullet-icon { width: 56px; height: 56px; background: rgba(255,255,255,0.25); border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .bullet-icon svg { width: 28px; height: 28px; }
  .bullet-text { font-size: 32px; color: #fff; font-weight: 500; line-height: 1.3; }
</style></head><body>
  <div class="section-title">${escapeHtml(title)}</div>
  <div class="bullets">${bulletHtml}</div>
</body></html>`;
}

function buildCloseUp(productUrl: string, productName: string, config: PlatformConfig): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${config.photoWidth}px; height: ${config.photoHeight}px; font-family: "Roboto", "Arial", sans-serif; overflow: hidden; position: relative; background: #fff; display: flex; align-items: center; justify-content: center; }
  .product-image { max-width: 1000px; max-height: 800px; object-fit: contain; }
</style></head><body>
  <img class="product-image" src="${productUrl}" alt="${escapeHtml(productName)}">
</body></html>`;
}

function buildInUse(
  productUrl: string,
  bgUrl: string,
  productName: string,
  config: PlatformConfig
): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${config.photoWidth}px; height: ${config.photoHeight}px; font-family: "Roboto", "Arial", sans-serif; overflow: hidden; position: relative; background: #f0f0f0; }
  .background { position: absolute; inset: 0; background-size: cover; background-position: center; }
  .product-image { position: absolute; bottom: 40px; left: 50%; transform: translateX(-50%); max-width: 700px; max-height: 500px; object-fit: contain; filter: drop-shadow(0 8px 32px rgba(0,0,0,0.3)); }
</style></head><body>
  <div class="background" style="background-image: url('${bgUrl}')"></div>
  <img class="product-image" src="${productUrl}" alt="${escapeHtml(productName)}">
</body></html>`;
}

function buildSpecs(
  specs: { label: string; value: string }[],
  config: PlatformConfig
): string {
  const specHtml = specs
    .map(
      (s, i) =>
        `<div class="spec-row" style="${i % 2 === 1 ? 'background:#f0f4ff' : ''}">
      <div class="spec-label">${escapeHtml(s.label)}</div>
      <div class="spec-value">${escapeHtml(s.value)}</div>
    </div>`
    )
    .join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${config.photoWidth}px; height: ${config.photoHeight}px; font-family: "Roboto", "Arial", sans-serif; overflow: hidden; background: #fafafa; padding: 60px 80px; display: flex; flex-direction: column; }
  .specs-title { font-size: 42px; font-weight: bold; color: #333; margin-bottom: 40px; text-align: center; }
  .specs-table { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .spec-row { display: flex; align-items: center; padding: 20px 30px; background: #fff; border-radius: 8px; }
  .spec-label { flex: 1; font-size: 28px; color: #666; font-weight: 500; }
  .spec-value { flex: 1; font-size: 28px; color: #333; font-weight: bold; text-align: right; }
</style></head><body>
  <div class="specs-title">Характеристики</div>
  <div class="specs-table">${specHtml}</div>
</body></html>`;
}

function buildCta(cta: string, price: string, config: PlatformConfig): string {
  return `<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { width: ${config.photoWidth}px; height: ${config.photoHeight}px; font-family: "Roboto", "Arial", sans-serif; overflow: hidden; background: linear-gradient(135deg, #FF6600 0%, #FF8533 100%); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 40px; }
  .cta-text { font-size: 56px; font-weight: bold; color: #fff; text-align: center; max-width: 900px; line-height: 1.3; text-shadow: 0 2px 8px rgba(0,0,0,0.2); }
  .price-display { font-size: 80px; font-weight: bold; color: #fff; text-shadow: 0 4px 16px rgba(0,0,0,0.2); }
  .price-label { font-size: 32px; color: rgba(255,255,255,0.8); margin-top: -20px; }
</style></head><body>
  <div class="cta-text">${escapeHtml(cta)}</div>
  ${price ? `<div class="price-display">${escapeHtml(price)}</div><div class="price-label">рублей</div>` : ''}
</body></html>`;
}

function parseFeaturesToSpecs(features: string): { label: string; value: string }[] {
  if (!features) return [];
  return features
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(':').map((s) => s.trim());
      if (parts.length >= 2) {
        return { label: parts[0], value: parts.slice(1).join(':') };
      }
      return { label: parts[0], value: '' };
    });
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
