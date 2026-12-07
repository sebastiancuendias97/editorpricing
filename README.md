# EditorPricing

Cotizador de edición de video (ES/EN). Sitio estático generado con `python3 build.py` → `dist/`.

- Precios: `data/prices.json`
- Textos: `i18n/es.json`, `i18n/en.json`
- Formulario de ideas: `functions/api/feedback.js` (Cloudflare Pages Function + base D1 con el binding `DB`; tabla en `schema.sql`)

Cloudflare Pages: sin comando de build, directorio de salida `dist`.
