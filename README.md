# Salus — Il tuo profilo sanitario

Applicazione web per gestire in un solo posto tutto il tuo profilo sanitario:

- **Profilo sanitario**: anagrafica, gruppo sanguigno, altezza/peso, tessera sanitaria, codice fiscale, contatto di emergenza, allergie, patologie e vaccinazioni.
- **Medici & specialisti**: rubrica dei tuoi medici (medico di base e specialisti) con contatti e note.
- **Visite mediche**: storico e visite future, con diagnosi, prescrizioni, note e **allegati** (referti, ricette, immagini in PDF/JPG/PNG).
- **Armadietto medicinali**: scorte, dosaggi, forma, unità, principio attivo e **scadenze** con avviso automatico.
- **Scadenze & promemoria**: agenda unificata delle scadenze farmaci, delle visite future e dei tuoi promemoria personali.
- **Farmacia online**: ricerca rapida dei farmaci nelle principali farmacie online italiane (Loreto Gallo, Farmae, eFarma, TopFarmacia, Amica Farmacia, DocPeter, Redcare); un click per riordinare i farmaci sotto soglia o in scadenza.
- **Backup e privacy**: tutti i dati restano **solo sul tuo dispositivo** (localStorage del browser). Puoi esportare/importare un backup JSON in ogni momento.

## Caratteristiche tecniche

- App **statica**, nessun backend, nessun tracciamento.
- **Vanilla JS + ES modules**: nessun build step, si apre direttamente nel browser.
- **PWA-ready**: manifest incluso, si può installare come app.
- Responsive (desktop e mobile), tema chiaro/scuro automatico.

## Come si usa

Non serve installare nulla. Basta aprire `index.html` in un browser moderno.

Se il tuo browser blocca gli `ES modules` dai file locali (`file://`), avvia un server statico:

```bash
# Con Python 3
python3 -m http.server 8080

# Oppure con Node.js
npx serve .
```

Poi apri http://localhost:8080 nel browser.

### Backup dei dati

- In alto a destra trovi i bottoni **Esporta** e **Importa** per scaricare/ripristinare un backup JSON.
- Il backup contiene tutti i dati (profilo, medici, visite, armadietto, promemoria, impostazioni e allegati codificati in base64).

## Struttura del progetto

```
index.html               # Shell HTML principale
manifest.webmanifest     # PWA manifest
css/
  styles.css             # Design system e componenti
js/
  app.js                 # Bootstrap dell'app + import/export
  router.js              # Router hash-based
  store.js               # Store persistito in localStorage
  ui.js                  # Modal, toast, conferme
  utils.js               # Helper (date, id, formattazione)
  views/
    dashboard.js
    profile.js
    doctors.js
    visits.js
    cabinet.js
    reminders.js
    pharmacy.js
    settings.js
assets/
  icons/logo.svg
```

## Privacy e note importanti

Salus è pensata come strumento **personale di organizzazione**. Non è un dispositivo medico e non sostituisce il parere del tuo medico. La ricerca in farmacia online apre siti di terze parti: verifica sempre prezzi, disponibilità e la necessità di ricetta medica prima dell'acquisto.

I dati non lasciano mai il tuo dispositivo, a meno che tu non decida di esportarli.
