// 音程（度数と、完全・長・短・増・減）の計算。教科書と音程のものさしで使う
import { mod12 } from './theory';

export const LETTER_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const SOLFEGE = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
const ACC_SYMBOL: Record<number, string> = { [-2]: '𝄫', [-1]: '♭', 0: '', 1: '♯', 2: '𝄪' };

/** 綴りのある音。letterAbs は C0 を 0 として白鍵の文字を数えた番号（オクターブ × 7 ＋ 文字） */
export interface SpelledNote {
  letterAbs: number;
  acc: number;
}

export const letterOf = (n: SpelledNote) => ((n.letterAbs % 7) + 7) % 7;
export const octaveOf = (n: SpelledNote) => Math.floor(n.letterAbs / 7);

/** 変化記号なしの音の MIDI 番号（C4 = 60） */
export function naturalMidi(letterAbs: number): number {
  const letter = ((letterAbs % 7) + 7) % 7;
  return 12 * (Math.floor(letterAbs / 7) + 1) + LETTER_PC[letter];
}

export const midiOf = (n: SpelledNote) => naturalMidi(n.letterAbs) + n.acc;

/** 音名（オクターブなし）。例：'F♯' */
export const noteName = (n: SpelledNote) => LETTER_NAMES[letterOf(n)] + ACC_SYMBOL[n.acc];
/** 音名（オクターブ付き）。例：'F♯4' */
export const noteNameOct = (n: SpelledNote) => noteName(n) + octaveOf(n);
/** ドレミでの読み。例：'ファ♯' */
export const solfegeName = (n: SpelledNote) => SOLFEGE[letterOf(n)] + ACC_SYMBOL[n.acc];

/** MIDI 番号に綴りを付ける。黒鍵は ♯ か ♭ のどちらで読むかを選ぶ */
export function spellMidi(midi: number, flat = false): SpelledNote {
  const pc = mod12(midi);
  const octave = Math.floor(midi / 12) - 1;
  let letter = LETTER_PC.indexOf(pc);
  let acc = 0;
  if (letter < 0) {
    letter = flat ? LETTER_PC.indexOf(pc + 1) : LETTER_PC.indexOf(pc - 1);
    acc = flat ? -1 : 1;
  }
  return { letterAbs: octave * 7 + letter, acc };
}

export const isBlack = (midi: number) => [1, 3, 6, 8, 10].includes(mod12(midi));

/** 黒鍵は2つの名前を持つ。例：'C♯ / D♭' */
export function bothNames(midi: number): string {
  if (!isBlack(midi)) return noteName(spellMidi(midi));
  return `${noteName(spellMidi(midi))} / ${noteName(spellMidi(midi, true))}`;
}

export type IntervalQuality = '完全' | '長' | '短' | '増' | '減' | '重増' | '重減';

export interface Interval {
  /** 度数（1〜）。文字の数で決まる */
  number: number;
  /** 半音の数 */
  semitones: number;
  quality: IntervalQuality;
  /** 例：'完全5度'、'長10度' */
  name: string;
  /** オクターブを超えるとき、1オクターブ以内に直した名前。例：'長3度' */
  simpleName: string;
}

/** 長・完全の音程の半音の数（1オクターブ以内の度数ごと） */
export const MAJOR_SEMITONES: Record<number, number> = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12 };
export const isPerfectClass = (simple: number) => simple === 1 || simple === 4 || simple === 5 || simple === 8;

function qualityOf(simple: number, diff: number): IntervalQuality {
  if (isPerfectClass(simple)) {
    return (({ 0: '完全', 1: '増', [-1]: '減', 2: '重増', [-2]: '重減' }) as Record<number, IntervalQuality>)[diff] ?? (diff > 0 ? '重増' : '重減');
  }
  return (({ 0: '長', [-1]: '短', 1: '増', [-2]: '減', 2: '重増', [-3]: '重減' }) as Record<number, IntervalQuality>)[diff] ?? (diff > 0 ? '重増' : '重減');
}

/** 2つの音の音程（低い方 → 高い方） */
export function intervalBetween(lower: SpelledNote, upper: SpelledNote): Interval {
  const number = upper.letterAbs - lower.letterAbs + 1;
  const semitones = midiOf(upper) - midiOf(lower);
  // 8度は「完全8度」のまま扱い、9度以上は1オクターブ以内に直して質を決める
  const octaves = number === 8 ? 0 : Math.floor((number - 1) / 7);
  const simple = number === 8 ? 8 : ((number - 1) % 7) + 1;
  const diff = semitones - 12 * octaves - MAJOR_SEMITONES[simple];
  const quality = qualityOf(simple, diff);
  const simpleName = `${quality}${simple}度`;
  return { number, semitones, quality, name: `${quality}${number}度`, simpleName };
}

/** 半音の数から、ふつう使う度数（増4度と減5度は増4度） */
const DEFAULT_NUMBER = [1, 2, 2, 3, 3, 4, 4, 5, 6, 6, 7, 7];

/**
 * 鍵盤で押した2つの音を読む（音程のものさし）。低い方を ♯ か ♭ で読み、
 * 高い方はふつう使う度数になるように綴る（例：C と E♭ の鍵 → 短3度、C と D♯ とは読まない）
 */
export function readTwoKeys(a: number, b: number, flat = false) {
  const lowMidi = Math.min(a, b);
  const highMidi = Math.max(a, b);
  const lower = spellMidi(lowMidi, flat);
  const semis = highMidi - lowMidi;
  const octaves = Math.floor(semis / 12);
  let number = semis % 12 === 0 ? (semis === 0 ? 1 : 8 + 7 * (octaves - 1)) : DEFAULT_NUMBER[semis % 12] + 7 * octaves;
  const upperLetterAbs = lower.letterAbs + number - 1;
  let upper: SpelledNote = { letterAbs: upperLetterAbs, acc: highMidi - naturalMidi(upperLetterAbs) };
  // 綴りが重変化記号になるとき（例：低い方が D♯ の短3度）は、高い方の文字を変えて読む
  if (Math.abs(upper.acc) > 1) {
    upper = spellMidi(highMidi, flat);
    number = upper.letterAbs - lower.letterAbs + 1;
  }
  const interval = intervalBetween(lower, upper);
  // 文字を数える様子（低い方の文字から高い方の文字まで）
  const letters: string[] = [];
  for (let l = lower.letterAbs; l <= upper.letterAbs && letters.length <= 15; l++) letters.push(LETTER_NAMES[((l % 7) + 7) % 7]);
  const alt = semis % 12 === 6 ? '減5度（同じ鍵で、読み方が違う）' : null;
  return { lower, upper, interval, letters, alt };
}

/** 音程の種類の表（教科書の説明と、ものさしの表示に使う） */
export const INTERVAL_TABLE: { semitones: number; name: string; hint: string }[] = [
  { semitones: 0, name: '完全1度', hint: '同じ音' },
  { semitones: 1, name: '短2度', hint: '半音' },
  { semitones: 2, name: '長2度', hint: '全音' },
  { semitones: 3, name: '短3度', hint: 'マイナーコードの3度' },
  { semitones: 4, name: '長3度', hint: 'メジャーコードの3度' },
  { semitones: 5, name: '完全4度', hint: '' },
  { semitones: 6, name: '増4度／減5度', hint: '不安定な響き' },
  { semitones: 7, name: '完全5度', hint: 'コードの5度' },
  { semitones: 8, name: '短6度', hint: '' },
  { semitones: 9, name: '長6度', hint: '' },
  { semitones: 10, name: '短7度', hint: '7・m7 の7度' },
  { semitones: 11, name: '長7度', hint: 'M7 の7度' },
  { semitones: 12, name: '完全8度', hint: 'オクターブ' },
];

/** ある音から、指定した音程だけ上の音を綴る */
export function noteAbove(lower: SpelledNote, number: number, semitones: number): SpelledNote {
  const letterAbs = lower.letterAbs + number - 1;
  return { letterAbs, acc: midiOf(lower) + semitones - naturalMidi(letterAbs) };
}
