// Themen der App. Jedes Thema wird zu einer eigenen HTML-Datei und einem eigenen SCORM-Paket.
export const topics = [
  {
    id: 'proteinbiosynthese', title: 'Proteinbiosynthese', entry: 'src/main.ts', file: 'index.html',
    description: 'Die Proteinbiosynthese Schritt für Schritt. Eine Lernsimulation von BioVex.',
    modules: [['overview', 'Überblick'], ['transcription', 'Transkription'], ['translation', 'Translation']],
    footer: 'Ein Lernmodell zur Proteinbiosynthese',
    // Die Kennung bleibt unverändert, damit Lernplattformen ein Update des Pakets erkennen.
    identifier: 'de.taureon.biovex.proteinbiosynthese',
  },
  {
    id: 'replikation', title: 'Replikation', entry: 'src/replication-main.ts', file: 'replikation.html',
    description: 'Die semikonservative Replikation der DNA Schritt für Schritt. Eine Lernsimulation von BioVex.',
    modules: [['overview', 'Überblick'], ['fork', 'Replikationsgabel']],
    footer: 'Ein Lernmodell zur Replikation der DNA',
    identifier: 'de.biovex.replikation',
  },
];
