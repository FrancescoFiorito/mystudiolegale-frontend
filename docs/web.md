# Versione web (fase 1)

La stessa app Expo gira nel browser (react-native-web), pensata per l'uso da computer. Su iPhone non cambia nulla: le differenze sono tutte dietro `Platform.OS === "web"` o in file `.web.tsx`.

## Cosa cambia sul web

| Area | Nativo | Web |
|---|---|---|
| Date (`DataInput`) | selettore nativo | `<input type="date">` (`DataInput.web.tsx`), stesso valore ISO `aaaa-mm-gg` |
| Mese/anno (`MeseAnnoInput`) | due ruote | `<input type="month">` (`MeseAnnoInput.web.tsx`), valore `AAAA-MM` |
| Orario (`OrarioInput`) | campo testo `HH:MM` | `<input type="time">` |
| Avvisi e conferme | `Alert.alert` | `src/utils/avviso.ts`: finestra di dialogo (overlay DOM) con gli stessi titolo/messaggio/bottoni, `onPress` compresi (conferme sì/no e scelte a 3 bottoni) |
| Caricamento file | `{ uri, name, type }` nel `FormData` | il `File` vero del browser (`src/utils/fileForm.ts`); il selettore documenti apre la scelta file del computer |
| Esportazione PDF/Word, download documenti | foglio di condivisione | download diretto del browser (`scaricaSuWeb` in `apriDocumentoRemoto.ts`) |
| Pulsanti annidati | — | i contenitori con pulsanti dentro non usano `accessibilityRole="button"` sul web (`src/utils/ruolo.ts`); Impostazioni ha il pulsante «info» fuori dalla riga |
| Larghezza | schermo intero | contenuto centrato, massimo 1000 px (`CornicePerWeb` in `app/_layout.tsx`) |

Nota: il formato mostrato dai campi data/ora/mese dipende dalla lingua del browser (un browser in italiano mostra `gg/mm/aaaa`); il valore scambiato con l'app e il backend è sempre ISO.

## Costruire

```bash
EXPO_PUBLIC_BACKEND_URL=https://<url-del-backend> npm run web:build   # = npx expo export --platform web --clear
```

Produce `dist/` (cartella statica, ignorata da git): `index.html`, `_expo/static/js/web/*.js`, `assets/`, `favicon.ico`, `_redirects`.

**URL del backend:** lo imposta la variabile `EXPO_PUBLIC_BACKEND_URL`, letta in `src/api.ts` e incorporata nel bundle **al momento della build** (non è modificabile dopo). Per questo lo script usa `--clear`: senza, la cache di Metro può restituire un bundle con il vecchio valore (verificato). Il file `.env` versionato la imposta su Render (`https://mystudiolegale-backend.onrender.com`); una variabile d'ambiente della shell o un `.env.local` (non versionato) hanno la precedenza — per prove in locale: `EXPO_PUBLIC_BACKEND_URL=http://localhost:8000`.

In locale con ricarica automatica: `npm run web` (porta 8081).

## Pubblicare

`app.json` ha `web.output = "single"`: è una single-page app, un solo `index.html` e le rotte (`/dashboard`, `/calcolatori`, `/pratica/<id>`…) risolte nel browser. Ogni hosting statico deve quindi **riscrivere qualunque percorso che non è un file verso `/index.html`** (status 200, non un redirect), altrimenti aggiornare la pagina su un percorso interno dà 404 (verificato: senza regola `GET /calcolatori` → 404, con la regola → 200 e la sessione resta).

- **Cloudflare Pages / Netlify:** il file `public/_redirects` (`/*  /index.html  200`) viene copiato in `dist/` dall'export ed è sufficiente. Comando di build `npm ci && npm run web:build`, cartella di output `dist`, variabile `EXPO_PUBLIC_BACKEND_URL` nelle impostazioni del progetto.
- **Render (Static Site):** Build `npm ci && npm run web:build`, Publish directory `dist`, in *Redirects/Rewrites* aggiungere Source `/*` → Destination `/index.html`, azione **Rewrite**. `_redirects` non è usato da Render.
- **Nginx:** `location / { try_files $uri /index.html; }`.

Le risorse con hash in `_expo/static/` possono avere cache lunga; `index.html` no.

## CORS (backend)

Il backend (`server.py`, `CORSMiddleware`) accetta solo le origini elencate in **`ALLOWED_ORIGINS`** (lista separata da virgole, confronto esatto, nessun carattere jolly); se la variabile è vuota usa solo `FRONTEND_URL`. Il nativo non invia `Origin`, quindi non è toccato. Per usare la versione web va quindi **aggiunta l'origine esatta** del sito a `ALLOWED_ORIGINS` su Render (es. `https://app.<dominio>` oppure `https://<nome>.onrender.com` / `https://<nome>.pages.dev`, senza barra finale), poi riavviare il servizio. I sottodomini di anteprima di Cloudflare Pages (`<hash>.<nome>.pages.dev`) vanno elencati uno a uno, o si prova solo il dominio di produzione. Metodi e header (`Authorization`, `Content-Type`) sono già `*`; `Content-Disposition` e `X-Filigrana` sono esposti sugli endpoint di esportazione. Nessuna modifica al codice del backend è necessaria.

## Prove

Eseguite con Playwright/Chromium su `expo start --web` e sulla build statica servita con rewrite, contro un backend locale con `mongomock-motor` (nessun dato in produzione). Screenshot in `docs/prove-browser/web-fase1/`.

## Fase 2 (da fare)

- Layout davvero "desktop": ora è la colonna del telefono centrata (max 1000 px); mancano navigazione laterale, tabelle a più colonne, tab bar più adatta al mouse.
- Tab bar a pager (`react-native-pager-view`): su web tutte le schermate restano nel DOM; verificare scorrimento da mouse/tastiera.
- Accessibilità da tastiera dei contenitori cliccabili che contengono pulsanti (calendario, atti/documenti in pratica, dashboard): oggi sono `div` cliccabili ma non focalizzabili come pulsanti.
- Avvisi: dialogo DOM semplice (niente focus trap completo, tema solo chiaro/scuro di sistema, non quello scelto nell'app).
- Notifiche push, calendario del dispositivo, sincronizzazione: non disponibili sul web (le voci in Impostazioni andrebbero nascoste o spiegate).
- «Visualizza» di un documento apre un link temporaneo in una nuova scheda: da provare con i blocchi popup.
- Prova con un backend reale (non mongomock), dominio definitivo, PWA/icone, titolo e meta della pagina.
- Rimuovere le due richieste 401 a ogni avvio da disconnessi (`app/index.tsx` e guardia in `_layout.tsx`), già nota.
