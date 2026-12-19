# Interfaccia web per monitor PC — bozzetti

Bozzetti (HTML/CSS statici, nessun codice dell'app toccato) della versione web per schermi larghi, pensata per **1440×900**. Dati di fantasia (studio, clienti, pratiche e importi inventati).

- Sorgenti: `bozzetti/*.html` + `bozzetti/style.css` (aprire direttamente nel browser; font e logo in `bozzetti/fonts` e `bozzetti/img`).
- Immagini: `png/*.png` (1440×900, deviceScaleFactor 2, rese con Playwright).

| # | Bozzetto | PNG |
|---|----------|-----|
| 1 | Dashboard | `png/01-dashboard.png` |
| 2 | Pratiche — lista + dettaglio (tab Scadenze) | `png/02-pratiche.png` |
| 3 | Clienti — lista + dettaglio | `png/03-clienti.png` |
| 4 | Calendario — vista mese | `png/04-calendario.png` |
| 5 | Calcolatori — indice con categorie + calcolatore aperto con risultato | `png/05-calcolatori.png` |
| 6 | Decreto Ingiuntivo — modulo + anteprima del testo | `png/06-decreto-ingiuntivo.png` |
| 7 | Impostazioni | `png/07-impostazioni.png` |
| 8 | Dashboard, tema scuro | `png/08-dashboard-scuro.png` |

## Principi del design

1. **Stessa identità dell'app.** Colori presi da `src/theme.ts` (`LIGHT`/`DARK`): navy `#16233E`, oro `#B08D3F`, superfici color crema/avorio (`#FFFEFB`, `#F6F2E9`), stati verde/ambra/rosso desaturati. Titoli in Playfair Display (`FONT.serif`), testo corrente in sans di sistema. Logo di `assets/images/icon.png` (`icon-dark.png` nel tema scuro). L'oro resta un accento (barra della voce attiva, badge, tab attivo, risultato dei calcolatori).
2. **Densità da gestionale.** Su 1440 px si usano tabelle con intestazioni in maiuscoletto, righe da ~44 px, informazioni secondarie in grigio sotto il titolo, numeri tabulari. Niente card giganti a tutta larghezza come sul telefono.
3. **Menù laterale fisso a sinistra** (232 px, navy) con Dashboard, Pratiche, Clienti, Scadenze, Calendario, Calcolatori, Archivio, Impostazioni; in basso profilo e studio. Scorciatoie `G` + lettera mostrate accanto alle voci.
4. **Lista + dettaglio affiancati** (come Mail/Outlook) per Pratiche e Clienti: elenco a sinistra (420 px) con ricerca e filtri, scheda della voce scelta a destra. Il dettaglio mostra intestazione, riepilogo in 4 campi e tab (Note, Scadenze, Parcelle, Atti, Documenti).
5. **Ricerca globale in alto** (`Ctrl K`) su pratiche, clienti, atti e scadenze; campanella notifiche e azione primaria della schermata a destra.
6. **Tutto a portata di tastiera**: `Ctrl K` ricerca, `N`/`C`/`S` nuova pratica/cliente/scadenza, `G`+lettera per navigare, `Ctrl+Invio` per calcolare/generare, `/` per cercare nei calcolatori.
7. **Tema chiaro/scuro** con gli stessi token dell'app (`data-theme` in `style.css`).

## Componenti comuni

- **Menù laterale** (`.side`/`.nav`): voce attiva con sfondo più chiaro e barra oro; badge numerico per pratiche aperte e scadenze.
- **Intestazione** (`.top`): breadcrumb piccolo + titolo serif, ricerca globale, notifiche, azione primaria.
- **Liste** (`.list`/`.row`): ricerca locale, chip di filtro con conteggi, riga selezionata con sfondo azzurrino e barra oro.
- **Schede** (`.card`): titolo con icona e link «Vedi tutte →», bordo sottile, nessuna ombra pesante.
- **Tabelle** (`table`): intestazione tenue, stato con chip colorati, importi allineati a destra.
- **Moduli** (`.field`, `.inp`, `.seg`, `.fh`): etichetta sopra, campi su 2–3 colonne, titoli di gruppo in serif con filetto, scelte esclusive come controllo segmentato, azioni in una barra fissa in fondo al modulo.
- **Anteprima documento** (`.paper`): foglio bianco con testo serif accanto al modulo; copia/PDF/Word in alto.

## Sotto i 1024 px

Il layout web si attiva solo da **1024 px** di larghezza in su. Sotto questa soglia l'app resta com'è oggi (tab in basso, schermate a pagina intera, `SwipeBackScreen`): telefono e tablet verticale non cambiano. Tra 1024 e ~1280 px il menù laterale si riduce a sole icone (72 px) e il dettaglio delle liste scende a 360 px.

## Stima del lavoro (solo web, nessuna modifica al nativo)

Approccio: un hook `useIsWide()` (`useWindowDimensions`, `Platform.OS === "web"` e larghezza ≥ 1024) e un layout alternativo; le schermate esistenti vengono **riusate** come contenuto dei pannelli.

| Ordine | Lavoro | File / componenti | Stima |
|---|---|---|---|
| 1 | Hook, token e shell web: menù laterale + intestazione con ricerca | nuovi `src/web/useIsWide.ts`, `src/web/WebShell.tsx`, `SidebarNav.tsx`, `TopBar.tsx`; `app/(app)/_layout.tsx` sceglie shell web o tab attuali | 2–3 gg |
| 2 | Ricerca globale `Ctrl K` e scorciatoie | `src/web/CommandPalette.tsx`, listener tastiera solo web | 1–2 gg |
| 3 | Dashboard larga | `app/(app)/(tabs)/dashboard.tsx`: griglia a colonne quando `useIsWide()` | 1–2 gg |
| 4 | Pratiche e Clienti lista+dettaglio | nuovo `src/web/MasterDetail.tsx`; estrarre il corpo di `pratica/[id].tsx` e `cliente/[id].tsx` in componenti riusabili | 4–6 gg |
| 5 | Calendario mese a griglia grande + pannello giorno | `calendario.tsx` | 2 gg |
| 6 | Calcolatori: indice + calcolatore + risultato in 3 colonne | `calcolatori.tsx` (file da 7500 righe: solo il contenitore, senza toccare i calcolatori) | 3–4 gg |
| 7 | Modelli di atti: modulo + anteprima affiancati | `src/components/ModelloAtto.tsx` | 1–2 gg |
| 8 | Impostazioni a sezioni, tema scuro, rifiniture | `impostazioni.tsx`, `ThemeContext` | 1–2 gg |
| 9 | Prove nel browser a 1440, 1280, 1024 e sotto; correzioni | `docs/prove-browser` | 2–3 gg |

Totale indicativo: **17–25 giorni di lavoro**, consegnabile a passi (ogni passo è una PR indipendente e la shell resta spenta finché non è pronta).

### Rischi per l'iPhone

- **Nativo: zero modifiche.** Nessun nuovo pacchetto con codice nativo, nessuna modifica a `app.json`/`eas.json`/plugin: la build TestFlight non cambia e non serve una nuova build per i soli passi web.
- Il codice nuovo è attivato solo da `Platform.OS === "web"` e larghezza ≥ 1024: sull'iPhone il ramo non viene mai eseguito. Il rischio reale è la regressione involontaria quando si **estraggono** componenti da schermate esistenti (`pratica/[id].tsx`, `cliente/[id].tsx`, `dashboard.tsx`): mitigare con estrazioni pure (stesso JSX, stessi stili) e verifica su iPhone/simulatore a ogni PR.
- Gli iPad in orizzontale hanno ≥ 1024 pt e vedrebbero il layout largo: decidere se è voluto (consigliato) o limitarlo al solo web.
- `.expo/types/router.d.ts` generato da `expo start` altera il baseline di `tsc` (vedi CLAUDE.md): cancellarlo prima di confrontare.
