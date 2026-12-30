import { aminoName, anticodon3to5, frame, template, transcript } from './biology';

export type Module = 'overview' | 'transcription' | 'translation';
type Caption = { title: string; detail: string };
export type Transcription = Caption & { twist: number; open: number; enzyme: number; attached: boolean; made: number; incoming: boolean; released: boolean };
export type Translation = Caption & { cursor: number; bound: boolean; start: boolean; large: boolean; donor: number; acceptor: number; exiting: number; length: number; anchor: number; stop: boolean; released: boolean };

// `twist` 1 zeigt die DNA als Doppelhelix, 0 als Strickleiter. Nur der erste Übergang entwindet die Helix.
const dna: Transcription = {
  title: 'Die Doppelhelix wird zur Strickleiter entwunden', detail: 'Bevor die DNA abgelesen werden kann, muss die Doppelhelix geöffnet werden. Das Modell zeigt die DNA deshalb ab hier vereinfacht als Strickleiter. In der Zelle entwindet die RNA-Polymerase nur den Abschnitt, den sie gerade abliest.',
  twist: 0, open: -1, enzyme: 0, attached: false, made: 0, incoming: false, released: false,
};
const attached = { ...dna, attached: true };
const transcription: Transcription[] = [
  { ...dna, twist: 1, title: 'Die DNA liegt als Doppelhelix vor', detail: 'Ein kurzer DNA-Abschnitt enthält die Bauinformation. Seine beiden komplementären Stränge verlaufen gegenläufig und sind schraubenförmig umeinander gewunden.' },
  dna,
  { ...attached, title: 'RNA-Polymerase lagert sich an', detail: 'Im Zellkern bindet die RNA-Polymerase an die DNA.' },
  { ...attached, open: 0, title: 'Die DNA öffnet sich lokal', detail: 'Eine kleine Öffnung legt den codogenen Strang als Vorlage frei. Der übrige Doppelstrang bleibt gepaart.' },
  { ...attached, open: 0, incoming: true, title: 'Ein passendes RNA-Nukleotid lagert sich an', detail: `An ${template[0]} der DNA-Vorlage passt ${transcript[0]} der mRNA. Trägt die Vorlage ein A, baut die RNA-Polymerase Uracil statt Thymin ein.` },
];
for (let i = 0; i < transcript.length; i += 1) {
  transcription.push({
    ...attached, open: i, enzyme: i, made: i + 1,
    title: `Die mRNA wächst · ${i + 1} von ${transcript.length} Basen`,
    detail: i === 0 ? 'Das erste Nukleotid bildet das 5′-Ende der mRNA. Weitere Nukleotide werden am 3′-Ende verknüpft.'
      : `${transcript[i]} ergänzt ${template[i]} der Vorlage. Die Polymerase liest die DNA von 3′ nach 5′ und verlängert die mRNA von 5′ nach 3′. Hinter ihr schließt sich die DNA.`,
  });
}
transcription.push({
  ...dna, made: transcript.length, enzyme: transcript.length - 1, released: true,
  title: 'Die mRNA wird freigesetzt', detail: 'Die DNA-Stränge paaren sich wieder. Die Freisetzung ist am Ende des Ausschnitts schematisch dargestellt. Nach der Reifung kann die mRNA durch eine Kernpore ins Zellplasma gelangen.',
});
export const transcriptionSteps: readonly Transcription[] = transcription;

const unbound: Translation = {
  title: 'Die mRNA liegt im Zellplasma', detail: 'Auf der mRNA stehen die Basen in Leserichtung 5′ → 3′. Das Ribosom übersetzt die Basenfolge in eine Aminosäurekette.',
  cursor: 0, bound: false, start: false, large: false, donor: -1, acceptor: -1, exiting: -1, length: 0, anchor: -1, stop: false, released: false,
};
const bound = { ...unbound, bound: true };
const started = { ...bound, start: true, large: true, donor: 0, anchor: 0, length: 1 };
const translation: Translation[] = [
  unbound,
  { ...bound, title: 'Die mRNA bindet an die kleine Untereinheit', detail: 'Die kleine Untereinheit nimmt die mRNA auf. Das Modell zeigt nur den codierenden Abschnitt.' },
  { ...bound, start: true, title: 'Das Startcodon wird erkannt', detail: `${frame.codons[0]} legt den Beginn und das Leseraster für die folgenden Dreiergruppen fest.` },
  { ...started, title: 'Die Start-tRNA bindet', detail: `Das Anticodon 3′–${anticodon3to5(frame.codons[0])}–5′ passt zum Startcodon. Die tRNA trägt Methionin. Die große Untereinheit lagert sich an.` },
];
for (let i = 1; i < frame.peptide.length; i += 1) {
  const acid = aminoName(frame.peptide[i]);
  const codon = frame.codons[i];
  const cycle = { ...started, cursor: i - 1, donor: i - 1, anchor: i - 1, acceptor: i, length: i };
  translation.push(
    { ...cycle, title: 'Eine weitere beladene tRNA bindet', detail: `Zum Codon ${codon} passt das Anticodon 3′–${anticodon3to5(codon)}–5′. Diese tRNA bringt ${acid}.` },
    { ...cycle, anchor: i, length: i + 1, title: 'Eine Peptidbindung entsteht', detail: `Die bisherige Kette wird mit ${acid} verknüpft und auf die neu gebundene tRNA übertragen.` },
    { ...cycle, cursor: i, donor: i, acceptor: -1, exiting: i - 1, anchor: i, length: i + 1, title: 'Das Ribosom rückt ein Codon weiter', detail: 'Das Ribosom bewegt sich auf der mRNA in Richtung 3′. Die tRNAs wechseln im Ribosom ihre Bindeposition und bleiben mit ihren Codons gepaart.' },
    { ...cycle, cursor: i, donor: i, acceptor: -1, anchor: i, length: i + 1, title: 'Die unbeladene tRNA löst sich', detail: 'Sie verlässt das Ribosom und kann erneut mit ihrer Aminosäure beladen werden.' },
  );
}
const last = frame.peptide.length - 1;
const stop = { ...started, cursor: last, donor: last, anchor: last, length: frame.peptide.length, stop: true };
translation.push(
  { ...stop, title: 'Das Ribosom erreicht das Stoppcodon', detail: `${frame.stop} beendet die Translation. An diese Position bindet ein Freisetzungsfaktor.` },
  { ...stop, released: true, anchor: -1, donor: -1, title: 'Die Polypeptidkette wird freigesetzt', detail: `Die fertige Kette enthält ${frame.peptide.map(aminoName).join(' – ')}.` },
  { ...stop, bound: false, large: false, stop: false, released: true, anchor: -1, donor: -1, title: 'Die Ribosomenuntereinheiten trennen sich', detail: 'Die mRNA und die beiden Untereinheiten können erneut für eine Translation genutzt werden.' },
);
export const translationSteps: readonly Translation[] = translation;
/** Der Übergang zu einer neuen Peptidbindung läuft langsamer, damit das Aufleuchten der Bindung sichtbar wird. */
const translationPace = translation.slice(1).map((s, i) => s.length > translation[i].length && s.anchor === s.acceptor ? 2.2 : 1);

export const overviewSteps: readonly Caption[] = [
  { title: 'Die DNA bleibt im Zellkern', detail: 'Ein Ausschnitt der DNA liefert die Bauinformation für eine Kette aus Aminosäuren.' },
  { title: 'Im Zellkern entsteht eine RNA-Abschrift', detail: 'Die RNA-Polymerase liest einen DNA-Strang und setzt eine passende RNA zusammen. Dieser Vorgang heißt Transkription.' },
  { title: 'Die mRNA passiert eine Kernpore', detail: 'Die reife mRNA trägt die Bauinformation aus dem Zellkern ins Zellplasma.' },
  { title: 'Das Ribosom liest die mRNA', detail: 'Bei der Translation bringen tRNAs die passenden Aminosäuren. Am Ribosom werden sie miteinander verknüpft.' },
  { title: 'Eine Polypeptidkette entsteht', detail: 'Die Reihenfolge der Basen bestimmt die Reihenfolge der Aminosäuren.' },
];

export const modules = {
  // Ein Überblick-Schritt zeigt einen ganzen Teilprozess und braucht deshalb deutlich mehr Zeit als ein Detailschritt.
  overview: { name: 'Überblick', steps: overviewSteps, duration: 4200, pace: [] as number[], note: 'Vereinfachtes Modell einer eukaryotischen Zelle.', hiddenBases: 'all' as const },
  // Das Entwinden der Doppelhelix braucht Zeit, damit die Drehung im Unterricht sichtbar bleibt.
  transcription: { name: 'Transkription', steps: transcriptionSteps, duration: 570, pace: [6], note: 'Gezeigt wird ein kurzer Ausschnitt. Die RNA-Reifung ist ausgelassen.' },
  translation: { name: 'Translation', steps: translationSteps, duration: 570, pace: translationPace, note: 'Gezeigt wird der codierende Ausschnitt der reifen mRNA.', hiddenBases: 'T' as const },
};
