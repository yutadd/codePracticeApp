// 第1部 音の基礎：鍵盤と音名／半音と全音／度数／音程の種類
import {
  bothNames,
  intervalBetween,
  isBlack,
  LETTER_NAMES,
  midiOf,
  noteAbove,
  noteName,
  noteNameOct,
  SOLFEGE,
  SpelledNote,
  spellMidi,
} from '../music/intervals';
import { mod12 } from '../music/theory';
import { Chapter, Question } from './types';

const PART = 1;
const PART_TITLE = '音の基礎';

// ---- 小さな道具 ----

export const rand = (n: number) => Math.floor(Math.random() * n);
export const pick = <T>(xs: readonly T[]): T => xs[rand(xs.length)];
export function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 正解と、まぎらわしい候補から選択肢を作る（正解の位置はランダム） */
export function choicesWith(correct: string, distractors: string[], count = 4): { choices: string[]; answer: number } {
  const others = shuffle([...new Set(distractors.filter((d) => d !== correct))]).slice(0, count - 1);
  const choices = shuffle([correct, ...others]);
  return { choices, answer: choices.indexOf(correct) };
}

/** 見る問題と聞く問題を交互に並べる */
function interleave(see: Question[], hear: Question[]): Question[] {
  const out: Question[] = [];
  while (see.length || hear.length) {
    if (see.length) out.push(see.shift()!);
    if (see.length) out.push(see.shift()!);
    if (hear.length) out.push(hear.shift()!);
  }
  return out;
}

const whiteName = (m: number) => {
  const s = spellMidi(m);
  return `${noteName(s)}（${SOLFEGE[((s.letterAbs % 7) + 7) % 7]}）`;
};
const keyLabel = (m: number) => (isBlack(m) ? bothNames(m) : whiteName(m));

const LOW = 48; // C3
const HIGH = 71; // B4

// ---- 1-1 鍵盤と音名 ----

function quiz1(): Question[] {
  const see: Question[] = [];
  const used = new Set<number>();
  while (see.length < 6) {
    // 最初の4問は白鍵、残りは黒鍵
    const black = see.length >= 4;
    const m = LOW + rand(HIGH - LOW + 1);
    if (isBlack(m) !== black || used.has(mod12(m))) continue;
    used.add(mod12(m));
    const correct = keyLabel(m);
    const near = [-2, -1, 1, 2, 3, -3].map((d) => keyLabel(m + d)).filter((x) => x !== correct);
    const { choices, answer } = choicesWith(correct, near);
    const s = spellMidi(m);
    const explain = black
      ? `この黒鍵は ${noteName(spellMidi(m - 1))} の半音上なので ${noteName(s)}、${noteName(spellMidi(m + 1))} の半音下なので ${noteName(spellMidi(m, true))}。1つの鍵に2つの名前があります。`
      : `2つ並んだ黒鍵のすぐ左の白鍵が C（ド）。そこから右へ ${LETTER_NAMES.slice(0, ((s.letterAbs % 7) + 7) % 7 + 1).join(' ')} と数えて ${noteName(s)} です。`;
    see.push({ kind: 'see', prompt: '色の付いた鍵の名前は？', show: [m], choices, answer, explain, play: { notes: [m], mode: 'seq' } });
  }
  // 高さの差をだんだん小さくする
  const hear = [7, 4, 2, 1].map<Question>((d) => {
    // 答え合わせで鍵盤（C3〜C5）に収まるように
    const a = LOW + 8 + rand(10);
    const up = Math.random() < 0.5;
    const b = up ? a + d : a - d;
    const notes = [a, b];
    return {
      kind: 'hear',
      prompt: '2つの音を順に鳴らします。高いのはどっち？',
      play: { notes, mode: 'seq' },
      choices: ['1つ目', '2つ目'],
      answer: up ? 1 : 0,
      reveal: notes,
      revealLabels: { [a]: '1', [b]: '2' },
      explain: `${noteNameOct(spellMidi(a))} → ${noteNameOct(spellMidi(b))}。2つ目は1つ目より半音${d}つ${up ? '高い' : '低い'}音です。鍵盤では右ほど高い音になります。`,
    };
  });
  return interleave(see, hear);
}

// ---- 1-2 半音と全音 ----

/** 白鍵同士の組（E–F・B–C は半音、ほかは全音）と、黒鍵を含む組 */
const STEP_PAIRS: [number, number][] = [
  [64, 65], [71, 72], [52, 53], [59, 60], // 半音（白鍵同士）
  [60, 62], [62, 64], [65, 67], [67, 69], [69, 71], [53, 55], // 全音（白鍵同士）
  [60, 61], [61, 63], [66, 68], [63, 64], [58, 60], // 黒鍵を含む
];

function stepExplain(a: number, b: number): string {
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const d = hi - lo;
  const n1 = keyLabel(lo).split('（')[0];
  const n2 = keyLabel(hi).split('（')[0];
  if (d === 1) {
    if (!isBlack(lo) && !isBlack(hi)) return `${n1} と ${n2} の間には黒鍵がありません。白鍵同士でも隣り合っているので半音です（E–F と B–C の2か所だけ）。`;
    return `${n1} と ${n2} は隣り合った鍵なので、半音1つ＝半音です。`;
  }
  const mid = keyLabel(lo + 1).split('（')[0];
  return `${n1} と ${n2} の間に ${mid} があるので、半音2つ＝全音です。`;
}

function quiz2(): Question[] {
  // 半音（白鍵同士）を必ず入れる
  const pairs = shuffle(STEP_PAIRS);
  const chosen = [pairs.find((p) => p[1] - p[0] === 1 && !isBlack(p[0]) && !isBlack(p[1]))!];
  for (const p of pairs) if (chosen.length < 6 && !chosen.includes(p)) chosen.push(p);
  const see = shuffle(chosen).map<Question>(([a, b]) => ({
    kind: 'see',
    prompt: '色の付いた2つの鍵の距離は？',
    show: [a, b],
    choices: ['半音', '全音'],
    answer: b - a === 1 ? 0 : 1,
    play: { notes: [a, b], mode: 'seq' },
    explain: stepExplain(a, b),
  }));
  const hear = [2, 1, 1, 2].map((d) => d).sort(() => Math.random() - 0.5).map<Question>((d) => {
    const a = LOW + 3 + rand(14);
    const b = a + d;
    return {
      kind: 'hear',
      prompt: '2つの音を順に鳴らします。半音？全音？',
      play: { notes: [a, b], mode: 'seq' },
      choices: ['半音', '全音'],
      answer: d === 1 ? 0 : 1,
      reveal: [a, b],
      explain: stepExplain(a, b) + (d === 1 ? '半音はすぐ隣の、ぶつかるような近さです。' : '全音は半音より少し広く、ドレミの「ド→レ」の距離です。'),
    };
  });
  return interleave(see, hear);
}

// ---- 1-3 度数 ----

/** 初心者向けに、E♯・B♯・C♭・F♭ は出さない */
function friendlyAcc(letter: number, acc: number): number {
  if (acc === 1 && (letter === 2 || letter === 6)) return 0;
  if (acc === -1 && (letter === 0 || letter === 3)) return 0;
  return acc;
}

function lettersBetween(lo: SpelledNote, hi: SpelledNote): string[] {
  const out: string[] = [];
  for (let l = lo.letterAbs; l <= hi.letterAbs; l++) out.push(LETTER_NAMES[((l % 7) + 7) % 7]);
  return out;
}

function quiz3(): Question[] {
  const qs: Question[] = [];
  const nums = shuffle([2, 3, 4, 5, 6, 7, 8, 3, 5, 6]);
  for (let i = 0; i < 10; i++) {
    const k = nums[i];
    const lowLetter = rand(7);
    const lowAcc = i >= 6 ? friendlyAcc(lowLetter, pick([-1, 0, 1])) : 0;
    const lo: SpelledNote = { letterAbs: 3 * 7 + lowLetter, acc: lowAcc };
    const upLetterAbs = lo.letterAbs + k - 1;
    // 後半は変化記号を付けて「♯・♭は度数に関係ない」を確かめる
    const upAcc = i >= 4 ? friendlyAcc(((upLetterAbs % 7) + 7) % 7, pick([-1, 0, 1])) : 0;
    const hi: SpelledNote = { letterAbs: upLetterAbs, acc: upAcc };
    const a = midiOf(lo);
    const b = midiOf(hi);
    if (b <= a) {
      i--;
      continue;
    }
    const letters = lettersBetween(lo, hi);
    const nearby = [k - 2, k - 1, k + 1, k + 2].filter((x) => x >= 1 && x <= 9).map((x) => `${x}度`);
    const { choices, answer } = choicesWith(`${k}度`, nearby);
    qs.push({
      kind: 'see',
      prompt: `${noteName(lo)} から上の ${noteName(hi)} は何度？`,
      show: [a, b],
      labels: { [a]: noteName(lo), [b]: noteName(hi) },
      play: { notes: [a, b], mode: 'seq' },
      choices,
      answer,
      explain: `文字を数えます：${letters.join(' ')} → ${letters.length}つで${k}度。${
        upAcc !== 0 || lowAcc !== 0 ? '♯・♭は度数に関係ありません（文字だけで数える）。' : ''
      }${k === 8 ? '8度はオクターブ（同じ名前の音）です。' : ''}`,
    });
  }
  return qs;
}

// ---- 1-4 音程の種類 ----

interface IvDef {
  number: number;
  semitones: number;
  name: string;
}
const IV: IvDef[] = [
  { number: 2, semitones: 1, name: '短2度' },
  { number: 2, semitones: 2, name: '長2度' },
  { number: 3, semitones: 3, name: '短3度' },
  { number: 3, semitones: 4, name: '長3度' },
  { number: 4, semitones: 5, name: '完全4度' },
  { number: 5, semitones: 7, name: '完全5度' },
  { number: 6, semitones: 8, name: '短6度' },
  { number: 6, semitones: 9, name: '長6度' },
  { number: 7, semitones: 10, name: '短7度' },
  { number: 7, semitones: 11, name: '長7度' },
  { number: 8, semitones: 12, name: '完全8度' },
];
const ivByName = (name: string) => IV.find((x) => x.name === name)!;

/** 聞いて覚える音程と、その響きの特徴 */
const HEAR_CHARACTER: Record<string, string> = {
  完全8度: '同じ音の高い版。ほとんど1つの音に溶け合います',
  完全5度: '中身が空っぽで力強い響き。よく溶け合います',
  完全4度: '少し浮いた、落ち着かない感じのある澄んだ響き',
  長3度: '明るい響き（メジャーコードの土台）',
  短3度: '暗い・切ない響き（マイナーコードの土台）',
};

/** よく使う音から始める（重変化記号が出ないように） */
const START_NOTES: SpelledNote[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B♭', 'E♭'].map((n) => ({
  letterAbs: 3 * 7 + LETTER_NAMES.indexOf(n[0]),
  acc: n.length > 1 ? -1 : 0,
}));

function ivExplain(lo: SpelledNote, hi: SpelledNote): string {
  const iv = intervalBetween(lo, hi);
  const letters = lettersBetween(lo, hi);
  const ref = iv.number === 1 || iv.number === 4 || iv.number === 5 || iv.number === 8 ? '完全' : '長';
  const refSemis = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 8: 12 }[iv.number]!;
  const cmp =
    iv.quality === ref
      ? ''
      : `（${ref}${iv.number}度は半音${refSemis}つ。それより${iv.semitones < refSemis ? '1つ少ない' : '1つ多い'}ので${iv.quality}）`;
  return `${letters.join(' ')}：文字${letters.length}つで${iv.number}度。半音${iv.semitones}つなので ${iv.name}${cmp}。`;
}

function quiz4(): Question[] {
  const see: Question[] = [];
  const usedNames = new Set<string>();
  while (see.length < 4) {
    const def = pick(IV);
    if (usedNames.has(def.name)) continue;
    const lo = pick(START_NOTES);
    const hi = noteAbove(lo, def.number, def.semitones);
    if (Math.abs(hi.acc) > 1) continue;
    usedNames.add(def.name);
    const a = midiOf(lo);
    const b = midiOf(hi);
    const sameNumber = IV.filter((x) => x.number === def.number).map((x) => x.name);
    const neighbors = IV.filter((x) => Math.abs(x.semitones - def.semitones) <= 2).map((x) => x.name);
    const { choices, answer } = choicesWith(def.name, [...sameNumber, ...neighbors, `増${def.number}度`, `減${def.number}度`]);
    see.push({
      kind: 'see',
      prompt: `${noteName(lo)} から上の ${noteName(hi)} の音程は？`,
      show: [a, b],
      labels: { [a]: noteName(lo), [b]: noteName(hi) },
      play: { notes: [a, b], mode: 'both' },
      choices,
      answer,
      explain: ivExplain(lo, hi),
    });
  }
  // 鍵盤で答える問題
  const keys: Question[] = [];
  const keyIvs = shuffle(['長3度', '短3度', '完全5度', '完全4度']).slice(0, 2);
  for (const name of keyIvs) {
    const def = ivByName(name);
    let lo: SpelledNote;
    let hi: SpelledNote;
    do {
      lo = pick(START_NOTES);
      hi = noteAbove(lo, def.number, def.semitones);
    } while (Math.abs(hi.acc) > 1);
    const a = midiOf(lo);
    keys.push({
      kind: 'see',
      prompt: `${noteName(lo)} の ${name} 上の鍵を押してください`,
      show: [a],
      labels: { [a]: noteName(lo) },
      keyAnswer: { pc: mod12(midiOf(hi)), name: noteName(hi) },
      reveal: [a, midiOf(hi)],
      revealLabels: { [a]: noteName(lo), [midiOf(hi)]: noteName(hi) },
      explain: `${name}は半音${def.semitones}つ。${noteName(lo)} から半音${def.semitones}つ上の鍵で、文字は ${lettersBetween(lo, hi).join(' ')} の${def.number}つ目なので ${noteName(hi)} と読みます。`,
    });
  }
  // 聞いて答える：最初は3択の中でもわかりやすい組から
  const hear: Question[] = [];
  const pools = [
    ['完全8度', '完全5度', '長3度'],
    ['完全8度', '完全5度', '長3度'],
    ['完全5度', '長3度', '短3度', '完全4度', '完全8度'],
    ['完全5度', '長3度', '短3度', '完全4度', '完全8度'],
  ];
  for (const pool of pools) {
    const name = pick(pool);
    const def = ivByName(name);
    const a = LOW + rand(13);
    const b = a + def.semitones;
    const { choices, answer } = choicesWith(name, pool, 3);
    hear.push({
      kind: 'hear',
      prompt: '2つの音を、順に鳴らしてから同時に鳴らします。音程は？',
      play: { notes: [a, b], mode: 'both' },
      choices,
      answer,
      reveal: [a, b],
      explain: `${name}（半音${def.semitones}つ）：${HEAR_CHARACTER[name]}。`,
    });
  }
  return interleave([...see, ...keys], hear);
}

// ---- 章 ----

export const PART1: Chapter[] = [
  {
    id: '1-1',
    part: PART,
    partTitle: PART_TITLE,
    number: '1-1',
    title: '鍵盤と音名',
    summary: '白鍵の C D E F G A B、オクターブ、♯と♭',
    touch: 'names',
    touchHint: '鍵を押すと、名前と音の高さ（オクターブの番号）を表示します。黒鍵は2つの名前を見てください。',
    pages: [
      {
        title: '白鍵の名前',
        body: [
          '白鍵には **C D E F G A B** の7つの名前があります。ドレミで言うと **ド レ ミ ファ ソ ラ シ** です。',
          '目印は黒鍵です。**2つ並んだ黒鍵のすぐ左の白鍵が C（ド）**。そこから右へ C D E F G A B と並びます。',
        ],
        demo: { notes: [60, 62, 64, 65, 67, 69, 71], play: 'seq' },
      },
      {
        title: 'オクターブ',
        body: [
          'B の次は、また C に戻ります。C から次の C までの距離を **1オクターブ** と呼びます。',
          '同じ名前の音は、高さが違ってもよく似て聞こえます。区別するときは番号を付けて **C4**（真ん中のド）、**C5**（その1オクターブ上）のように書きます。',
        ],
        demo: { notes: [60, 72], play: 'both' },
      },
      {
        title: '黒鍵と ♯・♭',
        body: [
          '**♯（シャープ）** は半音上げる記号、**♭（フラット）** は半音下げる記号です。',
          'C と D の間の黒鍵は、C の半音上なので **C♯**、D の半音下なので **D♭** とも呼べます。1つの鍵に2つの名前があり、これを **異名同音** と言います。',
          'どちらの名前で呼ぶかはキーで決まります（第2部で学びます）。',
        ],
        demo: { notes: [60, 61, 62], play: 'seq' },
      },
    ],
    makeQuiz: quiz1,
  },
  {
    id: '1-2',
    part: PART,
    partTitle: PART_TITLE,
    number: '1-2',
    title: '半音と全音',
    summary: '隣同士が半音、2つ隣が全音。E–F と B–C に注目',
    touch: 'steps',
    touchHint: '鍵を2つ続けて押すと、2つの距離（半音いくつ分か）を表示します。E と F、B と C も押してみてください。',
    pages: [
      {
        title: '半音',
        body: [
          '白鍵・黒鍵に関係なく、**すぐ隣の鍵との距離** を **半音** と言います。鍵盤でいちばん小さい距離です。',
          '例えば C と C♯ は隣り合っているので半音です。',
        ],
        demo: { notes: [60, 61], play: 'seq' },
      },
      {
        title: '全音',
        body: ['**半音2つ分** の距離を **全音** と言います。', 'C と D の間には黒鍵（C♯）が1つあるので、C → C♯ → D で半音2つ＝全音です。'],
        demo: { notes: [60, 62], play: 'seq' },
      },
      {
        title: 'E–F と B–C は半音',
        body: [
          '白鍵の **E と F**、**B と C** の間には黒鍵がありません。だから **白鍵同士でも半音** です。',
          'ほかの白鍵同士（C–D、D–E、F–G、G–A、A–B）はすべて全音です。',
          'この2か所が、次の部で学ぶ **スケールの型** の鍵になります。',
        ],
        demo: { notes: [64, 65, 71, 72], play: 'seq' },
      },
    ],
    makeQuiz: quiz2,
  },
  {
    id: '1-3',
    part: PART,
    partTitle: PART_TITLE,
    number: '1-3',
    title: '度数',
    summary: '2つの音の距離を、文字を数えて表す',
    touch: 'degrees',
    touchHint: '鍵を2つ続けて押すと、文字を数える様子と度数を表示します。黒鍵は ♯ と ♭ の読み方を切り替えられます。',
    pages: [
      {
        title: '度数は文字を数える',
        body: [
          '2つの音の距離は **度数** で表します。数え方は簡単で、**最初の音も含めて文字を数える** だけです。',
          'C から E なら **C D E** の3つなので **3度**。C から G なら C D E F G の5つで **5度** です。',
          '同じ音どうしは **1度** です（0度ではありません）。',
        ],
        demo: { notes: [60, 64], play: 'seq' },
      },
      {
        title: '♯・♭は関係ない',
        body: [
          '度数は **文字だけ** で決まります。C → E も C → E♭ も、文字は C D E なので同じ **3度** です。',
          '「同じ3度でも距離が違う」のを区別するのが、次の章の **長・短** です。',
        ],
        demo: { notes: [60, 63, 60, 64], play: 'seq' },
      },
      {
        title: 'オクターブは8度',
        body: ['C から1つ上の C までは **C D E F G A B C** の8つなので **8度** です。1オクターブ＝8度です。'],
        demo: { notes: [60, 72], play: 'both' },
      },
    ],
    makeQuiz: quiz3,
  },
  {
    id: '1-4',
    part: PART,
    partTitle: PART_TITLE,
    number: '1-4',
    title: '音程の種類',
    summary: '半音の数で、完全・長・短・増・減を呼び分ける',
    touch: 'ruler',
    touchHint: '音程のものさしです。鍵を2つ押すと「文字いくつ・半音いくつ → 完全5度」のように読み、鳴らします。',
    pages: [
      {
        title: '同じ3度でも響きが違う',
        body: [
          'C–E と D–F は、どちらも文字3つで **3度** です。でも鍵盤で数えると、C–E は **半音4つ**、D–F は **半音3つ** で、距離が違います。',
          '聞き比べると、C–E は明るく、D–F は暗く聞こえます。この違いを **長3度・短3度** のように呼び分けます。',
        ],
        demo: { notes: [60, 64, 62, 65], play: 'seq' },
      },
      {
        title: '完全（1・4・5・8度）',
        body: [
          '**1度・4度・5度・8度** は、よく溶け合う響きの音程で、基本の形を **完全** と呼びます。',
          '**完全5度＝半音7つ**（C–G）、**完全4度＝半音5つ**（C–F）、完全8度＝半音12（オクターブ）。',
          '完全5度は、ほとんどのコードに入っている大事な音程です。',
        ],
        demo: { notes: [60, 67], play: 'both' },
      },
      {
        title: '長・短（2・3・6・7度）',
        body: [
          '**2度・3度・6度・7度** は、広い方を **長**、半音1つ狭い方を **短** と呼びます。',
          '**長3度＝半音4つ**（C–E）、**短3度＝半音3つ**（C–E♭）。長3度はメジャーコードの明るさ、短3度はマイナーコードの暗さを作ります。',
        ],
        demo: { notes: [60, 64, 60, 63], play: 'seq' },
      },
      {
        title: '増・減',
        body: [
          '完全や長より **半音1つ広い** と **増**、完全や短より **半音1つ狭い** と **減** になります。',
          '例えば B–F は文字5つで5度ですが、半音6つしかありません（完全5度は7つ）。だから **減5度** です。',
        ],
        demo: { notes: [59, 65], play: 'both' },
      },
      {
        title: '早見表',
        body: ['半音の数と音程の名前の対応です。全部を覚える必要はありません。**完全5度＝7、長3度＝4、短3度＝3** の3つから始めましょう。'],
        intervalTable: true,
      },
    ],
    makeQuiz: quiz4,
  },
];
