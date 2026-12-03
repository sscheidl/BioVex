export type DnaBase = 'A' | 'T' | 'G' | 'C';
export type RnaBase = 'A' | 'U' | 'G' | 'C';
export type Base = DnaBase | RnaBase;

const dnaPair: Record<DnaBase, DnaBase> = { A: 'T', T: 'A', G: 'C', C: 'G' };
const rnaFromDna: Record<DnaBase, RnaBase> = { A: 'U', T: 'A', G: 'C', C: 'G' };
const rnaPair: Record<RnaBase, RnaBase> = { A: 'U', U: 'A', G: 'C', C: 'G' };

export const dnaComplement = (strand: readonly DnaBase[]) => strand.map(base => dnaPair[base]);
export const transcribe = (template3to5: readonly DnaBase[]) => template3to5.map(base => rnaFromDna[base]);
export const anticodon3to5 = (codon5to3: string) => [...codon5to3].map(base => rnaPair[base as RnaBase]).join('');

const names = {
  Phe: 'Phenylalanin', Leu: 'Leucin', Ser: 'Serin', Tyr: 'Tyrosin', Cys: 'Cystein',
  Trp: 'Tryptophan', Pro: 'Prolin', His: 'Histidin', Gln: 'Glutamin', Arg: 'Arginin',
  Ile: 'Isoleucin', Met: 'Methionin', Thr: 'Threonin', Asn: 'Asparagin', Lys: 'Lysin',
  Val: 'Valin', Ala: 'Alanin', Asp: 'Asparaginsäure', Glu: 'Glutaminsäure', Gly: 'Glycin',
};
export type AminoAcid = keyof typeof names;
export const aminoName = (acid: AminoAcid) => names[acid];
const standardCode: readonly (AminoAcid | 'stop')[] = [
  'Phe','Phe','Leu','Leu', 'Ser','Ser','Ser','Ser', 'Tyr','Tyr','stop','stop', 'Cys','Cys','stop','Trp',
  'Leu','Leu','Leu','Leu', 'Pro','Pro','Pro','Pro', 'His','His','Gln','Gln', 'Arg','Arg','Arg','Arg',
  'Ile','Ile','Ile','Met', 'Thr','Thr','Thr','Thr', 'Asn','Asn','Lys','Lys', 'Ser','Ser','Arg','Arg',
  'Val','Val','Val','Val', 'Ala','Ala','Ala','Ala', 'Asp','Asp','Glu','Glu', 'Gly','Gly','Gly','Gly',
];
const codonOrder = 'UCAG';
export const startCodon = 'AUG';

export function decode(codon: string): AminoAcid | 'stop' {
  if (!/^[UCAG]{3}$/.test(codon)) throw new RangeError('Ungültiges RNA-Codon');
  const [a, b, c] = [...codon].map(base => codonOrder.indexOf(base));
  return standardCode[a * 16 + b * 4 + c];
}

export function readingFrame(rna: readonly RnaBase[]) {
  const start = rna.join('').indexOf(startCodon);
  const codons: string[] = [];
  const peptide: AminoAcid[] = [];
  if (start < 0) return { start, codons, peptide, stop: null };
  for (let i = start; i + 2 < rna.length; i += 3) {
    const codon = rna.slice(i, i + 3).join('');
    codons.push(codon);
    const acid = decode(codon);
    if (acid === 'stop') return { start, codons, peptide, stop: codon };
    peptide.push(acid);
  }
  return { start, codons, peptide, stop: null };
}

export const coding = [...'ATGGCTTTCGAATAA'] as DnaBase[];
export const template = dnaComplement(coding);
export const transcript = transcribe(template);
export const frame = readingFrame(transcript);
