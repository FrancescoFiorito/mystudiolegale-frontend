// Prova nel browser dell'interfaccia web: serve `npx expo start --web --port 8081`
// in un altro terminale. Le chiamate al backend sono intercettate e risposte con
// dati di fantasia (nessuna richiesta parte verso la produzione).
// Percorso con passi (e nome file facoltativo "nome@/percorso#passi"): "/calcolatori#fill:calcolatori-search=interessi,click:ricerca-calc-interessi-legali".
// Uso: [SENZA_TOKEN=1] [EMAIL_NON_VERIFICATA=1] node prova-browser.js <prefisso> [percorso ...]   (screenshot 1440x900 e 390x844)
const { chromium } = require("playwright");
const path = require("path");

const oggi = new Date();
const iso = (g) => { const d = new Date(oggi); d.setDate(d.getDate() + g); return d.toISOString().slice(0, 10); };

const utente = { id: "u1", email: "marco.rinaldi@example.com", nome: "Marco", cognome: "Rinaldi", studio: "Studio Rinaldi & Associati", ruolo: "Avvocato", email_verified: true, piano: "studio" };
const clienti = [
  { id: "c1", nome: "Anna", cognome: "Esposito", email: "anna.esposito@example.com", telefono: "333 1234567", tipo: "persona" },
  { id: "c2", ragione_sociale: "Ferrari Costruzioni S.r.l.", nome: "", email: "amministrazione@ferraricostruzioni.example", telefono: "02 5550101", tipo: "azienda", partita_iva: "01234567890" },
  { id: "c3", nome: "Giulia", cognome: "Colombo", email: "giulia.colombo@example.com", telefono: "347 9876543", tipo: "persona" },
];
const pratiche = [
  { id: "p1", oggetto: "Ferrari c/ Edilnova S.r.l.", controparte: "Edilnova S.r.l.", tribunale: "Tribunale di Milano", tipo_procedimento: "Civile", stato: "Aperta", priorita: "alta", cliente_id: "c2", valore_causa: 84000, numero: "2026/052" },
  { id: "p2", oggetto: "Esposito / Mariani", controparte: "Mariani", tribunale: "Tribunale di Milano", tipo_procedimento: "Civile", stato: "Aperta", priorita: "media", cliente_id: "c1", valore_causa: 0, numero: "2026/051" },
  { id: "p3", oggetto: "Colombo c/ Assicurazioni Alfa", controparte: "Assicurazioni Alfa", tribunale: "Corte d'Appello di Milano", tipo_procedimento: "Civile", stato: "Aperta", priorita: "media", cliente_id: "c3", valore_causa: 126500, numero: "2026/047" },
];
const log = [
  { id: "l1", user_email: "marco.rinaldi@example.com", azione: "creata", entita: "pratica", dettagli: "Ferrari c/ Edilnova S.r.l.", created_at: "2026-12-18T16:20:00" },
  { id: "l2", user_email: "elena.sala@example.com", azione: "caricato", entita: "documento", dettagli: "Citazione_notificata.pdf", created_at: "2026-12-18T11:05:00" },
  { id: "l3", user_email: "marco.rinaldi@example.com", azione: "modificata", entita: "cliente", dettagli: "Anna Esposito", created_at: "2026-12-17T18:40:00" },
];
const scadenze = [
  { id: "s1", titolo: "Deposito memorie ex art. 171-ter n. 2", data: iso(0), ora: "09:30", categoria: "udienza", priorita: "alta", pratica: { oggetto: "Ferrari c/ Edilnova S.r.l. · R.G. 4521/2026" }, pratica_id: "p1", completata: false },
  { id: "s2", titolo: "Termine opposizione a decreto ingiuntivo", data: iso(2), ora: "11:00", categoria: "scadenza", priorita: "alta", pratica: { oggetto: "Colombo c/ Assicurazioni Alfa" }, pratica_id: "p3", completata: false },
  { id: "s3", titolo: "Udienza di comparizione", data: iso(3), ora: "14:30", categoria: "udienza", priorita: "media", pratica: { oggetto: "Esposito / Mariani" }, pratica_id: "p2", completata: false },
  { id: "s4", titolo: "Colloquio con la cliente", data: iso(0), ora: "15:00", categoria: "colloquio", priorita: "media", completata: false },
  { id: "s5", titolo: "Notifica atto di precetto", data: iso(5), ora: "10:00", categoria: "scadenza", priorita: "media", completata: false },
];

const titoliModelli = { "attestazione-conformita": "Attestazione Conformità", "relata-notifica-pec": "Relata Notifica PEC", "fascicolo-di-parte": "Fascicolo di Parte", "indice-allegati": "Indice Allegati", "lettera-adeguamento-canone": "Lettera Adeguamento Canone Locazione", "atto-precetto": "Atto di Precetto", "decreto-ingiuntivo": "Decreto Ingiuntivo", "sfratto-morosita": "Sfratto per Morosità" };
const maiuscolaIniziale = (x) => x.charAt(0).toUpperCase() + x.slice(1);

function risposta(url, metodo = "GET", corpo = null) {
  const u = new URL(url);
  const p = u.pathname.replace(/^\/api/, "");
  if (p === "/auth/me") return process.env.EMAIL_NON_VERIFICATA ? { ...utente, email_verified: false } : utente;
  if (p === "/dashboard") return { pratiche_aperte: 24, pratiche_chiuse: 118, scadenze_oggi: 1, scadenze_settimana: 7 };
  if (p === "/audit-log") return log;
  // Modelli d'atto: il titolo dell'anteprima deriva dal modello richiesto (dall'endpoint), cosi' corrisponde sempre a quello mostrato.
  if (metodo === "POST" && p.startsWith("/atti-modello/")) {
    const slug = p.split("/")[2];
    const titolo = titoliModelli[slug] || maiuscolaIniziale(slug.replace(/-/g, " "));
    return { titolo, sottotitolo: "Studio Rinaldi & Associati", sezioni: [{ titolo: null, righe: [{ etichetta: "Avvocato", valore: "Marco Rinaldi" }], testo: null }], note: null, testo: `${titolo.toUpperCase()}\n\nIl sottoscritto Avv. Marco Rinaldi, del Foro di Milano, con studio in Via Roma 12, dichiara quanto segue.\n\n[Testo di prova generato per il modello "${titolo}".]`, promemoria: ["Verificare i dati prima del deposito."] };
  }
  // Atti-bozza: il titolo deriva dal tipo richiesto nel corpo.
  if (metodo === "POST" && p === "/atti") {
    const tipo = (corpo && corpo.tipo) || "atto";
    return { id: "a1", tipo, titolo: maiuscolaIniziale(String(tipo).replace(/_/g, " ")) };
  }
  if (metodo === "POST" && p === "/calc/interessi-legali") return { interessi: 1284.37, totale: 11284.37, dettaglio: [
    { dal: "2025-01-01", al: "2025-12-31", tasso_pct: 2.0, interesse: 200 },
    { dal: "2026-01-01", al: "2026-12-19", tasso_pct: 1.6, interesse: 1084.37 },
  ] };
  if (p === "/team") return { membri: [
    { id: "u1", nome: "Marco", cognome: "Rinaldi", email: "marco.rinaldi@example.com", ruolo: "Amministratore" },
    { id: "u2", nome: "Elena", cognome: "Sala", email: "elena.sala@example.com", ruolo: "Avvocato" },
    { id: "u3", nome: "", cognome: "", email: "segreteria@studiorinaldi.example", ruolo: "Segreteria" },
  ] };
  if (p === "/notifiche") return [
    { id: "n1", titolo: "Udienza domani alle 09:30", messaggio: "Ferrari c/ Edilnova S.r.l. - Tribunale di Milano", tipo: "warning", letta: false, created_at: "2026-12-18T16:00:00" },
    { id: "n2", titolo: "Nuovo documento caricato", messaggio: "Citazione_notificata.pdf nella pratica Esposito / Mariani", tipo: "info", letta: true, created_at: "2026-12-17T11:00:00" },
  ];
  if (p === "/studio/intestazione") return { abilitata: true, modificabile: true, ha_logo: false, personalizzata: true, nome_studio: "Studio Rinaldi & Associati", indirizzo: "Via Roma 12, 20121 Milano", codice_fiscale: "RNLMRC70A01F205X", partita_iva: "01234567890", telefono: "02 5550101", email: "info@studiorinaldi.example", pec: "studiorinaldi@pec.example", sito_web: "www.studiorinaldi.example", ordine_avvocati: "Milano", assicurazione: "Alfa Assicurazioni n. 123456", piede: "Studio Rinaldi & Associati - P.IVA 01234567890" };
  if (p === "/scadenze") return scadenze;
  if (p === "/pratiche") return pratiche.map((x) => ({ ...x, created_at: "2026-03-12T09:00:00", cliente: clienti.find((c) => c.id === x.cliente_id) }));
  if (/^\/pratiche\/\w+$/.test(p)) { const x = pratiche.find((y) => y.id === p.split("/")[2]) || pratiche[0]; return { ...x, cliente: clienti.find((c) => c.id === x.cliente_id) }; }
  if (/^\/pratiche\/\w+\/note$/.test(p)) return [{ id: "n1", titolo: "Strategia difensiva", contenuto: "Valutare la costituzione con eccezione di incompetenza territoriale. Richiedere CTU sui vizi dell'opera.", checklist: [{ testo: "Raccogliere la documentazione fotografica", fatto: true }, { testo: "Preparare la memoria istruttoria", fatto: false }] }];
  if (p === "/clienti") return clienti;
  if (/^\/clienti\/\w+$/.test(p)) return clienti.find((x) => x.id === p.split("/")[2]) || clienti[0];
  if (p === "/calendario") return scadenze;
  return [];
}

async function main() {
  const [prefisso = "prova", ...percorsi] = process.argv.slice(2);
  const rotte = percorsi.length ? percorsi : ["/dashboard"];
  const browser = await chromium.launch();
  const out = path.join(__dirname);
  for (const [nome, vw, tema] of [["1440", { width: 1440, height: 900 }, "light"], ["390", { width: 390, height: 844 }, "light"], ["1440-scuro", { width: 1440, height: 900 }, "dark"]]) {
    const ctx = await browser.newContext({ viewport: vw, deviceScaleFactor: 1, colorScheme: tema });
    // SENZA_TOKEN=1: utente non collegato (pagine di accesso); EMAIL_NON_VERIFICATA=1: pagina di verifica email.
    if (!process.env.SENZA_TOKEN) await ctx.addInitScript(() => { localStorage.setItem("secure:mystudiolegale_token", JSON.stringify("token-finto")); });
    await ctx.route(/\/api\//, (r) => {
      let corpo = null;
      try { corpo = r.request().postDataJSON(); } catch {}
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(risposta(r.request().url(), r.request().method(), corpo)) });
    });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.log("pageerror", nome, e.message));
    for (const r of rotte) {
      // "/percorso#click:testID,fill:testID=testo": dopo il caricamento esegue i passi indicati (per aprire finestre, calcolatori, ecc.).
      // Con "etichetta@" davanti il file prende quel nome invece del percorso.
      const [etichetta, senzaEtichetta] = r.includes("@/") ? r.split("@/") : [null, r];
      const [rotta0, passi = ""] = (etichetta ? "/" + senzaEtichetta : senzaEtichetta).split("#");
      const rotta = rotta0;
      await page.goto("http://localhost:8081" + rotta);
      await page.waitForTimeout(2500);
      for (const passo of passi.split(",").filter(Boolean)) {
        const [azione, resto] = [passo.slice(0, passo.indexOf(":")), passo.slice(passo.indexOf(":") + 1)];
        if (azione === "fill") { const [id, ...v] = resto.split("="); await page.getByTestId(id).first().fill(v.join("=")); }
        else if (azione === "click") await page.getByTestId(resto).first().click();
        await page.waitForTimeout(700);
      }
      const f = path.join(out, `${prefisso}-${(etichetta || r).replace(/[^\w]+/g, "_").replace(/^_|_$/g, "")}-${nome}.png`);
      await page.screenshot({ path: f });
      console.log(f);
    }
    await ctx.close();
  }
  await browser.close();
}
if (require.main === module) main(); else module.exports = { risposta };
