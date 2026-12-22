export const CONFIG = {
  versione: '9.0', // versione delle domande (il motore è 9.1): il database accetta solo questa
  consenso: '2026-12-22',
  supabaseUrl: 'https://wsnwafojfybjnothxqai.supabase.co',
  supabaseKey: 'sb_publishable_rL21-mvqGkaCGJ4QOD3Gcg_3a_cq_WY', // chiave pubblica: può solo salvare o cancellare con codice
  // Resta false finché privacy.html non indica titolare e contatto (art. 13 GDPR).
  raccolta: false,
  // Data del voto (AAAA-MM-GG). Nei 15 giorni precedenti la legge 28/2000 vieta di diffondere sondaggi: la pagina si spegne da sola.
  dataVoto: null,
};
