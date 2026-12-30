export class Player {
  position = 0;
  step = 0;
  target = 0;
  playing = false;
  /** Im Schritt-Modus (Standard) hält die Wiedergabe nach jedem Schritt an. */
  auto = false;
  speed = 1;
  /** Dauer eines Übergangs bei Tempo 1× in Millisekunden. */
  duration = 570;
  /** Optionaler Zeitfaktor je Übergang: `pace[i]` verlängert den Übergang von Schritt i nach i + 1. */
  pace: readonly number[] = [];
  private dwell = 0;
  private single = false;

  constructor(public last: number, public reducedMotion = false) {}

  reset(last = this.last) {
    this.last = last;
    this.position = this.step = this.target = this.dwell = 0;
    this.playing = this.single = false;
  }

  seek(step: number) {
    this.playing = false;
    this.target = Math.max(0, Math.min(this.last, Math.round(step)));
    this.single = true;
    this.dwell = 0;
    if (this.reducedMotion) this.arrive();
  }

  next() { this.seek(Math.floor(this.position) + 1); }
  previous() { this.seek(Math.ceil(this.position) - 1); }
  jump(step: number) {
    this.seek(step);
    this.arrive();
  }

  toggle() {
    if (this.playing || this.single) {
      this.playing = this.single = false;
      return;
    }
    if (this.position === this.last) this.reset();
    this.playing = true;
    this.target = Math.min(this.last, Math.floor(this.position) + 1);
  }

  get active() { return this.playing || this.single; }

  tick(milliseconds: number) {
    if (!this.active) return;
    if (this.position === this.target && !this.single) {
      this.dwell += milliseconds * this.speed;
      if (this.dwell < 820) return;
      this.target = Math.min(this.last, this.step + 1);
      this.dwell = 0;
    }
    const remaining = this.target - this.position;
    const from = remaining > 0 ? Math.floor(this.position) : Math.ceil(this.position) - 1;
    const amount = milliseconds * this.speed / (this.duration * (this.pace[from] ?? 1));
    if (this.reducedMotion || Math.abs(remaining) <= amount) this.arrive();
    else this.position += Math.sign(remaining) * amount;
  }

  private arrive() {
    this.position = this.step = this.target;
    this.single = false;
    if (this.step === this.last || !this.auto) this.playing = false;
  }
}
