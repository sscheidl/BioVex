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
  {
    id: 'genetischer-code', title: 'Genetischer Code', entry: 'src/code-main.ts', file: 'genetischer-code.html',
    description: 'Der genetische Triplett-Code mit Codesonne, Übungen und Mutationen. Eine Lernsimulation von BioVex.',
    modules: [['sun', 'Codesonne'], ['practice', 'Üben'], ['mutations', 'Mutationen']],
    footer: 'Ein Lernmodell zum genetischen Code',
    identifier: 'de.biovex.genetischer-code',
  },
  {
    id: 'mitose-meiose', title: 'Mitose und Meiose', entry: 'src/division-main.ts', file: 'mitose-meiose.html',
    description: 'Mitose, Meiose, Meiosefehler und Karyogramm Schritt für Schritt. Eine Lernsimulation von BioVex.',
    modules: [['mitosis', 'Mitose'], ['meiosis', 'Meiose'], ['error', 'Meiosefehler'], ['karyogram', 'Karyogramm'], ['karyoPractice', 'Üben'], ['compare', 'Vergleich']],
    footer: 'Ein Lernmodell zu Mitose und Meiose',
    identifier: 'de.biovex.mitose-meiose',
  },
];
