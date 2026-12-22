# Protocollo di validazione, motore 9.1

Scritto e pubblicato prima di eseguire qualsiasi prova del motore 9.1. I dati ITANES erano già
stati usati per verificare la 9.0 (risultati in `docs/verifica.json`): non sono quindi "mai visti",
ma nessun valore qui sotto è stato scelto guardandoli.

## Cosa cambia rispetto alla 9.0
1. **Pesi per partito e tema.** Importanza dei temi secondo gli esperti CHES 2024 (0-10). La
   dispersione degli elettori sul tema è 0,75 x (5,9 / importanza)^0,25, limitata fra 0,85 e 1,2 volte.
   Partiti e temi senza misura: nessuna correzione. Ordine e potere usa l'importanza di GAL-TAN.
2. **Incertezza delle posizioni.** Istituzioni passa da 0,30 a 0,40 e Ambiente da 0,25 a 0,28 per i
   partiti CHES: gli esperti sono meno concordi (errore standard misurato 0,34-0,50 e 0,12-0,33).
3. **Risposte distratte.** Una quota di risposte è casuale.
4. **Elettori non ideologici.** Una quota di elettori di ogni partito ha idee da elettore qualunque.
5. **Correlazione interna.** Fra elettori dello stesso partito i temi sono correlati la metà che nella popolazione.
6. **Media di 60 versioni del modello**, a peso uguale. In ognuna si estraggono a caso:
   discriminazione delle domande x lognormale(0; 0,25); punto di equilibrio + normale(0; 0,35);
   soglie x lognormale(0; 0,15); moderazione degli elettori uniforme(0,4; 0,8); dispersione
   uniforme(0,60; 0,95); risposte distratte uniforme(0,01; 0,10); elettori non ideologici uniforme(0,05; 0,30).

## Prove
- **A. Simulazione**, 1.000 persone per mondo, 28 domande adattive: mondo "incerto" (parametri estratti
  come sopra), mondo "ostile" (domande deboli x0,6; moderazione 0,35; 15% di risposte casuali).
  Misure: correlazione col vero, copertura degli intervalli 50/80/95%, log-loss, calibrazione.
- **B. Calcolo numerico**: approssimazione di Laplace contro campionamento per importanza.
- **C. ITANES 2022**, stesse 1.722 persone e stessa corrispondenza domanda-tema della 9.0. Misure: primo posto,
  primi tre, accuratezza bilanciata, area, log-loss, Brier, errore di calibrazione (ECE) anche a partiti
  ripesati in parti uguali. Intervalli al 95% con 2.000 ricampionamenti. Confronti appaiati con test di
  McNemar e correzione di Holm. Confronto con: caso, partito più votato, distanza euclidea,
  distanza a blocchi, V8, V9.0.

## Regola di decisione
La 9.1 sostituisce la 9.0 solo se: (1) nel mondo incerto migliora la log-loss e la copertura all'80% sta fra
77% e 83%; (2) su ITANES la log-loss non peggiora in modo significativo; (3) il primo posto non peggiora in
modo significativo. I risultati si pubblicano comunque, anche se sfavorevoli.
