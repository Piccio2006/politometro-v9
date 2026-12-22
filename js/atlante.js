/**
 * Atlante: ideologie, personaggi e partiti esteri sugli stessi 8 temi del test.
 * Ordine: ECO, DIR, SIC, IMM, EUR, AMB, EST, IST. Scala da -2 a +2. "-" = tema senza senso o non misurato.
 * Ideologie e personaggi sono tipi ideali scritti da noi, non dati. I partiti europei vengono da CHES 2024 (europa.js).
 */
import { EUROPEI } from './europa.js';
import { closeness, PARTY_SHRINK } from './engine.js';

const parse = (tipo, testo) => testo.trim().split('\n').map((r) => {
  const [name, gruppo, pos, info, quando] = r.split('|');
  return { tipo, name, gruppo, pos: pos.split(' ').map((v) => (v === '-' ? null : +v)), info, quando: quando || '' };
});

export const IDEOLOGIE = parse('ideologia', `
Socialdemocrazia|Sinistra|-1 -1 -.5 -.8 -1.2 -.8 .3 -.6|Accetta il mercato, ma lo corregge con tasse progressive, sindacati forti e servizi pubblici per tutti.
Socialismo democratico|Sinistra|-1.7 -1.2 -.9 -1.2 -.4 -1.1 -1.1 .2|Vuole superare il capitalismo con le elezioni e le riforme, non con la rivoluzione.
Liberalsocialismo|Sinistra|-.8 -1.2 -1.1 -.8 -1.5 -.5 .3 -.7|Unisce libertà individuali e giustizia sociale. In Italia è la strada di Carlo Rosselli e Guido Calogero.
Azionismo|Sinistra|-.7 -1.3 -.9 -.7 -1.7 -.3 .5 -.3|L’eredità del Partito d’Azione: laicità, repubblica, riforme profonde e rigore morale.
Terza via|Sinistra|.3 -.9 .1 -.3 -1.3 -.4 1.1 -1|Sinistra che si fida del mercato e punta su scuola, lavoro e merito. Blair e Clinton ne sono i volti.
Populismo di sinistra|Sinistra|-1.4 -.6 -.3 -.3 .6 -.8 -1.4 1.4|Mette il popolo contro l’oligarchia economica. Il suo teorico più citato è Ernesto Laclau.
Sinistra conservatrice|Sinistra|-1.3 .7 .5 1.1 1.1 .3 -1.2 1.1|Molto Stato in economia, prudenza su immigrazione e diritti civili. In Germania la rappresenta Sahra Wagenknecht.
Laburismo cristiano|Sinistra|-1.1 .3 -.2 -.6 -.9 -.5 -.6 -.3|Diritti dei lavoratori letti attraverso la dottrina sociale della Chiesa.
Marxismo-leninismo|Comunismo|-2 -.2 1.5 -.7 1 .5 -1 1.2|Un partito guida la rivoluzione e poi lo Stato, che possiede i mezzi di produzione.
Trotskismo|Comunismo|-2 -1.4 -.1 -1.8 .1 -.6 -1.5 1.4|Rivoluzione permanente e internazionale, contro la burocrazia dello Stato sovietico.
Bordighismo|Comunismo|-2 -.7 .6 -1.5 .7 0 -1.8 1.3|Corrente italiana nata con Amadeo Bordiga: rifiuta il voto, i fronti comuni e ogni compromesso.
Consiliarismo|Comunismo|-2 -1.3 -1.3 -1.5 .2 -.3 -1.7 1.6|Il potere va ai consigli eletti nelle fabbriche, non a un partito. Lo teorizzò Anton Pannekoek.
Luxemburghismo|Comunismo|-1.9 -1.4 -.9 -1.7 -.2 -.4 -1.8 1.1|Rivoluzione dal basso, con libertà di dissenso. Prende il nome da Rosa Luxemburg.
Operaismo|Comunismo|-1.9 -1.1 -.9 -1.2 .2 -.4 -1.6 1.4|Nato in Italia negli anni Sessanta con Panzieri e Tronti: le lotte operaie muovono la storia.
Eurocomunismo|Comunismo|-1.6 -.6 -.4 -.9 -.8 -.6 -.6 -.4|Comunismo dentro la democrazia e lontano da Mosca, come nel PCI di Berlinguer.
Maoismo|Comunismo|-2 -.3 1.7 -.4 1.3 .6 -.8 1.7|La rivoluzione parte dai contadini e la mobilitazione di massa non finisce mai.
Anarco-comunismo|Anarchismo|-2 -1.8 -2 -2 .6 -1.1 -1.9 1.7|Niente Stato, niente proprietà privata, niente salario. Ne scrissero Kropotkin e Malatesta.
Anarcosindacalismo|Anarchismo|-1.9 -1.5 -1.8 -1.7 .5 -.6 -1.8 1.6|Il sindacato fa lo sciopero generale oggi e organizza la società domani.
Mutualismo|Anarchismo|-.6 -1.2 -1.8 -1.2 .4 -.6 -1.4 1|Mercato sì, capitalismo no: cooperative, credito gratuito e scambio alla pari. Viene da Proudhon.
Anarco-individualismo|Anarchismo|.7 -1.8 -2 -1 .8 -.2 -1.4 1.3|L’individuo prima di tutto, contro Stato, Chiesa e morale comune. Il suo autore è Max Stirner.
Municipalismo libertario|Anarchismo|-1.4 -1.5 -1.7 -1.6 .2 -1.8 -1.4 1.3|Assemblee di quartiere federate fra loro. L’idea è di Murray Bookchin e ha ispirato il Rojava curdo.
Anarco-primitivismo|Anarchismo|-1.2 -.6 -1.8 -1 1.2 -2 -1.7 1.7|Il problema è la civiltà stessa: agricoltura, industria e tecnologia. Il nome più noto è John Zerzan.
Anarco-capitalismo|Anarchismo|2 -.8 -1.9 -.1 1.4 1.4 -1 1.5|Anche polizia e tribunali diventano servizi privati. Lo ha elaborato Murray Rothbard.
Agorismo|Anarchismo|1.7 -1.5 -2 -1.2 1.2 .6 -1.6 1.7|Lo Stato si svuota spostando gli scambi fuori dal suo controllo. L’autore è Samuel Konkin.
Ecologismo|Ecologia|-1.1 -1.4 -1.1 -1.3 -1 -1.9 -.9 -.2|Clima e natura vengono prima della crescita, con pace e partecipazione dal basso.
Ecosocialismo|Ecologia|-1.8 -1.4 -.9 -1.5 -.2 -2 -1.5 .7|La crisi del clima nasce dal profitto, quindi serve un’economia pianificata.
Ecologia profonda|Ecologia|-.9 -.6 -.8 -.5 .2 -2 -1.5 .5|La natura ha valore in sé, non perché serve agli esseri umani. Il fondatore è Arne Næss.
Decrescita|Ecologia|-1.4 -.8 -.9 -.8 .5 -2 -1.6 .8|Produrre e consumare meno per vivere meglio. In Italia si legge soprattutto Serge Latouche.
Ecomodernismo|Ecologia|.5 -.9 -.1 -.4 -.8 -.8 .7 -1|Nucleare, città dense e tecnologia per salvare il clima senza rinunciare al benessere.
Conservatorismo verde|Ecologia|.2 .9 .4 .7 .2 -1.3 .3 -.2|Difende il paesaggio come si difende una tradizione. Lo ha spiegato Roger Scruton.
Liberalismo classico|Liberalismo|1.4 -.8 -.9 -.3 -.7 .4 1 -.9|Stato limitato, mercato libero, diritti uguali davanti alla legge.
Liberalismo sociale|Liberalismo|-.2 -1.4 -1 -.9 -1.5 -.7 .9 -1|La libertà ha bisogno di scuola, salute e reddito. Il riferimento storico è William Beveridge.
Neoliberismo|Liberalismo|1.8 -.3 .1 -.5 -1 .8 1.2 -1.3|Privatizzazioni, concorrenza e conti in ordine. Quasi nessuno usa questa parola per definirsi.
Ordoliberalismo|Liberalismo|.8 .1 .2 0 -1.2 .1 .8 -1.5|Lo Stato fissa regole severe perché il mercato resti libero. È alla base del modello tedesco.
Libertarismo|Liberalismo|1.8 -1.2 -1.7 -.2 .6 .9 -.6 .6|Meno Stato possibile, sia in economia sia nella vita privata.
Minarchismo|Liberalismo|1.9 -1 -1.3 .1 .7 1 .2 .3|Lo Stato fa solo polizia, tribunali e difesa. È lo “Stato minimo” di Robert Nozick.
Oggettivismo|Liberalismo|2 -1.4 -1.2 -.2 .7 1.6 .8 -.2|L’egoismo razionale come virtù. È la filosofia di Ayn Rand.
Radicalismo liberale|Liberalismo|.6 -1.9 -1.8 -1 -1.5 -.5 .4 .5|Libertà civili, laicità, garantismo e referendum. In Italia è la storia dei Radicali.
Georgismo|Liberalismo|.2 -.6 -.7 -.4 -.2 -.7 -.2 .3|Una sola grande tassa, quella sulla terra. Prende il nome da Henry George.
Federalismo europeo|Centro|-.3 -.9 -.6 -.8 -2 -.8 .9 -.9|Gli Stati nazionali cedono potere a una vera federazione. Il manifesto è quello di Ventotene.
Repubblicanesimo civico|Centro|-.5 -.7 -.2 -.3 -.7 -.4 .3 -.5|Essere liberi vuol dire non dipendere dall’arbitrio di nessuno. Chiede doveri, oltre che diritti.
Centrismo pragmatico|Centro|.1 -.1 .1 0 -.7 0 .6 -.8|Decide caso per caso e diffida delle soluzioni nette.
Tecnocrazia|Centro|.6 -.4 .5 -.1 -1.4 -.1 .8 -1.9|Le scelte difficili spettano agli esperti, non a chi cerca voti.
Comunitarismo|Centro|-.6 .7 .3 .3 0 -.5 0 .1|La persona nasce dentro legami e comunità, che vanno protetti da Stato e mercato.
Federalismo autonomista|Centro|.5 .2 0 .5 .1 .1 .1 .6|Più poteri e più tasse trattenute sul territorio. In Italia viene da Carlo Cattaneo, poi dalle leghe regionali.
Meridionalismo|Centro|-.9 -.2 0 -.4 -.6 -.3 0 .1|La questione del Sud è la questione dell’Italia. Lo dissero Salvemini, Dorso e Gramsci.
Democrazia diretta digitale|Centro|-.5 -.7 -.3 0 .3 -.8 -.8 1.7|I cittadini votano online le leggi, senza delega ai partiti.
Qualunquismo|Centro|.9 .4 -.2 .4 .4 .4 -.1 1.6|“Non ci rompete le scatole”: lo Stato amministri e lasci stare la gente. Nasce con Guglielmo Giannini nel 1944.
Cristianodemocrazia|Cattolicesimo politico|-.1 .8 .2 .1 -1.3 0 1 -1|Mercato con solidarietà, famiglia, corpi intermedi ed Europa unita.
Cristianesimo sociale|Cattolicesimo politico|-.6 1 .1 -.4 -.8 -.3 0 -.3|Vicino ai poveri in economia, tradizionale sulla famiglia.
Dossettismo|Cattolicesimo politico|-1.2 .4 0 -.5 -.5 -.3 -.9 -.4|La sinistra della DC alla Costituente: Stato attivo, riforme e dubbi sulla NATO.
Distributismo|Cattolicesimo politico|-.5 1.2 -.3 .2 .6 -.7 -.5 .6|La proprietà va divisa fra tante famiglie e botteghe. Lo proposero Chesterton e Belloc.
Teologia della liberazione|Cattolicesimo politico|-1.6 -.1 -1.1 -1.5 -.2 -1.1 -1.7 .9|Il Vangelo letto dalla parte degli oppressi, nato in America Latina con Gustavo Gutiérrez.
Integralismo cattolico|Cattolicesimo politico|-.3 2 1.3 .6 1 0 0 -.2|La legge dello Stato deve seguire quella della Chiesa.
Conservatorismo liberale|Destra|1 .6 .7 .6 -.5 .6 1.1 -.5|Mercato, istituzioni stabili e cambiamenti lenti.
Destra storica|Destra|1 .1 .5 - - - .4 -1.4|Il liberalismo dell’Italia appena unita: conti in pareggio, Stato laico, governo dei notabili.
Neoconservatorismo|Destra|.9 .7 1 .1 .3 .7 2 -.4|Esportare la democrazia, anche con la forza. È stata la linea degli Stati Uniti dopo il 2001.
Paleoconservatorismo|Destra|.7 1.6 .7 1.7 1.3 .7 -1.1 1|Tradizione, frontiere chiuse e nessuna guerra lontana. Il nome più noto è Pat Buchanan.
Conservatorismo nazionale|Destra|.6 1.4 1.4 1.5 .7 .8 .6 .5|Nazione, famiglia e ordine, dentro le alleanze occidentali.
Destra sociale|Destra|-.7 1.3 1.4 1.3 .8 .3 0 .6|Identità nazionale e Stato che protegge i lavoratori. In Italia è una corrente nata nel MSI.
Gaullismo|Destra|-.2 .6 1.1 .5 .8 .4 .5 .3|Presidente forte, Stato in economia, Francia indipendente dalle due superpotenze.
Libertarismo conservatore|Destra|1.8 1.1 -.2 1.1 1.2 1.2 -.4 1|Meno Stato e più tradizione. Si ispira a Hans-Hermann Hoppe.
Monarchismo tradizionale|Destra|0 1.7 1.2 .6 .9 .1 .3 -1.2|Il re sopra i partiti, garante di continuità e fede. In Spagna è il carlismo.
Sovranismo sociale|Destra radicale|-1 .9 .9 1.3 1.6 .3 -1.2 1.5|Fuori dai vincoli europei per tornare a spendere e proteggere.
Nazional-populismo|Destra radicale|.2 1.2 1.4 1.8 1.5 1 -.2 1.6|Il popolo contro le élite e contro l’immigrazione.
Destra radicale|Destra radicale|.5 1.8 1.8 1.9 1.7 1.3 -.3 1.3|Identità esclusiva, ordine duro e rottura con l’Europa.
Nuova destra|Destra radicale|-.3 1 .8 1.7 .3 -.5 -1.2 .7|Ogni popolo a casa propria, contro il mercato globale e gli Stati Uniti. L’autore è Alain de Benoist.
Tradizionalismo evoliano|Destra radicale|-.3 1.8 1.8 1.5 .5 -.4 -.5 -1.4|Gerarchia, spirito e rifiuto del mondo moderno, secondo Julius Evola.
Neoreazione|Destra radicale|1.5 1.3 1.9 1.4 1.3 1 .2 -1.7|La democrazia è un errore: meglio uno Stato gestito come un’azienda. L’autore è Curtis Yarvin.
Eurasiatismo|Destra radicale|-.8 1.7 1.7 .9 1.6 .8 -1.6 .9|Un blocco guidato dalla Russia contro l’Occidente. Il suo ideologo è Aleksandr Dugin.
Peronismo|Sincretiche|-1.2 .3 1.1 .1 1.1 .6 -.7 1.3|Giustizia sociale, nazione e un capo amato dal popolo. In Argentina ha avuto ali di destra e di sinistra.
Kemalismo|Sincretiche|-.6 -.9 1.1 .8 .3 .5 .2 -.9|Repubblica, laicità e modernizzazione dall’alto, da Atatürk.
Sindacalismo rivoluzionario|Sincretiche|-1.5 -.4 .1 -.3 .6 .3 0 1.8|Lo sciopero generale come mito. Dalle idee di Georges Sorel presero sia la sinistra sia il fascismo.
Nazional-bolscevismo|Sincretiche|-1.8 1 1.9 1.3 1.8 .8 -1.2 1.5|Economia comunista e nazionalismo estremo.
Socialismo di mercato|Sincretiche|-1 -.7 -.3 -.6 -.4 -.4 -.6 0|Le imprese competono, ma sono dei lavoratori o dello Stato.
Confucianesimo politico|Sincretiche|0 1 1.2 .4 .7 .2 -.1 -1.9|Governano i più preparati e virtuosi, non i più votati. In Cina lo sostiene Jiang Qing.
Transumanesimo politico|Tecnologia|.6 -1.8 -.8 -.8 -.7 .6 .1 -.8|La tecnica può e deve superare i limiti del corpo umano.
Accelerazionismo di sinistra|Tecnologia|-1.5 -1.6 -.3 -1.4 -.8 -.3 -.8 -.4|Automatizzare tutto, lavorare meno, dividere i benefici. Lo propongono Srnicek e Williams.
Accelerazionismo tecnologico|Tecnologia|1.6 -.6 -.3 -.2 .4 1.6 .6 .1|Più tecnologia, più in fretta, senza freni. Sui social si firma e/acc.
Tecno-autoritarismo|Tecnologia|.3 .4 1.9 .8 .7 .7 .5 -1.5|Dati, sorveglianza e algoritmi per governare in modo efficiente.
Cripto-anarchia|Tecnologia|1.5 -1.4 -2 -.7 1 .8 -1 1.5|Crittografia e monete digitali per sottrarsi al controllo degli Stati.
Fascismo|Regimi|-.2 1.6 2 1.5 1.8 .9 .8 1.2|Dittatura, culto del capo e guerra. In Italia portò leggi razziali e disastro. È qui per capirlo, non come risultato.
Nazismo|Regimi|-.3 1.8 2 2 2 .3 1.2 1.4|Razzismo di Stato, guerra di conquista e sterminio di sei milioni di ebrei. È qui per capirlo, non come risultato.
Stalinismo|Regimi|-2 .9 2 .4 1.6 1.4 .6 .5|Terrore, campi di lavoro e carestie in nome del socialismo. È qui per capirlo, non come risultato.
`);

export const PERSONAGGI = parse('personaggio', `
Enrico Berlinguer|Italia repubblicana|-1.6 -.6 -.4 - -.8 - -.7 -.4|Segretario del PCI, cercò il compromesso storico e si allontanò da Mosca.|1922-1984
Aldo Moro|Italia repubblicana|-.5 .7 -.2 - -1.2 - .5 -1.2|Presidente della DC, aprì al PSI e poi al PCI. Fu ucciso dalle Brigate Rosse.|1916-1978
Alcide De Gasperi|Italia repubblicana|.1 .9 .2 - -1.6 - 1.2 -1.1|Guidò la ricostruzione, scelse la NATO e l’Europa.|1881-1954
Altiero Spinelli|Italia repubblicana|-.7 -.9 -.8 - -2 - .3 -.8|Scrisse con altri il Manifesto di Ventotene per un’Europa federale.|1907-1986
Luigi Einaudi|Italia repubblicana|1.4 .1 -.7 - -1.3 - .9 -1.2|Economista liberale e presidente della Repubblica.|1874-1961
Marco Pannella|Italia repubblicana|.7 -1.9 -1.8 -1 -1.5 - .4 .7|Leader radicale: divorzio, aborto, carceri, digiuni e referendum.|1930-2016
Bettino Craxi|Italia repubblicana|0 -.4 .5 - -.7 - .6 -.4|Portò il PSI al governo. Finì travolto da Tangentopoli.|1934-2000
Sandro Pertini|Italia repubblicana|-1.2 -.8 -.7 - -.9 - -.8 .1|Partigiano socialista e presidente molto amato.|1896-1990
Tina Anselmi|Italia repubblicana|-.8 0 -.4 - -1 - .1 -.7|Prima donna ministra. Firmò la legge sul servizio sanitario nazionale.|1927-2016
Giorgio Almirante|Italia repubblicana|0 1.6 1.8 - .4 - 1 .7|Guidò il MSI. Da giovane aveva scritto per la rivista razzista “La difesa della razza”.|1914-1988
Giulio Andreotti|Italia repubblicana|0 .8 .5 - -1 - .6 -1.3|Sette volte presidente del Consiglio, simbolo del potere democristiano.|1919-2013
Palmiro Togliatti|Italia repubblicana|-1.7 0 .6 - .4 - -1 -.5|Guidò il PCI nella Costituente, fedele a Mosca.|1893-1964
Pietro Nenni|Italia repubblicana|-1.4 -.7 -.4 - -.6 - -.4 0|Capo storico dei socialisti, portò il PSI nel centrosinistra.|1891-1980
Ugo La Malfa|Italia repubblicana|.2 -.6 .1 - -1.5 - 1.1 -1.4|Repubblicano, voleva riforme e conti in ordine.|1903-1979
Giorgio La Pira|Italia repubblicana|-1.2 .7 -.6 -.9 -.8 - -1.5 -.1|Sindaco di Firenze, cattolico, pacifista, dalla parte dei poveri.|1904-1977
Adriano Olivetti|Italia repubblicana|-.6 -.6 -.9 - -.8 -.7 -.4 -.3|Industriale: la fabbrica al servizio della comunità.|1901-1960
Nilde Iotti|Italia repubblicana|-1.4 -.9 -.4 - -.7 - -.6 -.8|Costituente comunista e prima donna presidente della Camera.|1920-1999
Norberto Bobbio|Italia repubblicana|-.7 -.9 -1.1 - -1.1 - .1 -.9|Filosofo del diritto: libertà e uguaglianza insieme.|1909-2004
Gianfranco Miglio|Italia repubblicana|1 .5 .8 .9 .2 - .1 .5|Giurista, padre dell’idea di un’Italia divisa in macroregioni.|1918-2001
Silvio Berlusconi|Italia repubblicana|1.3 .4 .5 .7 -.2 .7 .3 .9|Imprenditore, fondò Forza Italia e fu quattro volte capo del governo.|1936-2023
Antonio Gramsci|Italia fra Ottocento e fascismo|-1.9 -.8 0 - -.3 - -1 .9|Fondò il PCd’I e spiegò l’egemonia culturale dal carcere fascista.|1891-1937
Filippo Turati|Italia fra Ottocento e fascismo|-1.3 -.8 -.8 - -.5 - -1.2 -.3|Padre del socialismo riformista italiano.|1857-1932
Giacomo Matteotti|Italia fra Ottocento e fascismo|-1.3 -.7 -1.1 - -.9 - -1.3 -.2|Socialista riformista, denunciò i brogli e fu ucciso dai fascisti.|1885-1924
Carlo Rosselli|Italia fra Ottocento e fascismo|-.9 -1.1 -1.1 - -1.2 - .2 .1|Fondò Giustizia e Libertà e scrisse “Socialismo liberale”.|1899-1937
Piero Gobetti|Italia fra Ottocento e fascismo|.2 -1.2 -1.2 - -.7 - 0 .6|Liberale rivoluzionario, vedeva negli operai la nuova libertà.|1901-1926
Luigi Sturzo|Italia fra Ottocento e fascismo|.5 .9 -.7 - -.9 - .1 -.4|Sacerdote, fondò il Partito Popolare. Voleva autonomie e meno Stato.|1871-1959
Giovanni Giolitti|Italia fra Ottocento e fascismo|.1 0 .2 - - - -.3 -1.3|Governò mediando fra liberali e movimento operaio.|1842-1928
Errico Malatesta|Italia fra Ottocento e fascismo|-2 -1.7 -2 - - - -1.9 1.7|Il più noto anarchico italiano.|1853-1932
Benedetto Croce|Italia fra Ottocento e fascismo|.6 .3 -.5 - -.7 - .2 -1.3|Filosofo liberale, scrisse il manifesto degli intellettuali antifascisti.|1866-1952
Gaetano Salvemini|Italia fra Ottocento e fascismo|-.6 -.9 -.9 - -.8 - .1 .4|Storico, difese il Sud e il suffragio universale.|1873-1957
Giuseppe Mazzini|Risorgimento|-.6 .1 -.6 - -.9 - .2 .9|Repubblica, popolo e doveri. Sognava anche una Giovine Europa.|1805-1872
Giuseppe Garibaldi|Risorgimento|-.8 -1 0 - -.7 - .4 1.2|Combatté per l’Italia unita e per i popoli dell’America Latina.|1807-1882
Camillo Benso di Cavour|Risorgimento|1.2 -.4 0 - -.4 - .9 -1.3|Liberale e diplomatico, costruì l’unità con le alleanze.|1810-1861
Carlo Cattaneo|Risorgimento|.8 -.8 -1.1 - -1.3 - -.4 .1|Federalista: libertà e autonomia delle città.|1801-1869
Karl Marx|Pensatori|-2 -.9 -.2 - - - - 1.5|Criticò il capitalismo e lo spiegò come lotta fra classi.|1818-1883
Rosa Luxemburg|Pensatori|-1.9 -1.4 -.9 - - - -1.9 1.2|Rivoluzionaria: “la libertà è sempre di chi pensa diversamente”.|1871-1919
John Locke|Pensatori|1.1 -.4 -1.1 - - - - -.6|Diritti naturali, proprietà e governo con il consenso.|1632-1704
Thomas Hobbes|Pensatori|.2 .4 1.9 - - - - -1.4|Senza un sovrano forte c’è la guerra di tutti contro tutti.|1588-1679
Jean-Jacques Rousseau|Pensatori|-.9 0 .2 - - - - 1.6|La sovranità è del popolo e non si può delegare.|1712-1778
Niccolò Machiavelli|Pensatori|- -.4 .8 - - - 1 .2|Studiò il potere com’è, non come dovrebbe essere.|1469-1527
John Stuart Mill|Pensatori|.3 -1.6 -1.4 - - - - -.9|La libertà finisce dove comincia il danno agli altri. Difese il voto alle donne.|1806-1873
Alexis de Tocqueville|Pensatori|.7 .3 -.8 - - - - -.7|Lodò la democrazia americana e avvertì sulla tirannia della maggioranza.|1805-1859
Edmund Burke|Pensatori|.9 1.1 .4 - - - - -1.5|Le istituzioni antiche contengono più saggezza delle teorie nuove.|1729-1797
Platone|Pensatori|-.9 .3 1.5 - - - - -2|Nella Repubblica governano i filosofi.|428-348 a.C.
Aristotele|Pensatori|.2 .9 .3 - - - - -1|La politica migliore sta nel mezzo, con un forte ceto medio. Giustificava la schiavitù.|384-322 a.C.
Hannah Arendt|Pensatori|-.1 -.7 -1.4 -1 -.6 - 0 0|Studiò i totalitarismi e la “banalità del male”.|1906-1975
John Maynard Keynes|Pensatori|-.7 -1 -.3 - -.7 - .1 -1.5|Nelle crisi lo Stato deve spendere per creare lavoro.|1883-1946
Friedrich von Hayek|Pensatori|1.8 .3 -.6 - -.4 - .7 -1.2|Nessun pianificatore sa quanto sanno i prezzi.|1899-1992
Milton Friedman|Pensatori|1.9 -.7 -1 -.2 .5 .8 .5 -.6|Moneta stabile, meno Stato, libertà di scegliere.|1912-2006
Murray Rothbard|Pensatori|2 0 -1.8 .4 1.2 1.3 -1.6 1.5|Fondatore dell’anarco-capitalismo.|1926-1995
John Rawls|Pensatori|-.9 -1.3 -1.1 - - - -.2 -.8|Una società è giusta se la sceglieresti senza sapere chi sarai.|1921-2002
Simone Weil|Pensatori|-1.2 .4 -1 - - - -1 .3|Filosofa e operaia: prima dei diritti vengono gli obblighi.|1909-1943
Pëtr Kropotkin|Pensatori|-2 -1.4 -2 - - -.6 -.9 1.7|Principe e anarchico: anche in natura conta l’aiuto reciproco.|1842-1921
Murray Bookchin|Pensatori|-1.4 -1.5 -1.7 -1.3 - -2 -1.3 1.3|Ecologia sociale e democrazia delle assemblee.|1921-2006
Mary Wollstonecraft|Pensatori|-.3 -1.6 -.9 - - - - .6|Nel 1792 rivendicò i diritti delle donne.|1759-1797
Franklin D. Roosevelt|Leader del mondo|-1 -.4 .4 - - -.7 1.4 .3|Rispose alla crisi del 1929 con il New Deal.|1882-1945
John F. Kennedy|Leader del mondo|-.2 -.6 -.1 -.8 - -.4 1.2 -.6|Diritti civili, corsa allo spazio e guerra fredda.|1917-1963
Winston Churchill|Leader del mondo|.8 .8 .8 - 0 - 1.8 -1|Guidò il Regno Unito contro Hitler. Difese l’impero coloniale.|1874-1965
Margaret Thatcher|Leader del mondo|1.9 .7 1.2 .9 1.1 - 1.7 -.2|Privatizzò e affrontò i sindacati.|1925-2013
Ronald Reagan|Leader del mondo|1.7 1 1 -.2 - 1.1 1.8 .6|Meno tasse, più difesa, linea dura con l’URSS.|1911-2004
Charles de Gaulle|Leader del mondo|-.2 .8 1.2 - .9 - .5 .4|Capo della Francia libera e fondatore della Quinta Repubblica.|1890-1970
Olof Palme|Leader del mondo|-1.5 -1.3 -.9 -1.2 -.2 - -1.3 -.5|Portò il welfare svedese al massimo e criticò le due superpotenze.|1927-1986
Willy Brandt|Leader del mondo|-.9 -.8 -.7 - -1.3 - -.8 -.7|Cancelliere socialdemocratico, aprì il dialogo con l’Est.|1913-1992
Salvador Allende|Leader del mondo|-1.8 -.8 -.5 - - - -.9 .9|Socialista eletto in Cile, rovesciato dal golpe di Pinochet.|1908-1973
Michail Gorbačëv|Leader del mondo|-.6 -.4 -.7 - -.6 -.5 -1.4 -.3|Aprì l’URSS e mise fine alla guerra fredda.|1931-2022
Nelson Mandela|Leader del mondo|-.8 -1.2 -.8 - - - -.5 .3|Dal carcere alla presidenza, contro l’apartheid.|1918-2013
Mahatma Gandhi|Leader del mondo|-.8 .7 -1.4 - - -1.4 -2 1|Nonviolenza e villaggi autosufficienti contro l’impero.|1869-1948
Martin Luther King|Leader del mondo|-1.2 -.6 -1.3 - - - -1.8 .7|Diritti civili, lotta alla povertà e nonviolenza.|1929-1968
Thomas Sankara|Leader del mondo|-1.7 -1.2 .8 - - -1.5 -.9 1.5|Rivoluzionario del Burkina Faso: vaccini, alberi e diritti delle donne. Governò senza elezioni.|1949-1987
Abraham Lincoln|Leader del mondo|.3 -.5 .7 - - - - .2|Tenne unito il Paese e abolì la schiavitù.|1809-1865
Simón Bolívar|Leader del mondo|- -.3 .9 - - - - -.2|Liberò gran parte del Sud America dalla Spagna.|1783-1830
George Washington|Leader del mondo|.7 .4 .5 - - - -.4 -1|Primo presidente degli Stati Uniti, contrario ai partiti e alle alleanze permanenti. Possedeva schiavi.|1732-1799
Thomas Jefferson|Leader del mondo|1 -.5 -1.1 - - - -.6 .8|Scrisse la Dichiarazione d’indipendenza e voleva un governo leggero. Possedeva schiavi.|1743-1826
Otto von Bismarck|Leader del mondo|-.2 1.1 1.5 - - - 1.2 -1.6|Unì la Germania, combatté i socialisti e creò le prime assicurazioni sociali.|1815-1898
Giulio Cesare|Leader del mondo|-.5 - 1.7 - - - 1.8 1.2|Dittatore romano, amato dal popolo e ucciso dai senatori.|100-44 a.C.
Augusto|Leader del mondo|- 1.3 1.7 - - - .8 -.7|Primo imperatore: pace interna, potere personale e leggi sulla famiglia.|63 a.C.-14 d.C.
Elisabetta I|Leader del mondo|- .4 1.3 - - - .8 -1.3|Regina d’Inghilterra per 44 anni, cercò un equilibrio fra le fedi.|1533-1603
Luigi XIV|Leader del mondo|-.7 1.5 2 - - - 1.7 -1.9|Il Re Sole: potere assoluto, guerre e fine della tolleranza per i protestanti.|1638-1715
Pietro il Grande|Leader del mondo|-.4 -.4 2 - - - 1.6 -1.7|Zar che modernizzò la Russia con la forza.|1672-1725
Napoleone Bonaparte|Leader del mondo|.3 .1 1.8 - - - 1.8 -.2|Codice civile, impero e guerre in tutta Europa.|1769-1821
Maximilien Robespierre|Leader del mondo|-.8 -.7 1.4 - - - - 1.8|Virtù e Terrore nella Rivoluzione francese.|1758-1794
Che Guevara|Leader del mondo|-2 -.2 1.4 - - - -.3 1.6|Guerrigliero comunista. A Cuba ordinò esecuzioni sommarie.|1928-1967
Benito Mussolini|Dittatori|-.1 1.5 2 1.4 1.8 - 1 1.2|Fondò il fascismo, cancellò la libertà, varò le leggi razziali e portò l’Italia in guerra.|1883-1945
Adolf Hitler|Dittatori|-.3 1.8 2 2 2 - 1.3 1.4|Dittatore nazista, responsabile della Shoah e della guerra mondiale in Europa.|1889-1945
Vladimir Lenin|Dittatori|-2 -1.2 1.8 - - - -.6 1.4|Guidò la rivoluzione d’ottobre e creò lo Stato a partito unico.|1870-1924
Iosif Stalin|Dittatori|-2 .9 2 .4 1.6 1.4 .6 .5|Milioni di morti fra purghe, gulag e carestie.|1878-1953
Mao Zedong|Dittatori|-2 -.2 1.9 - - 1 .2 1.7|Fondò la Cina comunista. Il Grande balzo provocò decine di milioni di morti.|1893-1976
Francisco Franco|Dittatori|.3 2 2 - 1.1 - .4 -.6|Vinse la guerra civile e governò la Spagna da dittatore fino alla morte.|1892-1975
Augusto Pinochet|Dittatori|1.7 1.4 2 - - .9 .9 -.8|Prese il potere con un golpe: mercato libero, torture e migliaia di uccisi.|1915-2006
Fidel Castro|Dittatori|-2 0 1.8 - - - -.1 1.3|Guidò Cuba per quasi cinquant’anni con un partito unico.|1926-2016
`);

export const ESTERI = [...EUROPEI, ...parse('estero', `
Partito Democratico|Stati Uniti|-.3 -1.4 -.3 -.8 - -.9 .9 -.7|Collocato da noi: negli Stati Uniti l’indagine europea non arriva.
Partito Comunista Cinese|Cina|-.9 .9 2 1.2 - .3 .6 -1.6|Collocato da noi. È un partito unico: non ha rivali da battere alle elezioni.
Partito Repubblicano|Stati Uniti|1.2 1.4 1.4 1.8 - 1.7 .3 1.3|Collocato da noi: negli Stati Uniti l’indagine europea non arriva.
`)];

export const ATLANTE = [...IDEOLOGIE, ...PERSONAGGI, ...ESTERI];
/** Regimi e dittatori si possono esplorare, ma non vengono mai proposti come somiglianza. */
export const SOLO_STUDIO = new Set(['Regimi', 'Dittatori']);

/** Voci ordinate per vicinanza. Servono l'economia e almeno 4 temi: con meno, la vicinanza è un caso. */
export const proponibile = (x) => !SOLO_STUDIO.has(x.gruppo) && x.pos[0] != null && x.pos.filter((v) => v != null).length >= 4;
export function vicini(mean, lista, focus = []) {
  return lista.filter(proponibile)
    .map((x) => ({ x, v: closeness(mean, x.pos.map((p) => (p == null ? null : p * PARTY_SHRINK)), focus) }))
    .sort((a, b) => b.v - a.v);
}
