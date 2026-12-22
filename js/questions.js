/**
 * Banca domande V9: 64 affermazioni, 8 per asse.
 * Per ogni asse metà sono formulate verso un polo e metà verso l'altro (key +1 / -1):
 * chi risponde sempre "d'accordo" si annulla e non finisce spinto da una parte.
 *
 * a = quanto la domanda discrimina; b = posizione sull'asse in cui si è in bilico
 * (scala latente, 0 = centro); sec = eventuale asse secondario.
 * I valori sono stime a priori degli autori: vanno ricalibrati con le risposte reali
 * (scripts/ricalibra.py), non sono parametri stimati su un campione.
 */
const [ECO, DIR, SIC, IMM, EUR, AMB, EST, IST] = [0, 1, 2, 3, 4, 5, 6, 7];
const q = (id, axis, key, a, b, text, sec) => ({ id, axis, key, a, b, text, ...(sec ? { sec } : {}) });

export const QUESTIONS = [
  // ECONOMIA: Stato (-) / mercato (+)
  q('eco_patrimoniale', ECO, -1, 1.9, 0.3, 'Chi possiede patrimoni di diversi milioni di euro dovrebbe pagare una tassa annuale in più.'),
  q('eco_salario', ECO, -1, 1.6, 0.6, 'Lo Stato dovrebbe fissare per legge un salario minimo orario.'),
  q('eco_sanita', ECO, -1, 1.3, 0.7, 'I soldi pubblici per la sanità dovrebbero andare solo a ospedali pubblici, non a cliniche private convenzionate.'),
  q('eco_affitti', ECO, -1, 1.5, 0.1, 'Nelle città più care il Comune dovrebbe poter mettere un tetto agli affitti.'),
  q('eco_flat', ECO, 1, 1.7, 0.1, 'Tutti dovrebbero pagare la stessa percentuale di tasse, qualunque sia il loro reddito.'),
  q('eco_sussidi', ECO, 1, 1.5, -0.3, 'Chi è in grado di lavorare non dovrebbe ricevere sussidi dallo Stato.'),
  q('eco_licenziare', ECO, 1, 1.6, 0.6, 'Se per le aziende fosse più facile licenziare, ci sarebbe più lavoro per tutti.'),
  q('eco_privati', ECO, 1, 1.5, 0.5, 'Trasporti, poste ed energia funzionerebbero meglio se fossero gestiti da privati.'),

  // DIRITTI: libertà individuali (-) / valori tradizionali (+)
  q('dir_adozioni', DIR, -1, 2.0, 0.0, 'Le coppie dello stesso sesso dovrebbero poter adottare bambini.'),
  q('dir_fine_vita', DIR, -1, 1.6, 0.7, 'Una persona gravemente malata dovrebbe poter scegliere di morire con assistenza medica.'),
  q('dir_scuola', DIR, -1, 1.7, 0.4, 'A scuola si dovrebbe parlare di sessualità e affettività già alle medie.'),
  q('dir_genere', DIR, -1, 1.8, -0.3, 'Una persona dovrebbe poter cambiare genere sui documenti con una semplice dichiarazione.'),
  q('dir_famiglia', DIR, 1, 1.9, 0.1, 'La vera famiglia è quella formata da un uomo e una donna.'),
  q('dir_aborto', DIR, 1, 1.7, 0.9, "L'aborto dovrebbe essere permesso solo in casi molto gravi."),
  q('dir_crocifisso', DIR, 1, 1.4, -0.4, 'È giusto che nelle aule pubbliche ci sia il crocifisso.', [[IMM, 0.3]]),
  q('dir_natalita', DIR, 1, 1.3, 0.3, 'Lo Stato dovrebbe aiutare soprattutto le coppie sposate con figli.'),

  // SICUREZZA E POTERE: garanzie (-) / ordine e governo forte (+)
  q('sic_carcere', SIC, -1, 1.5, -0.1, 'Per i reati meno gravi servono più pene alternative e meno carcere.'),
  q('sic_proteste', SIC, -1, 1.6, -0.2, 'Chi blocca una strada per protesta, senza violenza, non dovrebbe rischiare il carcere.'),
  q('sic_agenti', SIC, -1, 1.5, 0.4, 'Gli agenti in servizio di ordine pubblico dovrebbero avere un codice identificativo visibile.'),
  q('sic_cannabis', SIC, -1, 1.3, 0.1, 'La cannabis per uso personale dovrebbe essere legale.', [[DIR, -0.5]]),
  q('sic_polizia', SIC, 1, 1.7, -0.2, 'Per avere più sicurezza è giusto dare alla polizia più poteri, anche con meno controlli.'),
  q('sic_minori', SIC, 1, 1.4, -0.3, 'I minorenni che commettono reati gravi dovrebbero essere puniti come gli adulti.'),
  q('sic_premier', SIC, 1, 1.4, 0.2, 'Il capo del governo dovrebbe avere più poteri, anche riducendo quelli del Parlamento.'),
  q('sic_giudici', SIC, 1, 1.4, 0.2, 'I giudici ostacolano troppo spesso le decisioni del governo.'),

  // IMMIGRAZIONE: apertura (-) / chiusura (+)
  q('imm_cittadinanza', IMM, -1, 1.9, 0.2, 'Chi nasce e cresce in Italia da genitori stranieri dovrebbe diventare cittadino italiano prima dei 18 anni.'),
  q('imm_soccorso', IMM, -1, 1.8, 0.1, 'Le navi che salvano migranti in mare dovrebbero poter sbarcare subito nel porto più vicino.'),
  q('imm_lavoro', IMM, -1, 1.5, 0.3, "All'economia italiana servono più lavoratori stranieri."),
  q('imm_moschee', IMM, -1, 1.5, 0.0, 'I musulmani in Italia dovrebbero poter costruire moschee senza ostacoli particolari.'),
  q('imm_cultura', IMM, 1, 1.9, 0.0, "L'immigrazione sta indebolendo l'identità italiana."),
  q('imm_case', IMM, 1, 1.6, -0.1, 'Nelle case popolari gli italiani dovrebbero avere la precedenza sugli stranieri.'),
  q('imm_centri', IMM, 1, 1.7, 0.1, "I richiedenti asilo dovrebbero aspettare la risposta in centri fuori dall'Italia."),
  q('imm_remigrazione', IMM, 1, 1.8, 0.9, "Bisognerebbe ridurre anche il numero di immigrati regolari già presenti in Italia."),

  // EUROPA: integrazione (-) / sovranità nazionale (+)
  q('eur_federazione', EUR, -1, 1.7, -0.3, "L'Unione Europea dovrebbe diventare un vero Stato federale."),
  q('eur_debito', EUR, -1, 1.4, 0.0, 'I Paesi europei dovrebbero fare debiti insieme per finanziare grandi investimenti.'),
  q('eur_veto', EUR, -1, 1.5, -0.1, 'Nessun singolo Paese dovrebbe poter bloccare da solo una decisione europea.'),
  q('eur_vantaggi', EUR, -1, 1.7, 0.6, "Far parte dell'Unione Europea porta all'Italia più vantaggi che svantaggi."),
  q('eur_leggi', EUR, 1, 1.8, 0.1, 'Quando sono in contrasto, le leggi italiane dovrebbero prevalere su quelle europee.'),
  q('eur_euro', EUR, 1, 1.7, 0.7, "L'Italia starebbe meglio senza l'euro."),
  q('eur_poteri', EUR, 1, 1.7, 0.1, "L'Unione Europea dovrebbe restituire poteri ai governi nazionali."),
  q('eur_conti', EUR, 1, 1.2, -0.3, "L'Italia dovrebbe ignorare i limiti europei di spesa quando le serve."),

  // AMBIENTE: transizione ecologica (-) / crescita e industria (+)
  q('amb_auto', AMB, -1, 1.6, -0.3, 'È giusto vietare la vendita di nuove auto a benzina e diesel nei prossimi anni.'),
  q('amb_costi', AMB, -1, 1.7, 0.0, 'Bisogna ridurre in fretta le emissioni anche se alcuni prezzi aumentano.'),
  q('amb_pale', AMB, -1, 1.2, 0.5, 'Accetterei pale eoliche o grandi impianti solari vicino a dove vivo.'),
  q('amb_allevamenti', AMB, -1, 1.3, 0.3, 'Gli allevamenti intensivi dovrebbero essere ridotti per legge.'),
  q('amb_industria', AMB, 1, 1.8, 0.1, 'Le regole ambientali stanno danneggiando troppo la nostra industria.'),
  q('amb_allarme', AMB, 1, 1.7, 0.7, 'Sul cambiamento climatico si fa troppo allarmismo.'),
  q('amb_nucleare', AMB, 1, 1.0, 0.1, "L'Italia dovrebbe costruire nuove centrali nucleari.", [[ECO, 0.4]]),
  q('amb_ztl', AMB, 1, 1.3, 0.0, 'Nelle città ci sono troppi limiti per chi usa la macchina.'),

  // DIFESA ED ESTERI: disarmo e mediazione (-) / alleanze e deterrenza (+)
  q('est_negoziato', EST, -1, 1.8, -0.1, "L'Italia dovrebbe smettere di inviare armi all'Ucraina."),
  q('est_spesa', EST, -1, 1.7, 0.3, 'I soldi destinati ad aumentare la spesa militare andrebbero usati per altro.'),
  q('est_russia', EST, -1, 1.5, -0.1, 'Bisognerebbe tornare a comprare gas dalla Russia, se costa meno.', [[EUR, 0.3]]),
  q('est_nato', EST, -1, 1.7, -0.7, "L'Italia dovrebbe uscire dalla NATO."),
  q('est_difesa_ue', EST, 1, 1.4, 0.1, 'I Paesi europei dovrebbero avere un esercito comune.', [[EUR, -0.7]]),
  q('est_sanzioni', EST, 1, 1.7, 0.0, 'Le sanzioni contro la Russia vanno mantenute anche se hanno un costo per noi.'),
  q('est_deterrenza', EST, 1, 1.7, 0.2, 'Per evitare le guerre bisogna essere militarmente forti.', [[SIC, 0.3]]),
  q('est_alleati', EST, 1, 1.5, 0.3, "Se un alleato della NATO venisse attaccato, l'Italia dovrebbe mandare i propri soldati."),

  // ISTITUZIONI: mediazione e competenze (-) / popolo contro élite (+)
  q('ist_esperti', IST, -1, 1.4, -0.1, 'Sulle questioni complesse le decisioni dovrebbero basarsi sugli esperti più che sul parere della gente.'),
  q('ist_compromessi', IST, -1, 1.3, 0.4, 'In politica saper trovare compromessi è un pregio.'),
  q('ist_carriera', IST, -1, 1.4, 0.2, "Per governare bene serve una lunga esperienza politica."),
  q('ist_media', IST, -1, 1.4, -0.2, 'Nel complesso i grandi giornali e telegiornali informano in modo onesto.'),
  q('ist_referendum', IST, 1, 1.5, 0.0, 'Le decisioni più importanti dovrebbero prenderle i cittadini con un referendum, non il Parlamento.'),
  q('ist_poteri', IST, 1, 1.8, -0.3, 'Chi governa davvero sono banche e grandi gruppi economici, non i politici eletti.'),
  q('ist_distanza', IST, 1, 1.6, -0.6, 'I politici non capiscono i problemi delle persone comuni.'),
  q('ist_comune', IST, 1, 1.5, 0.1, 'Preferirei essere rappresentato da una persona comune che da un politico di professione.'),
];
