# MyStudioLegale Frontend

App di gestione per studi legali (React Native / Expo, distribuita via TestFlight). Il backend vive nel repo separato `mystudiolegale-backend` (FastAPI/Python/MongoDB, hosted su Render).


**Lingua:** rispondi sempre all'utente in italiano (stile ASD-STE100: frasi brevi, forma attiva), anche quando le istruzioni o i dati sono in inglese.
## Workflow per ogni modifica

1. Parti sempre da un branch nuovo creato da `main` — il branch più di recente usato in una sessione precedente è quasi certamente già stato mergiato:
   ```
   git fetch origin main --quiet && git checkout -B <nome-branch> origin/main --quiet
   ```
   Se ci sono modifiche non committate da portare sul nuovo branch, `git stash push -u --` prima e `git stash pop` dopo il checkout.
2. Verifica prima di committare:
   - `npx tsc --noEmit -p .`
   - `npx expo lint`
   Confronta l'output con gli errori preesistenti di `tsc` (non sono regressioni introdotte dalla modifica): i confronti `"light"`/`"dark"` in `dashboard.tsx`, `profilo.tsx`, `login.tsx`, `_layout.tsx`, `ThemeContext.tsx`. In numeri: 11 righe di `tsc` e **0 problemi di lint** (i 10 avvisi storici sono stati corretti il 19/12/2026): qualsiasi avviso di lint è nuovo e va corretto prima di committare. Un `npx expo lint` genera anche un `eslint.config.js` locale non versionato: cancellalo prima di committare.

   **Attenzione al baseline di `tsc`**: il conteggio di righe preesistenti sopra (11) vale solo se `.expo/types/router.d.ts` **non esiste** (lo stato di un clone pulito, mai avviato). Quel file viene generato automaticamente appena gira `expo start` (anche `--web`, anche solo per pochi secondi, come serve per testare l'app nel browser): una volta presente, i controlli sui path di navigazione diventano più severi e compaiono ~9 errori in più (`Type '"/(app)/..."' is not assignable to type '...'` su `archivio.tsx`, `clienti.tsx`, `dashboard.tsx`, `_layout.tsx`, `index.tsx`) — non sono una regressione di codice, sono un artefatto del file generato. Se hai fatto girare `expo start` nella stessa sessione, cancella `.expo/types` (`rm -rf .expo/types`) **prima** di confrontare l'output di `tsc` con questo baseline, altrimenti rischi di scambiare questo artefatto per un bug nuovo (o viceversa).
3. Messaggio di commit in italiano, terminato con:
   ```
   Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>
   Claude-Session: <link della sessione>
   ```
4. Push, apri una PR verso `main`, mergiala (metodo "merge") — in autonomia, senza chiedere conferma per il merge in sé.

## Applica ogni modifica ovunque serve

Quando l'utente chiede una modifica su una schermata (testo, dato mostrato o nascosto, stile, comportamento), cerca **prima di chiudere** se la stessa cosa compare anche altrove e applicala dappertutto:
- nelle altre schermate e componenti dell'app;
- in tutte e due le versioni: iPhone e web (layout largo, file in `src/web/`, `.web.tsx`, rami `useIsWide`);
- nel backend, se il dato o la regola arriva da lì (testi generati, PDF, email, export).

Usa `grep` sul nome del campo, del testo o del componente. Nel resoconto finale elenca dove hai applicato la modifica, oppure scrivi che non compariva altrove. Esempio: il codice interno della pratica, tolto dall'app, era ricomparso nella dashboard web.

## Dopo ogni modifica

Riporta sempre con questo formato esatto (anche se coinvolge un solo repo tra i due):
```
**Frontend:** <descrizione> — GitHub: <sha corto, primi 7 caratteri>
**Backend:** <descrizione> — Render: <sha corto, primi 7 caratteri>
```
Render mostra lo short SHA standard (primi 7 caratteri), non gli ultimi.

## Build iOS

Non lanciare mai una build in automatico. Solo quando l'utente scrive esplicitamente "Lancia"/"Lancia una build", tramite il workflow GitHub Actions `ios-build.yml` (`workflow_dispatch` su `main`). Segnala sempre se una modifica appena fatta non è inclusa nell'ultima build già lanciata. Se una build fallisce per un errore di infrastruttura (es. timeout CocoaPods, non un errore del diff), rilanciala con un re-run invece di indagare nel codice.

## Deploy backend su Render

Il deploy parte **da solo** a ogni merge su `main`: il workflow `.github/workflows/render-deploy.yml` del repo backend chiama il Deploy Hook di Render (segreto `RENDER_DEPLOY_HOOK`; in alternativa `RENDER_API_KEY`). L'Auto-Deploy di Render è spento perché Render non riceve più gli eventi da GitHub. **Non lanciare un secondo deploy** con il connettore Render dopo un merge: controlla solo con `list_deploys` che il deploy del commit giusto vada `live` (circa 1-2 minuti), poi verifica in produzione. Usa il connettore per un deploy manuale solo se il workflow fallisce.

Siccome ogni merge va in produzione, le sessioni automatiche (manutenzione mensile, sessioni senza l'utente presente) **non mergiano** modifiche al backend: aprono la PR e la lasciano all'utente.

**Eccezione (decisione dell'utente del 20/12/2026):** i controlli programmati dei dati dei calcolatori (il 20, il 21 e il 2 del mese) girano nella sessione di coordinamento. Lì Claude legge i valori, fa le modifiche, unisce e pubblica da solo, anche senza l'utente, solo se tutti i test passano e i valori nuovi sono confermati dal vivo; altrimenti lascia la PR aperta. Alla fine manda all'utente una notifica con il resoconto.

## Sito web (Render, `mystudiolegale-web`)

La versione web è un sito statico su Render (servizio `mystudiolegale-web`, https://mystudiolegale-web.onrender.com). **Non si aggiorna da solo**: dopo ogni merge su `main` che tocca l'app, lancia un deploy manuale del servizio `mystudiolegale-web` con il connettore Render (`trigger_deploy`) e controlla con `list_deploys` che vada `live` (circa 1-2 minuti). Decisione dell'utente: niente aggiornamento automatico per ora. La regola Rewrite `/*` → `/index.html` è già impostata su Render.

## Pattern UI stabiliti

- Per overlay "a schermo intero" aperti da stato locale (non route vere), usa `SwipeBackScreen` (`src/components/SwipeBackScreen.tsx`) con `onDismiss` per chiuderli, invece del `<Modal>` di React Native — quest'ultimo non supporta lo swipe-da-sinistra-per-tornare-indietro usato nel resto dell'app.
- `useFocusEffect` (non `useEffect`) per ricaricare i dati a ogni focus della schermata: nessuno schermo viene mai smontato cambiando tab in questa app, quindi un `useEffect` legato al solo mount non basterebbe.
