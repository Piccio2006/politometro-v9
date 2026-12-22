# Politometro 9

Test politico italiano adattivo: 64 domande, 8 temi, 12 partiti, margini di errore visibili, sondaggi e stima dei seggi.
Sito statico senza dipendenze: `npm run dev` e apri http://localhost:4173. Prove: `npm test`, simulazione: `npm run sim`.

| File | Contenuto |
|---|---|
| `js/engine.js` | modello statistico, scelta delle domande, affinità |
| `js/questions.js`, `js/parties.js` | domande e posizioni dei partiti, con fonte |
| `js/seats.js` | seggi con la legge 180/2026 |
| `scripts/aggiorna_sondaggi.py` | legge Wikipedia e scrive `data/sondaggi.json` (automatico due volte al giorno) |
| `scripts/verifica_itanes.mjs` | verifica su elettori reali; i dati ITANES non sono e non vanno messi qui |
| `scripts/pagine.py` | genera `metodo.html` e `privacy.html` |
| `supabase/migrations/` | database per l'invio volontario |

## Prima di attivare la raccolta delle risposte
1. Scrivere in `scripts/pagine.py` (privacy) titolare, contatto, durata e diritti, poi rilanciarlo.
2. Mettere `raccolta: true` in `js/config.js`.

Quando sarà fissata la data del voto, scriverla in `dataVoto` nello stesso file: la pagina sondaggi si spegne nei 15 giorni precedenti.

## Licenze dei dati
`data/sondaggi.json` deriva da Wikipedia ed è CC BY-SA 4.0. Posizioni dei partiti: elaborazione da Chapel Hill Expert Survey 2024.
ITANES 2022 è utilizzabile solo senza scopo di lucro: nessun parametro del test ne deriva.

## Motore 9.1 e validazione
- `js/engine.js`: modello di base (9.0). `js/ensemble.js`: media di 60 versioni, pesi per partito e tema (9.1).
- `docs/protocollo-9.1.md`: scelte e regole fissate prima dei risultati.
- Simulazioni: `node scripts/validazione.mjs incerto|ostile|numerico [persone] [seme]`, riassunto con `scripts/riassunto_simulazione.py`.
- Elettori reali: `node scripts/verifica_itanes.mjs pre.tab docs/verifica-9.1.json` (i dati ITANES non sono nel repository e sono solo per uso non profit).
- `python3 scripts/pagine.py` rigenera la pagina Metodo con i numeri di `docs/`.

## Atlante e mappa 3D
- `js/atlante.js`: ideologie e personaggi, collocati a mano sugli 8 temi. Regimi e dittatori si consultano ma non vengono mai proposti come somiglianza.
- `js/europa.js`: partiti europei, generato da `scripts/partiti_europei.py` con le medie CHES 2024 e la stessa formula dei partiti italiani.
- `js/mappa3d.js`: mappa 3D in canvas, senza librerie. `atlante.html` è generata da `scripts/pagine.py`.
- `img/personaggi/`: ritratti da Wikimedia Commons, solo licenze libere. Autori e licenze in `js/ritratti.js` e nella pagina `crediti.html`.
