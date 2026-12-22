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

import json
V = json.loads((R / "docs/verifica-9.1.json").read_text()); SIM = json.loads((R / "docs/simulazione-9.1.json").read_text())
M = {x["nome"]: x for x in V["risultati"]}
pc = lambda x: f"{100 * x:.0f}%"
nu = lambda x, d=2: f"{x:.{d}f}".replace(".", ",")
def forest(rows):
    X = lambda v: 182 + v / .4 * 235; H = 34 * len(rows) + 40; o = ""
    for t in (0, .1, .2, .3, .4): o += f'<path d="M{X(t):.0f} 8V{H - 28}" stroke="var(--linea)"/><text class="n" x="{X(t):.0f}" y="{H - 8}" text-anchor="middle">{t * 100:.0f}%</text>'
    for k, (lab, key) in enumerate(rows):
        m, lo, hi = M[key]["primo"]; y = 26 + 34 * k; b = key.startswith("9.1"); c = "var(--matita)" if b else "var(--soft)"
        o += f'<text x="0" y="{y + 5}"{" font-weight=700" if b else ""}>{lab}</text><path d="M{X(lo):.1f} {y}H{X(hi):.1f}" stroke="{c}" stroke-width="3" stroke-linecap="round"/><circle cx="{X(m):.1f}" cy="{y}" r="6" fill="{c}"><title>{lab}: {pc(m)}, da {pc(lo)} a {pc(hi)}</title></circle><text x="{X(hi) + 10:.0f}" y="{y + 5}">{pc(m)}</text>'
    return f'<div class="scorre"><svg class="prova" viewBox="0 0 480 {H}" style="width:100%;max-width:480px;display:block" role="img" aria-label="Quota di elettori con il partito giusto al primo posto, per metodo. I valori sono nella tabella sotto.">{o}</svg></div>'
def row(lab, key):
    x = M[key]; f = lambda k, g: f"{g(x[k][0])}" if k in x else "–"
    return f"<tr><td>{lab}</td><td>{pc(x['primo'][0])}</td><td>{pc(x['primi3'][0])}</td><td>{pc(x['bilanciata'][0])}</td><td>{f('logloss', nu)}</td><td>{f('ece_pari', lambda v: nu(100 * v, 1))}</td></tr>"
def simrow(lab, w, k):
    x = SIM[w][k]; return f"<tr><td>{lab}</td><td>{nu(x['r'])}</td><td>{pc(x['cop']['80'])}</td><td>{nu(x['logloss'])}</td><td>{pc(x['primo'])}</td></tr>"
hi = V["calibrazione"]["9.1"][-1]; d = V["diff"]["logloss_91_90"]; T = {(t["confronto"], t["misura"]): t for t in V["test"]}
ph = lambda a, k: (lambda v: "meno di 0,001" if v < .001 else nu(v, 3))(T[(f"9.1 contro {a}", k)]["p_holm"])

page("metodo.html", "Come funziona, Politometro", "Il metodo del Politometro 9: domande adattive, pesi, 60 versioni del modello, validazione statistica e limiti.", t("Come funziona, e dove sbaglia", f"""
<p style="font-size:20px">Il Politometro stima la tua posizione su otto temi e la confronta con quella di 12 partiti. Non sa per chi voterai: nel voto contano anche leader, fiducia e abitudini, che qui non misuriamo.</p>
<h2>Il calcolo in sei passi</h2>
<ol class="passi">
<li><b>Ogni domanda ha un peso.</b> Una frase che divide bene le persone conta più di una su cui quasi tutti sono d’accordo.</li>
<li><b>I temi si aiutano fra loro.</b> Chi è netto sull’immigrazione spesso lo è anche sull’ordine pubblico. Il modello usa questo legame, con prudenza.</li>
<li><b>Il “sì” facile viene tolto.</b> Alcuni si dicono d’accordo con tutto. In ogni tema metà delle frasi tira da una parte e metà dall’altra, così questa tendenza si misura e si elimina.</li>
<li><b>La domanda dopo dipende da te.</b> Il test sceglie quella che riduce di più l’incertezza, soprattutto dove si dividono i partiti ancora in gioco.</li>
<li><b>I temi pesano in modo diverso per ogni partito.</b> Se un partito mette un tema al centro, i suoi elettori su quel tema si somigliano di più. L’importanza va da 0 a 10 e viene dai politologi: per la Lega l’immigrazione vale 9,7, per +Europa l’Europa vale 9,4.</li>
<li><b>Il calcolo si ripete 60 volte.</b> I pesi delle domande sono ipotesi. Ne proviamo 60 combinazioni plausibili e facciamo la media, così il margine comprende anche i nostri possibili errori.</li></ol>
<h2>La formula</h2>
<div class="formula">P(risposta ≥ k) = (1 − ε) · σ(a·θ + s − d<sub>k</sub>) + caso<br>affinità(partito) = media su 60 versioni di P(partito | risposte)</div>
<p>θ sono le tue otto posizioni, <i>a</i> il peso della domanda, <i>s</i> la tendenza a dire sì, <i>d</i> la soglia di ogni risposta, ε la quota di risposte date a caso (fra 1% e 10%). In termini tecnici: modello di risposta graduata multidimensionale, stima bayesiana con approssimazione di Laplace, media fra modelli. Una quota fra 5% e 30% degli elettori di ogni partito è trattata come “non ideologica”: ha idee da elettore qualunque.</p>
<h2>I partiti</h2>
<p>Per FdI, PD, M5S, Lega, Forza Italia, AVS, Azione e +Europa usiamo la <a href="https://www.chesdata.eu">Chapel Hill Expert Survey 2024</a>: fino a 15 politologi per l’Italia. Su quasi tutte le domande il loro giudizio medio è molto affidabile (indice fra 0,92 e 0,99). Fanno eccezione “popolo contro élite” (0,58) e “cambiamento climatico” (0,62): lì abbiamo allargato il margine. Per AVS facciamo la media fra Sinistra Italiana ed Europa Verde.</p>
<p>Futuro Nazionale è nato nel 2026, dopo quell’indagine. Lo abbiamo collocato noi leggendo il suo programma, come Italia Viva, Noi Moderati e Partito Liberaldemocratico. Per questi quattro il margine è più largo e l’importanza dei temi non è misurata. Anche “Difesa ed esteri” è una nostra codifica per tutti.</p>
<h2>Prova 1: elettori veri</h2>
<p>{V["n"]:,} persone intervistate prima del voto del 2022, che avevano detto per chi volevano votare. Il metodo doveva indovinare il partito fra otto liste. La linea è il margine al 95%.</p>
{forest([("A caso", "Caso"), ("Politometro 8", "V8"), ("Politometro 9.0", "9.0"), ("Politometro 9.1", "9.1"), ("Semplice distanza", "Distanza a blocchi"), ("9.1 con i sondaggi", "9.1 + sondaggi")])}
<div class="scorre"><table><thead><tr><th>Metodo</th><th>Primo posto giusto</th><th>Nei primi tre</th><th>Media fra partiti</th><th>Log-loss</th><th>Errore di calibrazione</th></tr></thead><tbody>
{row("A caso", "Caso")}{row("Sempre il più votato", "Sempre il più votato")}{row("Semplice distanza", "Distanza a blocchi")}{row("Politometro 8", "V8")}{row("Politometro 9.0", "9.0")}{row("Politometro 9.1", "9.1")}{row("9.1 con i sondaggi", "9.1 + sondaggi")}</tbody></table></div>
<small>Log-loss ed errore di calibrazione: più bassi è meglio. L’errore di calibrazione è in punti, con ogni partito contato allo stesso modo: con i sondaggi sale perché i partiti piccoli vengono penalizzati. Un modello addestrato su quegli stessi elettori arriva al 42% di primi posti: è circa il massimo possibile con quelle domande.</small>
<h3>Cosa dice questa prova</h3>
<ul><li><b>La 9.1 batte la V8</b> sul primo posto e sui primi tre (p corretto: {ph("V8", "ok")} e {ph("V8", "ok3")}).</li>
<li><b>È più onesta della 9.0.</b> La log-loss scende di {nu(-d[0])} (margine al 95%: da {nu(-d[2])} a {nu(-d[1])}). Sul primo posto invece le due sono pari.</li>
<li><b>Sul primo posto perde contro una semplice distanza</b> fra risposte e partiti: {pc(M["9.1"]["primo"][0])} contro {pc(M["Distanza a blocchi"]["primo"][0])} (p corretto: {ph("Distanza a blocchi", "ok")}). Sui primi tre la differenza non è significativa. Un modello più complesso, qui, non indovina di più.</li>
<li><b>È ancora troppo sicura quando dà punteggi alti.</b> Con circa {100 * hi["detta"]:.0f} punti al primo partito, era quello giusto {100 * hi["reale"]:.0f} volte su 100.</li>
<li><b>Dire sempre il partito più votato</b> azzecca il {pc(M["Sempre il più votato"]["primo"][0])} dei primi posti, quasi quanto la 9.1.</li></ul>
<p>Perché non l’abbiamo corretta per vincere? Perché ritoccare il metodo sugli stessi dati della prova darebbe un bel numero e nessuna garanzia. <a href="https://github.com/Piccio2006/politometro-v9/blob/main/docs/protocollo-9.1.md">Regole e misure</a> sono state pubblicate prima di vedere i risultati.</p>
<p><b>Limiti.</b> L’indagine conteneva solo domande su immigrazione, Europa e istituzioni: gli altri cinque temi non sono ancora verificati su elettori reali. Le frasi non sono le nostre. Gli stessi dati erano già serviti a verificare la 9.0.</p>
<h2>Prova 2: persone simulate</h2>
<p>Mille persone virtuali per scenario, 28 domande a testa. Qui la posizione vera si conosce, quindi si può controllare se il margine è giusto: quello dell’80% dovrebbe contenere il valore vero 80 volte su 100.</p>
<div class="scorre"><table><thead><tr><th>Scenario e versione</th><th>Correlazione col vero</th><th>Margine dell’80%: contiene il vero</th><th>Log-loss</th><th>Primo posto giusto</th></tr></thead><tbody>
{simrow("Pesi incerti, 9.0", "incerto", "9.0")}{simrow("Pesi incerti, 9.1", "incerto", "9.1")}{simrow("Condizioni pessime, 9.0", "ostile", "9.0")}{simrow("Condizioni pessime, 9.1", "ostile", "9.1")}</tbody></table></div>
<p>Se le nostre ipotesi sono ragionevoli, i margini della 9.1 sono corretti. Se le domande funzionassero molto peggio del previsto, sarebbero ancora troppo stretti. Il primo scenario usa le stesse ipotesi del modello, quindi lo favorisce.</p>
<h2>Prova 3: il calcolo</h2>
<p>Per essere veloce il test usa un’approssimazione. L’abbiamo confrontata con un calcolo quasi esatto su {SIM["numerico"]["persone"]} persone simulate: lo scarto medio è il {nu(100 * SIM["numerico"]["scarto_media_in_sd"], 1)}% del margine d’errore.</p>
<h2>Cosa resta da migliorare</h2>
<ul><li>Il peso di ogni domanda è una nostra stima iniziale. Solo risposte reali possono correggerlo.</li><li>Ideologie e personaggi dell’Atlante li abbiamo collocati noi: sono accostamenti per gioco, non misure. I partiti europei usano la stessa indagine e la stessa formula di quelli italiani, ma senza il tema “Difesa ed esteri”.</li><li>I partiti non hanno compilato il questionario.</li></ul>
<h2>Fonti</h2>
<ul><li>Chapel Hill Expert Survey 2024, chesdata.eu.</li><li>Adattato da ITANES 2022 (Vezzoni e altri, 2023), Release 01, <a href="https://doi.org/10.13130/RD_UNIMI/JV77WR">doi.org/10.13130/RD_UNIMI/JV77WR</a>, usato solo per la verifica e senza scopo di lucro. I dati individuali non sono pubblicati né distribuiti qui.</li><li>Samejima (1969), modello di risposta graduata.</li><li><a href="https://arxiv.org/html/2404.01872v1">Studio sui questionari adattivi per Smartvote</a> (2024).</li><li><a href="https://www.tomlouwerse.nl/publication/2014-louwerse-rosema-actapolitica/">Louwerse e Rosema</a> (2014), su come il metodo di calcolo cambia il consiglio di voto.</li><li>Legge 9 ottobre 2026, n. 180, per la stima dei seggi.</li></ul>""".replace("1,722", "1.722")))

page("privacy.html", "Privacy, Politometro", "Quali dati usa il Politometro: le risposte restano sul tuo dispositivo.", t("Privacy", """
<p style="font-size:20px">Le tue risposte restano su questo dispositivo. Il calcolo avviene nel tuo browser e non ci arriva nulla.</p>
<h2>Sul tuo dispositivo</h2><p>Il browser conserva le risposte per farti riprendere il test. Chi usa lo stesso browser può vederle. Le cancelli con il pulsante in fondo al risultato, oppure svuotando i dati del sito.</p>
<h2>Cosa non c’è</h2><p>Nessun cookie, nessuna pubblicità, nessuno strumento di statistica, nessun carattere o programma caricato da altri siti.</p>
<h2>Chi ospita il sito</h2><p>Il sito è su GitHub Pages. Come ogni fornitore, GitHub può registrare dati tecnici come l’indirizzo IP per sicurezza. Vede quali pagine apri, non le tue risposte. <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">Informativa di GitHub</a>.</p>
<h2>Invio volontario delle risposte</h2><p>Oggi non è attivo. Se lo attiveremo, sarà sempre facoltativo e questa pagina indicherà prima chi è il titolare dei dati, come contattarlo, per quanto tempo li conserva e come cancellarli.</p>
<h2>Immagine da condividere</h2><p>Viene creata sul tuo dispositivo. Contiene le tue posizioni politiche: decidi tu se e a chi mandarla.</p>"""))

page("atlante.html", "Atlante delle ideologie, Politometro", "Ideologie famose e sconosciute, personaggi storici e partiti esteri sugli otto temi del Politometro, con una mappa 3D.", """<div class="fascia rosa"><div class="blocco"><h1 style="font-size:clamp(34px,5.4vw,60px)">L’Atlante</h1><p style="font-size:20px" id="conta"></p><p id="tuo"></p><div class="mappa3d" id="tre-d"></div></div></div>
<div class="fascia"><div class="blocco"><div class="cerca"><h2>Tutte le voci</h2><label><span class="nascosto">Cerca</span><input type="search" id="cerca" placeholder="Cerca una voce" autocomplete="off"></label><div class="chips" id="tipi"></div></div><p id="nota"></p><div class="gruppi" id="elenco"></div><small><a href="crediti.html">Autori e licenze delle immagini</a></small></div></div>
""")
p = R / "atlante.html"; p.write_text(p.read_text().replace("</body>", '<script type="module" src="js/atlante-pagina.js"></script>\n</body>'))

RT = json.loads("{" + re.search(r"RITRATTI = \{(.*?),?\n\};", (R / "js/ritratti.js").read_text(), re.S).group(1) + "}")
import html as H
righe = "".join(f'<tr><td>{H.escape(n)}</td><td>{H.escape(a)}</td><td>' + (f'<a href="{H.escape(u)}">{H.escape(l)}</a>' if u else H.escape(l)) + f'</td><td><a href="{H.escape(p)}">Originale</a></td></tr>' for n, (_, a, l, u, p) in RT.items())
page("crediti.html", "Autori delle immagini, Politometro", "Autori e licenze dei ritratti usati nell’Atlante del Politometro.", t("Autori delle immagini", f"""<p>I ritratti vengono da Wikimedia Commons. Li abbiamo ritagliati sul volto e rimpiccioliti. Le versioni ritagliate restano sotto la stessa licenza dell’originale. Gli autori non hanno alcun legame con il Politometro.</p><div class="scorre crediti"><table><thead><tr><th>Personaggio</th><th>Autore</th><th>Licenza</th><th>Fonte</th></tr></thead><tbody>{righe}</tbody></table></div>"""))
