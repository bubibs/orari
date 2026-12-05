# Deploy su Cloudflare Pages

## Opzione 1: Wrangler CLI (consigliato - più veloce)

```bash
# 1. Installa Wrangler
npm install -g wrangler

# 2. Login a Cloudflare
wrangler login

# 3. Deploy
npm run deploy
# oppure
wrangler pages deploy . --project-name=orari-ts
```

Ti chiederà di confermare il nome del progetto la prima volta. L'URL sarà:
`https://orari-ts.pages.dev`

---

## Opzione 2: Dashboard Cloudflare (via GitHub)

1. Vai su **Cloudflare Dashboard** → **Pages** → **Create a project**
2. **Connect to Git** → Seleziona il tuo repo GitHub
3. Configura:
   - **Project name**: `orari-ts`
   - **Production branch**: `main`
   - **Build command**: (lascia vuoto) oppure `echo "static site"`
   - **Build output directory**: `.`
   - **Root directory**: `/`
4. **Save and Deploy**

L'URL sarà: `https://orari-ts.pages.dev` (o con suffisso se il nome è preso)

---

## Opzione 3: GitHub Actions (deploy automatico ad ogni push)

Crea `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  deploy:
    runs-on: ubuntu-latest
    name: Deploy
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: orari-ts
          directory: .
          branch: main
```

Poi aggiungi i secret su GitHub:
- `CLOUDFLARE_API_TOKEN` (da Cloudflare → My Profile → API Tokens → Create Token → Edit Cloudflare Workers)
- `CLOUDFLARE_ACCOUNT_ID` (da Cloudflare Dashboard → Overview → Account ID)

---

## Verifica post-deploy

Dopo il deploy, apri l'URL Cloudflare Pages (es. `https://orari-ts.pages.dev`) e:
1. Apri DevTools (F12) → Console
2. Testa l'endpoint:
```javascript
fetch('https://script.google.com/macros/s/AKfycbxSaXufUiBRqRBUHW68erKaomLvzN8Hoxaelby4Dnq4_X3wKPsuS92Ueavor9uOYU6Xiw/exec?action=ping')
  .then(r => r.text())
  .then(console.log)
```
Dovresti vedere: `pong`

3. Prova a fare login e salvare un report