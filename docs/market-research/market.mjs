// Market scan: App Store (per country) + Google Play (per language, installs are global)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const DEPS = '/private/tmp/claude-501/s/926432896597/scratchpad/deps/';
const require = createRequire(DEPS + 'package.json');
const store = require('app-store-scraper');
const gplay = (await import(DEPS + 'node_modules/google-play-scraper/index.js')).default;

const IDEAS = {
  split: { es: 'dividir cuenta ticket', en: 'split bill receipt scanner', de: 'rechnung teilen', fr: 'partager addition' },
  warranty: { es: 'garantía tickets compra', en: 'warranty tracker receipts', de: 'garantie belege', fr: 'garantie ticket de caisse' },
  allergen: { es: 'escáner alérgenos', en: 'allergy scanner menu', de: 'allergie scanner', fr: 'scanner allergènes' },
  blocker: { es: 'bloquear apps tiempo pantalla', en: 'app blocker screen time', de: 'app blocker bildschirmzeit', fr: 'bloquer applications temps écran' },
  padel: { es: 'marcador pádel', en: 'padel score tracker', de: 'padel', fr: 'padel score' },
  car: { es: 'mantenimiento coche ITV', en: 'car maintenance log', de: 'auto wartung tagebuch', fr: 'entretien voiture carnet' },
  grocery: { es: 'comparador precios supermercado', en: 'grocery price tracker receipts', de: 'preisvergleich supermarkt', fr: 'comparateur prix supermarché' },
};
const APPLE = [['es', 'es'], ['us', 'en'], ['gb', 'en'], ['de', 'de'], ['fr', 'fr'], ['mx', 'es']];
const PLAY = [['es', 'es'], ['us', 'en'], ['de', 'de'], ['fr', 'fr']];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const only = process.argv[2];
const out = {};

for (const [idea, kw] of Object.entries(IDEAS)) {
  if (only && idea !== only) continue;
  out[idea] = { apple: {}, play: {} };
  for (const [country, lang] of APPLE) {
    try {
      const res = await store.search({ term: kw[lang], country, num: 8, lang });
      out[idea].apple[country] = res.map((a) => ({ id: a.id, appId: a.appId, title: a.title, dev: a.developer, score: a.score && +a.score.toFixed(2), reviews: a.reviews, price: a.price, genre: a.primaryGenre, released: a.released?.slice(0, 10), updated: a.updated?.slice(0, 10) }));
    } catch (e) { out[idea].apple[country] = { error: e.message }; }
    await sleep(400);
  }
  for (const [country, lang] of PLAY) {
    try {
      const res = await gplay.search({ term: kw[lang], country, lang, num: 8, fullDetail: true, throttle: 5 });
      out[idea].play[country] = res.map((a) => ({ appId: a.appId, title: a.title, dev: a.developer, score: a.score && +a.score.toFixed(2), ratings: a.ratings, installs: a.minInstalls, free: a.free, iap: a.offersIAP, iapRange: a.IAPRange, genre: a.genre, released: a.released, updated: a.updated && new Date(a.updated).toISOString().slice(0, 10) }));
    } catch (e) { out[idea].play[country] = { error: e.message }; }
    await sleep(400);
  }
  console.error('done', idea);
}
const file = `/private/tmp/claude-501/s/926432896597/scratchpad/data/market${only ? '-' + only : ''}.json`;
writeFileSync(file, JSON.stringify(out, null, 1));
console.error('wrote', file);
