// 教科書の章の一覧と、開いているかどうか
import { PART1 } from './part1';
import { Chapter } from './types';

export const CHAPTERS: Chapter[] = [...PART1];

export const PARTS: { part: number; title: string; ready: boolean }[] = [
  { part: 1, title: '音の基礎', ready: true },
  { part: 2, title: 'スケールとキー', ready: false },
  { part: 3, title: '和音', ready: false },
  { part: 4, title: '4和音と進行', ready: false },
  { part: 5, title: '発展', ready: false },
];

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id);

export interface LessonProgress {
  plays: number;
  best: number;
  cleared: boolean;
}

/** 最初の章と、前の章をクリアした章が開く */
export function isChapterOpen(lessons: Record<string, LessonProgress>, id: string, unlockAll = false): boolean {
  if (unlockAll) return true;
  const i = CHAPTERS.findIndex((c) => c.id === id);
  if (i <= 0) return i === 0;
  return !!lessons[CHAPTERS[i - 1].id]?.cleared;
}
