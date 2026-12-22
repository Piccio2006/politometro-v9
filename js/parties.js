/**
 * Posizioni dei partiti sugli 8 assi (scala latente: -2 e +2 sono gli estremi).
 * fonte 'CHES': media dei giudizi di 8-15 politologi, Chapel Hill Expert Survey 2024
 *   (Rovny et al. 2025), trasformata con (x-5)/2,5.
 * fonte 'redazione': codifica nostra da programmi e dichiarazioni, con margine più largo.
 * L'asse EST è sempre 'redazione': in CHES lo ha valutato un solo esperto per partito.
 */
const p = (id, name, color, coal, fonte, pos, sd, note) => ({ id, name, color, coal, fonte, pos, sd, note });
const C = [0.15, 0.15, 0.2, 0.15, 0.2, 0.25, 0.45, 0.3]; // CHES
const R = [0.4, 0.35, 0.4, 0.35, 0.35, 0.4, 0.5, 0.45];  // redazione

export const PARTIES = [
  //                                                     ECO    DIR    SIC    IMM    EUR    AMB    EST    IST
  p('FdI', "Fratelli d'Italia", '#0b3d91', 'cdx', 'CHES', [0.49, 1.31, 1.53, 1.77, 0.49, 0.60, 0.80, 0.56], C),
  p('PD', 'Partito Democratico', '#e2001a', 'csx', 'CHES', [-0.93, -1.47, -0.73, -1.27, -1.87, -1.00, 0.20, -0.84], C),
  p('M5S', 'Movimento 5 Stelle', '#f5b700', 'csx', 'CHES', [-1.01, -0.80, -0.18, -0.24, -0.05, -1.21, -1.40, 0.92], C),
  p('Lega', 'Lega', '#007a33', 'cdx', 'CHES', [0.77, 1.29, 1.33, 1.68, 1.60, 1.08, -0.20, 0.81], C),
  p('FI', 'Forza Italia', '#0087dc', 'cdx', 'CHES', [1.19, 0.38, 0.77, 0.67, -0.89, 0.63, 1.10, -0.45], C),
  p('FN', 'Futuro Nazionale', '#3a3f47', 'fn', 'redazione', [0.60, 1.90, 1.75, 1.98, 1.70, 1.50, -0.60, 1.20], R,
    "Nato nel 2026, dopo l'ultima rilevazione CHES. Codificato dal programma 2027-2037: remigrazione, stop alle armi all'Ucraina, UE con meno poteri, contrarietà ad aborto e unioni civili, no al Green Deal, meno tasse ma con forte intervento sui settori strategici."),
  p('AVS', 'Alleanza Verdi e Sinistra', '#4c9f38', 'csx', 'CHES', [-1.46, -1.59, -1.36, -1.60, -0.85, -1.41, -1.60, -0.35], C,
    'Media fra Sinistra Italiana ed Europa Verde.'),
  p('A', 'Azione', '#0a5fa8', 'centro', 'CHES', [0.02, -0.94, -0.63, -0.63, -1.86, -0.34, 1.60, -1.19], C),
  p('IV', 'Italia Viva', '#d6336c', 'csx', 'redazione', [0.25, -0.90, -0.60, -0.55, -1.70, -0.10, 1.20, -1.00], R),
  p('+E', '+Europa', '#c99700', 'csx', 'CHES', [-0.01, -1.67, -0.93, -1.15, -1.96, -0.61, 1.50, -1.20], C),
  p('NM', 'Noi Moderati', '#5c7fa3', 'cdx', 'redazione', [0.80, 1.00, 0.80, 0.70, -0.90, 0.50, 1.00, -0.70], R),
  p('PLD', 'Partito Liberaldemocratico', '#7a4fb5', 'centro', 'redazione', [1.10, -0.90, -0.40, -0.30, -1.50, 0.30, 1.40, -1.20], R),
];

/** Importanza dei temi per ogni partito, 0-10, media dei giudizi CHES 2024. null = non misurata.
 *  Ordine e potere usa l'importanza di GAL-TAN. Difesa ed esteri non ha una misura. */
export const SALIENCE = {
  FdI: [6.27, 8.00, 8.00, 9.07, 6.40, 3.67, null, 7.17],
  PD: [7.60, 7.40, 7.40, 6.13, 7.87, 6.93, null, 2.67],
  M5S: [7.80, 4.57, 4.57, 4.04, 5.13, 6.73, null, 7.50],
  Lega: [6.40, 8.20, 8.20, 9.67, 7.87, 4.27, null, 7.67],
  FI: [7.17, 5.33, 5.33, 6.50, 7.50, 3.13, null, 3.00],
  AVS: [7.35, 6.87, 6.87, 6.46, 6.19, 8.75, null, 3.25],
  A: [6.29, 4.71, 4.71, 4.46, 8.38, 4.71, null, 1.60],
  '+E': [5.57, 6.93, 6.93, 5.54, 9.40, 6.13, null, 1.00],
};

/** Correlazioni a priori fra assi: metà di quelle fra i 279 partiti europei CHES 2024
 *  (gli elettori sono molto meno coerenti dei partiti). EST impostato a mano. */
export const PRIOR_CORR = [
  [1, .23, .25, .30, .02, .29, .15, -.06],
  [.23, 1, .43, .41, .27, .42, 0, .20],
  [.25, .43, 1, .45, .30, .44, .05, .20],
  [.30, .41, .45, 1, .27, .45, 0, .19],
  [.02, .27, .30, .27, 1, .31, -.25, .35],
  [.29, .42, .44, .45, .31, 1, 0, .21],
  [.15, 0, .05, 0, -.25, 0, 1, -.25],
  [-.06, .20, .20, .19, .35, .21, -.25, 1],
];

export const AXIS_INFO = [
  { id: 'ECO', name: 'Economia', neg: 'Più Stato', pos: 'Più mercato' },
  { id: 'DIR', name: 'Diritti', neg: 'Libertà individuali', pos: 'Valori tradizionali' },
  { id: 'SIC', name: 'Ordine e potere', neg: 'Garanzie e limiti', pos: 'Ordine e governo forte' },
  { id: 'IMM', name: 'Immigrazione', neg: 'Apertura', pos: 'Chiusura' },
  { id: 'EUR', name: 'Europa', neg: 'Più Europa', pos: 'Più sovranità' },
  { id: 'AMB', name: 'Ambiente', neg: 'Prima il clima', pos: "Prima l'industria" },
  { id: 'EST', name: 'Difesa ed esteri', neg: 'Disarmo e mediazione', pos: 'Alleanze e deterrenza' },
  { id: 'IST', name: 'Istituzioni', neg: 'Competenze e mediazione', pos: 'Popolo contro élite' },
];

/** Famiglie politiche: tipi ideali definiti dagli autori, non dati. */
export const FAMILIES = [
  ['Socialismo democratico', [-1.7, -1.2, -0.9, -1.2, -0.4, -1.1, -1.1, 0.2]],
  ['Socialdemocrazia', [-1.0, -1.0, -0.5, -0.8, -1.2, -0.8, 0.3, -0.6]],
  ['Ecologismo', [-1.1, -1.4, -1.1, -1.3, -1.0, -1.9, -0.9, -0.2]],
  ['Liberalismo sociale', [-0.2, -1.4, -1.0, -0.9, -1.5, -0.7, 0.9, -1.0]],
  ['Liberalismo classico', [1.4, -0.8, -0.9, -0.3, -0.7, 0.4, 1.0, -0.9]],
  ['Libertarismo', [1.8, -1.2, -1.7, -0.2, 0.6, 0.9, -0.6, 0.6]],
  ['Cristianesimo sociale', [-0.6, 1.0, 0.1, -0.4, -0.8, -0.3, 0.0, -0.3]],
  ['Centrismo pragmatico', [0.1, -0.1, 0.1, 0.0, -0.7, 0.0, 0.6, -0.8]],
  ['Conservatorismo liberale', [1.0, 0.6, 0.7, 0.6, -0.5, 0.6, 1.1, -0.5]],
  ['Conservatorismo nazionale', [0.6, 1.4, 1.4, 1.5, 0.7, 0.8, 0.6, 0.5]],
  ['Populismo di sinistra', [-1.4, -0.6, -0.3, -0.3, 0.6, -0.8, -1.4, 1.4]],
  ['Sovranismo sociale', [-1.0, 0.9, 0.9, 1.3, 1.6, 0.3, -1.2, 1.5]],
  ['Destra radicale', [0.5, 1.8, 1.8, 1.9, 1.7, 1.3, -0.3, 1.3]],
].map(([name, pos]) => ({ name, pos }));

/** Accostamenti storici, per gioco: null = asse senza senso per quell'epoca. Nessun dittatore. */
export const FIGURES = [
  ['Enrico Berlinguer', [-1.6, -0.6, -0.4, null, -0.8, null, -0.7, -0.4]],
  ['Aldo Moro', [-0.5, 0.7, -0.2, null, -1.2, null, 0.5, -1.2]],
  ['Alcide De Gasperi', [0.1, 0.9, 0.2, null, -1.6, null, 1.2, -1.1]],
  ['Altiero Spinelli', [-0.7, -0.9, -0.8, null, -2.0, null, 0.3, -0.8]],
  ['Luigi Einaudi', [1.4, 0.1, -0.7, null, -1.3, null, 0.9, -1.2]],
  ['Marco Pannella', [0.7, -1.9, -1.8, -1.0, -1.5, null, 0.4, 0.7]],
  ['Bettino Craxi', [0.0, -0.4, 0.5, null, -0.7, null, 0.6, -0.4]],
  ['Sandro Pertini', [-1.2, -0.8, -0.7, null, -0.9, null, -0.8, 0.1]],
  ['Tina Anselmi', [-0.8, 0.0, -0.4, null, -1.0, null, 0.1, -0.7]],
  ['Giorgio Almirante', [0.0, 1.6, 1.8, null, 0.4, null, 1.0, 0.7]],
  ['Margaret Thatcher', [1.9, 0.7, 1.2, 0.9, 1.1, null, 1.7, -0.2]],
  ['Olof Palme', [-1.5, -1.3, -0.9, -1.2, -0.2, null, -1.3, -0.5]],
].map(([name, pos]) => ({ name, pos }));
