import { describe, expect, it } from 'vitest';
import { CHAPTERS, isChapterOpen } from './index';
import { QUIZ_LENGTH } from './types';

const KB_LOW = 48;
const KB_HIGH = 72;

describe('教科書の問題', () => {
  for (const ch of CHAPTERS) {
    it(`${ch.number} ${ch.title}：何度作っても正しい問題になる`, () => {
      for (let run = 0; run < 200; run++) {
        const qs = ch.makeQuiz();
        expect(qs.length).toBe(QUIZ_LENGTH);
        for (const q of qs) {
          expect(q.prompt.length).toBeGreaterThan(0);
          expect(q.explain.length).toBeGreaterThan(0);
          if (q.choices) {
            expect(q.keyAnswer).toBeUndefined();
            expect(new Set(q.choices).size).toBe(q.choices.length); // 選択肢が重複しない
            expect(q.choices.length).toBeGreaterThanOrEqual(2);
            expect(q.answer).toBeGreaterThanOrEqual(0);
            expect(q.answer).toBeLessThan(q.choices.length);
          } else {
            expect(q.keyAnswer).toBeDefined();
          }
          // 画面の鍵盤（C3〜C5）に収まる
          for (const m of [...(q.show ?? []), ...(q.reveal ?? [])]) {
            expect(m).toBeGreaterThanOrEqual(KB_LOW);
            expect(m).toBeLessThanOrEqual(KB_HIGH);
          }
          if (q.kind === 'hear') expect(q.play).toBeDefined();
        }
        // 見る問題と聞く問題の両方がある（度数の章は見る問題だけ）
        if (ch.id !== '1-3') expect(qs.some((q) => q.kind === 'hear')).toBe(true);
      }
    });
  }

  it('音程の問題の答えが、音程の計算と一致する', () => {
    for (let run = 0; run < 100; run++) {
      for (const q of CHAPTERS.find((c) => c.id === '1-4')!.makeQuiz()) {
        if (q.kind === 'see' && q.choices && q.show?.length === 2) {
          expect(q.explain).toContain(q.choices[q.answer!]);
        }
      }
    }
  });
});

describe('章の解放', () => {
  it('最初の章だけが開いていて、クリアすると次が開く', () => {
    expect(isChapterOpen({}, '1-1')).toBe(true);
    expect(isChapterOpen({}, '1-2')).toBe(false);
    expect(isChapterOpen({ '1-1': { plays: 1, best: 0.9, cleared: true } }, '1-2')).toBe(true);
    expect(isChapterOpen({}, '1-4', true)).toBe(true);
  });
});
