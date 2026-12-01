# Prove nel browser (Expo web + Playwright) — esito

Data: 01/12/2026. App servita con `expo start --web`, guidata con Playwright/Chromium (viewport 430×900, `deviceScaleFactor` 1).

## Ambiente di prova

- **Nessun dato creato in produzione.** L'app è stata puntata al backend locale con `EXPO_PUBLIC_BACKEND_URL=http://localhost:8000` in un `.env.local` (non versionato, ignorato da git; il `.env` versionato punta a Render e non è stato toccato). Per sicurezza, nel browser era attiva una regola che bloccava qualunque richiesta verso `onrender.com`: nessuna richiesta è partita verso la produzione.
- **Backend:** `mystudiolegale-backend` (FastAPI) avviato in locale. Il sandbox non ha `mongod` (il download ufficiale è bloccato dal proxy), quindi come da indicazione del coordinatore il database è **`mongomock-motor`** (Mongo finto in memoria, via pip) al posto di MongoDB. Lo si inietta solo in uno script di avvio esterno al repo; nessun file del backend è stato modificato.
- **Account di prova** creato solo sul backend locale (email di fantasia). Verifica email e piano **Studio** impostati direttamente nel DB locale tramite un endpoint di servizio presente solo nello script di avvio locale (per evitare i limiti del piano Free).
- **Limiti di mongomock** (non contati come bug dell'app): non implementa fedelmente tutte le aggregazioni (`$lookup`, `$facet`, ecc.), gli indici (TTL, unique, text) e le transazioni. Durante la prova non è emerso alcun errore riconducibile a mongomock (unico 500 nel log: una chiamata mia al helper di preparazione con un utente non ancora registrato).

## Cosa ho provato

1. **Menù Calcolatori, tutte le 140 voci** di tutte le 11 categorie (98 calcolatori, 17 tabelle, 12 modelli, 7 atti-bozza, 3 ricerche, 3 link), con un crawler: apertura voce, compilazione dei campi testo/numero, pressione di "Calcola"/"Genera", lettura di risultati, errori di rete e di console, screenshot di ogni voce.
2. **Controllo mirato di secondo passaggio** su tutti i calcolatori che avevano risposto 4xx (22): ho letto il messaggio d'errore del backend.
3. **Modelli di atti**: Decreto Ingiuntivo (compilato con dati sensati → testo generato, vedi `02-…png`), Fascicolo di parte, Attestazione di conformità, Relata PEC, Note di trattazione scritta, Sfratto per morosità, Atto di precetto, Nota di precisazione del credito, Dichiarazione 553, Indice allegati, Lettera adeguamento canone, Modelli di notula.
4. **Tabelle** (17): tutte caricano contenuto (panoramica in `07-…png`).
5. **Ricerche pubbliche**: Codici catastali ("Roma"), Uffici giudiziari ("Milano"), UNEP ("Napoli"): risultati presenti.
6. **Link** (3): presenti e cliccabili (aprono pagine esterne; non seguiti).
7. **Dashboard** (contatori, prossimi impegni, scorciatoie), **Clienti** (creazione, ricerca, scheda, modifica), **Pratiche** (creazione dalla tab Archivio, ricerca, filtri stato, scheda con i 5 tab Note/Scadenze/Parcelle/Atti/Documenti, aggiunta nota, cambio stato), **Scadenze** (create via API locale, visibili in dashboard, calendario, scheda pratica), **Calendario** (viste Giorno/Settimana/Mese, navigazione mese), **Profilo** (modifica, cambio password con password errata), **Impostazioni, Notifiche, Team, Registro attività, Intestazione documenti**, **tema scuro**, **logout/login**, **ricarica pagina con sessione salvata**.

## Cosa funziona

- Nessun crash, nessuna schermata bianca, nessun errore JavaScript (`pageerror`) e **nessun 5xx** in tutta la sessione.
- Tutte le 140 voci del menù Calcolatori si aprono e mostrano il proprio form/tabella/ricerca.
- I calcolatori con input validi restituiscono un risultato; gli altri rispondono con messaggi di validazione chiari dal backend (es. "La data finale deve essere successiva alla data iniziale", "I punti di invalidità permanente devono essere compresi tra 0 e 9").
- Decreto Ingiuntivo: form completo, generazione del testo corretta (competenza, procura, avvocati, parti, debitori, movimenti, provvisoria esecuzione).
- CRUD clienti/pratiche/note, ricerca e filtri, dashboard, calendario, impostazioni, team, audit, tema scuro, logout/login, persistenza sessione dopo ricarica.

## Bug trovati e corretti (frontend)

1. **Profilo: il nome nell'intestazione non si aggiornava dopo "Salva".**
   - Passi: Home → avatar → Profilo → Modifica profilo → cambia "Nome" → Salva. `PUT /auth/me` risponde 200, ma l'intestazione della pagina Profilo continuava a mostrare il nome vecchio fino al riavvio dell'app.
   - Causa: `salvaProfilo` (`app/(app)/profilo.tsx`) non richiamava `refresh()` di `AuthContext` (lo fa invece `selezionaPiano`), quindi `user` restava quello caricato al login.
   - Correzione: `await refresh()` dopo il `PUT`. Verificato nel browser (`05-…png`).
2. **Date in formato ISO (`2026-12-01`) in Calendario, Archivio e scheda pratica**, mentre tutto il resto dell'app usa `gg-mm-aaaa`.
   - Dove: Calendario (riga dell'evento "data · ora · categoria", intestazione della vista Settimana "2026-11-30 → 2026-12-06", intestazione Giorno, "Eventi del 2026-12-01"), Archivio (documenti e atti: "Bozza · 2026-12-01"), scheda pratica (tab Scadenze e Atti).
   - Causa: i valori ISO del backend venivano stampati così come arrivano.
   - Correzione: uso di `isoToDataIt` (già usata in `DataInput`). Confronto `03-…png` (prima) e `04-…png` (dopo).

## Cosa non funziona / limiti della prova (non corretti)

1. **I campi data non si possono cambiare sul web** (non è un bug dell'app: `DataInput` usa il selettore nativo `@react-native-community/datetimepicker`, che non ha implementazione web — vedi `06-…png`). Conseguenze sulla prova: le date restano al valore predefinito (oggi) o vuote, quindi molti calcolatori con intervalli di date e i modelli con date obbligatorie (Note trattazione, Atto di precetto, Nota di precisazione, Disdetta locazione, ecc.) rispondono con la validazione corretta ("data finale successiva…", "Inserisci la data dell'udienza", ecc.) e **non ho potuto verificare il caso felice** di questi flussi. Da provare su iOS/TestFlight.
2. **I messaggi `Alert.alert` non appaiono sul web** (React Native Web non li implementa): gli errori di validazione lato client e le conferme ("Profilo aggiornato") sono invisibili nel browser. Solo su web, non su iOS.
3. **Calcolatori basati su liste** (Spese trasferta, Nota spese 2004, Notula penale, Ricevuta occasionale, Calcolo preventivo, Menomazioni plurime…): il crawler non aggiunge righe, quindi non ho verificato il risultato; i form si aprono correttamente. Stessa cosa per Fine pena, Prescrizione, Età anagrafica, Danno non patrimoniale, Maggior danno, Interessi 1284 c.c. (richiedono date o scelte non impostabili in automatico).
4. **Con la data odierna (dicembre 2026) alcuni calcolatori Istat falliscono con i valori predefiniti** (Adeguamento canone, Devalutazione, Coefficiente TFR, Inflazione): "Indice FOI non disponibile per 12/2026 (serie disponibile: 01/1947 - 10/2026)". Il messaggio è chiaro e dipende dal ritardo di pubblicazione dell'indice; non è un errore, ma il valore predefinito "oggi" porta sempre a questo errore finché non si cambia la data (non fatto, vedi punto 1).
5. **Due richieste 401 a ogni avvio da disconnessi** (`GET /api/dashboard`, `GET /api/scadenze`): `app/index.tsx` reindirizza alla Home prima che la guardia in `app/_layout.tsx` mandi al login, quindi la Home monta e chiama le API senza token. Innocuo (con sessione salvata non succede), non corretto per non toccare il flusso di autenticazione.
6. **Avviso React Web "`<button>` cannot be a descendant of `<button>`"** (nelle Impostazioni e in altre schermate con un `Pressable` dentro un altro `Pressable`). Solo web (hydration), su iOS non ha effetto; non corretto.
7. **Solo web:** nella tab bar a pager le tre schermate sono tutte nel DOM; cliccare il testo "Archivio" dell'intestazione fuori schermo sposta il pager senza cambiare tab. Non è raggiungibile da un utente reale (usa la tab bar), ma va tenuto presente nei test automatici (usare il ruolo `tab`).
8. **Esportazione PDF/Word, upload documenti, notifiche push, calendario del dispositivo**: non provabili nel browser, non verificati.

## Screenshot

Cartella `docs/prove-browser/` (9 PNG compressi, 430×900 @1x): menù Calcolatori, risultato Decreto Ingiuntivo, calendario prima/dopo, profilo dopo il salvataggio, limite del selettore data sul web, panoramica tabelle, ricerca codici catastali, tema scuro.

## Controlli

- `rm -rf .expo/types` + `npx tsc --noEmit -p .` → 11 righe (baseline invariato).
- `npx expo lint` → 10 problemi (6 errori, 4 warning) (baseline invariato); `eslint.config.js` locale rimosso.
