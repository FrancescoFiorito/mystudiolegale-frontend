# Modelli di atti nel menù Calcolatori

Tutti i documenti da compilare stanno nella sezione "Atti e Documenti" (dal 26/12/2026), divisi in gruppi: costante `GRUPPI_ATTI` in `app/(app)/calcolatori.tsx`. I calcoli e gli uffici che erano in "Atti Giudiziari" stanno ora in "Spese e Uffici Giudiziari". I modelli aprono un modulo generico (`src/components/ModelloAtto.tsx`) guidato dalla descrizione dei campi in `src/modelliAtti/modelli.ts`. Il backend espone `POST /api/atti-modello/<nome>`; l'app mostra l'anteprima del testo, promemoria e avviso (solo a schermo) e permette "Copia testo" e l'esportazione PDF/Word con `POST /documenti/esporta` (stesse regole dei piani).

Per aggiungere un modello: descrivere i campi in `modelli.ts` (tipi: testo, numero, data, scelta, bool, lista ripetibile; `mostraSe`, `valoreSeNascosto`, `comeTesti`) e aggiungere la voce con `tipo: "modello"` nel gruppo giusto di `GRUPPI_ATTI`.

Note: i dati restano finché la schermata è aperta; la data vuota vale oggi (dove previsto). Indice allegati: i collegamenti ai file non sono riprodotti. Note di trattazione e nota di precisazione dipendono dal branch backend `claude/atti-modello-nota-precisazione`; dichiarazione 553, atto di precetto e sfratto dai branch `claude/atti-modello-dichiarazione-553`, `-precetto`, `-sfratto` (il branch sfratto li contiene tutti). Moduli con un solo oggetto (parte, terzo, ricorrente, conduttore): lista con `comeOggetto`.

## Credito residuo zero: «Genera comunque» (decisione dell'utente del 01/12/2026)

Decreto ingiuntivo e atto di precetto: se il credito residuo dopo gli acconti è zero il backend risponde 422 con `{"detail": "Il credito residuo è zero: non c'è nulla da ingiungere." (o «…da intimare.»), "codice": "credito_zero"}`. `src/api.ts` porta il `codice` (se presente) sull'`Error` lanciato; `ModelloAtto.tsx` mostra il messaggio nel riquadro d'errore con il pulsante «Genera comunque» (`modello-<id>-genera-comunque`), che ripete la richiesta con `genera_con_credito_zero: true`. Il flag non è un campo del modulo: vale solo per quella richiesta. Gli altri errori non hanno `codice` e non mostrano il pulsante. Dettagli lato backend: `docs/modelli-atti.md` del repo backend.

Tabelle Milano e Roma: l'età è 1–100 (il backend non ammette più lo 0); il menù dell'età arriva dai filtri del backend, nessuna modifica nell'app.
