export const SESSION_FILES_BUCKET = 'journal-session-files';

export const DEFAULT_MESSAGES = Object.freeze({
  idle: 'Tocca il microfono per dettare. Il testo resta modificabile.',
  idleIOS: 'Su iPhone e iPad la dettatura pu\u00f2 interrompersi prima del previsto. Puoi sempre continuare a scrivere manualmente.',
  starting: 'Avvio del microfono\u2026',
  listening: 'Sto ascoltando\u2026',
  stopping: 'Interruzione dell\u2019ascolto\u2026',
  ended: 'Ascolto terminato. Puoi modificare il testo o dettare ancora.',
  hidden: 'Ascolto interrotto perch\u00e9 la pagina non \u00e8 pi\u00f9 visibile.',
  unsupported: 'Inserimento vocale non supportato da questo browser. Puoi sempre scrivere la nota manualmente.',
  insecure: 'Il microfono richiede HTTPS o localhost. Puoi sempre scrivere la nota manualmente.',
  permission: 'Permesso del microfono negato. Abilitalo nelle impostazioni del browser oppure inserisci il testo manualmente.',
  noAudio: 'Nessun microfono o segnale audio disponibile. Controlla il dispositivo oppure inserisci il testo manualmente.',
  noSpeech: 'Non ho rilevato alcuna voce. Riprova o inserisci il testo manualmente.',
  network: 'Errore di rete del riconoscimento vocale. Controlla la connessione oppure inserisci il testo manualmente.',
  aborted: 'Ascolto interrotto. Puoi riprovare o inserire il testo manualmente.',
  language: 'La lingua italiana non \u00e8 disponibile per il riconoscimento vocale su questo browser.',
  generic: 'Impossibile usare il riconoscimento vocale. Puoi continuare con l\u2019inserimento manuale.'
});
