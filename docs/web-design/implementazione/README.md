# Interfaccia web per monitor PC — implementazione

Screenshot delle quattro fasi (`faseN-*.png`), con dati di fantasia, a 1440×900 (chiaro e `-scuro`) e a 390×844 (`-390`, per confermare che sotto i 1024 px nulla cambia).

| Fase | Contenuto |
|---|---|
| 1 | Menù laterale, intestazione, ricerca globale Ctrl K |
| 2 | Pratiche e Clienti con elenco + dettaglio |
| 3 | Dashboard a griglia, calendario (mese e settimana) |
| 4 | Calcolatori (indice a griglia), modelli d'atto a due colonne, Impostazioni, tema scuro |
| 5 | Pagine di accesso e verifica email (pagina divisa) |
| 5b | Profilo, intestazione, team, registro attività, notifiche (+ finestre di dialogo) |
| 5c | Moduli di pratica, cliente, evento e note come finestra di dialogo centrata |
| 5d | Calcolatori a due colonne (dati e risultato), atti-bozza con anteprima affiancata |
| 5e | Ricerche pubbliche e finestra "Sposta evento" |

## Rifare gli screenshot

```
npx expo start --web --port 8081        # in un terminale
NODE_PATH=$(npm root -g) node docs/web-design/implementazione/prova-browser.js <prefisso> /dashboard /clienti
```

`prova-browser.js` intercetta le chiamate `/api/*` e risponde con dati finti: nessuna richiesta parte verso il backend di produzione.
Dopo `expo start` cancellare `.expo/types` prima di confrontare `tsc` con il baseline (vedi CLAUDE.md).
