"""Rigenera metodo.html e privacy.html riusando testata e piè di pagina di index.html."""
import pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent; idx = (R / "index.html").read_text()
def page(f, title, desc, body):
    s = re.sub(r"<main>.*?</main>", lambda _: f"<main>{body}</main>", idx, flags=re.S)
    s = s.replace("<title>Politometro</title>", f"<title>{title}</title>").replace('og:title" content="Politometro"', f'og:title" content="{title}"')
    d = re.search(r'name="description" content="([^"]*)"', idx).group(1); s = s.replace(d, desc)
    s = s.replace(' aria-current=page', '').replace(f'<a href="{f}">', f'<a href="{f}" aria-current=page>', 1).replace('<script type="module" src="js/app.js"></script>', '')
    (R / f).write_text(s)
def t(title, body): return f'<div class="fascia rosa"><div><h1 style="font-size:clamp(34px,5.4vw,60px)">{title}</h1></div></div><div class="fascia"><div class="testo">{body}</div></div>'

page("metodo.html", "Come funziona, Politometro", "Il metodo del Politometro 9: domande adattive, posizioni dei partiti, verifica su elettori reali e limiti.", t("Come funziona, e dove sbaglia", """
<p style="font-size:20px">Il Politometro stima la tua posizione su otto temi e la confronta con quella dei partiti. Non sa per chi voterai: nel voto contano anche leader, fiducia e abitudini, che qui non misuriamo.</p>
<h2>Le domande</h2>
<p>Sono 64, otto per tema. In ogni tema metà delle frasi tira da una parte e metà dall’altra, così chi tende a dire sempre sì non viene spinto a destra o a sinistra. Il test misura anche questa tendenza e la toglie dal risultato.</p>
<p>Dopo ogni risposta il programma sceglie la domanda che riduce di più l’incertezza. In una simulazione con 1.000 persone virtuali, sedici domande scelte così danno una stima più precisa di sedici prese a caso (correlazione con la posizione vera: 0,81 contro 0,73).</p>
<h2>I partiti</h2>
<p>Per FdI, PD, M5S, Lega, Forza Italia, AVS, Azione e +Europa usiamo la <a href="https://www.chesdata.eu">Chapel Hill Expert Survey 2024</a>: i giudizi di politologi italiani, raccolti da università. Per AVS facciamo la media fra Sinistra Italiana ed Europa Verde.</p>
<p>Futuro Nazionale è nato nel 2026, dopo quell’indagine. Lo abbiamo collocato noi leggendo il suo programma, come Italia Viva, Noi Moderati e Partito Liberaldemocratico. Per questi quattro il margine è più largo. Anche il tema “Difesa ed esteri” è una nostra codifica per tutti i partiti, perché nell’indagine lo ha valutato un solo esperto.</p>
<h2>I punti di affinità</h2>
<p>Il calcolo chiede: quanto sono plausibili le tue risposte se fossi un elettore tipico di quel partito? Gli elettori sono più moderati dei loro partiti, e ne teniamo conto. I 100 punti si dividono fra tutti i partiti, quindi due partiti molto simili se li dividono. Il numero serve a ordinare i partiti, non è la probabilità di votarli.</p>
<h2>La prova su elettori veri</h2>
<p>Abbiamo provato il metodo su 1.722 persone intervistate prima delle elezioni del 2022, che avevano detto per chi volevano votare. Nessun valore del test è stato ricavato da loro.</p>
<div class="scorre"><table><thead><tr><th>Otto liste in gara</th><th>Partito giusto al primo posto</th><th>Nei primi tre</th><th>Area giusta</th></tr></thead><tbody>
<tr><td>Politometro 8</td><td>20%</td><td>57%</td><td>70%</td></tr><tr><td>Politometro 9</td><td>24%</td><td>67%</td><td>76%</td></tr><tr><td>Politometro 9 con i sondaggi</td><td>35%</td><td>74%</td><td>75%</td></tr><tr><td>Modello addestrato su quegli stessi elettori</td><td>42%</td><td>78%</td><td>80%</td></tr></tbody></table></div>
<p>L’ultima riga indica circa quanto si poteva fare al massimo con quelle domande. “Area” vuol dire centrodestra oppure tutti gli altri.</p>
<p><b>I limiti della prova.</b> L’indagine conteneva solo domande su immigrazione, Europa e istituzioni: gli altri cinque temi non sono ancora verificati su elettori reali. Le frasi non sono le nostre. Dire sempre “PD”, il partito più votato nel campione, azzecca il 24% dei primi posti. E quando il test assegnava 70 punti a un partito, era quello giusto solo in circa 2 casi su 10: per questo parliamo di affinità e non di probabilità. Nella prima prova un parametro era diverso da quello previsto nel progetto (0,8 invece di 0,6). Lo abbiamo riportato al valore previsto e i risultati sono rimasti quasi uguali.</p>
<h2>Cosa resta da migliorare</h2>
<ul><li>Il peso di ogni domanda è una nostra stima iniziale. Andrà corretto con risposte reali.</li><li>Famiglie politiche e figure storiche sono accostamenti per gioco, non misure.</li><li>I partiti non hanno compilato il questionario.</li></ul>
<h2>Fonti</h2>
<ul><li>Chapel Hill Expert Survey 2024, chesdata.eu.</li><li>Adattato da ITANES 2022 (Vezzoni e altri, 2023), Release 01, <a href="https://doi.org/10.13130/RD_UNIMI/JV77WR">doi.org/10.13130/RD_UNIMI/JV77WR</a>, usato solo per la verifica e senza scopo di lucro. I dati individuali non sono pubblicati né distribuiti qui.</li><li>Samejima (1969), modello di risposta graduata.</li><li><a href="https://arxiv.org/html/2404.01872v1">Studio sui questionari adattivi per Smartvote</a> (2024).</li><li><a href="https://www.tomlouwerse.nl/publication/2014-louwerse-rosema-actapolitica/">Louwerse e Rosema</a> (2014), su come il metodo di calcolo cambia il consiglio di voto.</li><li>Legge 9 ottobre 2026, n. 180, per la stima dei seggi.</li></ul>"""))

page("privacy.html", "Privacy, Politometro", "Quali dati usa il Politometro: le risposte restano sul tuo dispositivo.", t("Privacy", """
<p style="font-size:20px">Le tue risposte restano su questo dispositivo. Il calcolo avviene nel tuo browser e non ci arriva nulla.</p>
<h2>Sul tuo dispositivo</h2><p>Il browser conserva le risposte per farti riprendere il test. Chi usa lo stesso browser può vederle. Le cancelli con il pulsante in fondo al risultato, oppure svuotando i dati del sito.</p>
<h2>Cosa non c’è</h2><p>Nessun cookie, nessuna pubblicità, nessuno strumento di statistica, nessun carattere o programma caricato da altri siti.</p>
<h2>Chi ospita il sito</h2><p>Il sito è su GitHub Pages. Come ogni fornitore, GitHub può registrare dati tecnici come l’indirizzo IP per sicurezza. Vede quali pagine apri, non le tue risposte. <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">Informativa di GitHub</a>.</p>
<h2>Invio volontario delle risposte</h2><p>Oggi non è attivo. Se lo attiveremo, sarà sempre facoltativo e questa pagina indicherà prima chi è il titolare dei dati, come contattarlo, per quanto tempo li conserva e come cancellarli.</p>
<h2>Immagine da condividere</h2><p>Viene creata sul tuo dispositivo. Contiene le tue posizioni politiche: decidi tu se e a chi mandarla.</p>"""))
