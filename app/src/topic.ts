export type Caption = { title: string; detail: string };
export type ModuleInfo = {
  name: string;
  steps: readonly Caption[];
  /** Dauer eines Übergangs bei Tempo 1× in Millisekunden. */
  duration: number;
  /** Zeitfaktor je Übergang, siehe `Player.pace`. */
  pace: readonly number[];
  note: string;
  /** Basen, die in der Legende fehlen: alle, nur Thymin oder nur Uracil. */
  hiddenBases?: 'all' | 'T' | 'U';
};
/** Ein Thema bündelt seine Abschnitte und deren Zeichnung. Jede HTML-Seite startet genau ein Thema. */
export type Topic = {
  modules: Record<string, ModuleInfo>;
  first: string;
  renderScene(module: string, index: number, labels: boolean): string;
  /** Kamerafahrt in die Zelle vor dem ersten Abschnitt. */
  intro: boolean;
};
