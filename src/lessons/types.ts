// 教科書の章・ページ・問題の型

/** 「触る」で鍵盤を押したときに見せるもの */
export type TouchMode = 'names' | 'steps' | 'degrees' | 'ruler';

export interface LessonPage {
  title: string;
  /** 段落。**太字** が使える */
  body: string[];
  /** 鍵盤で示して鳴らす例 */
  demo?: { notes: number[]; play: 'seq' | 'chord' | 'both' };
  /** 音程の早見表を出す */
  intervalTable?: boolean;
}

export interface Question {
  /** 見て答える／聞いて答える */
  kind: 'see' | 'hear';
  prompt: string;
  /** 鍵盤に示す音（見て答える問題）。ラベルを付けるときは labels */
  show?: number[];
  labels?: Record<number, string>;
  /** 鳴らす音。seq＝順に、chord＝同時に、both＝順に鳴らしてから同時に */
  play?: { notes: number[]; mode: 'seq' | 'chord' | 'both' };
  /** 選んで答える問題 */
  choices?: string[];
  answer?: number;
  /** 鍵盤で答える問題（オクターブは問わない） */
  keyAnswer?: { pc: number; name: string };
  /** 答えたあとに鍵盤で見せる音（聞いて答える問題の答え合わせ） */
  reveal?: number[];
  revealLabels?: Record<number, string>;
  /** 規則から答えを導く道筋 */
  explain: string;
}

export interface Chapter {
  id: string;
  part: number;
  partTitle: string;
  /** 例：'1-1' */
  number: string;
  title: string;
  summary: string;
  pages: LessonPage[];
  touch: TouchMode;
  touchHint: string;
  makeQuiz: () => Question[];
}

/** 合格ライン（正解率） */
export const PASS_RATE = 0.8;
export const QUIZ_LENGTH = 10;
