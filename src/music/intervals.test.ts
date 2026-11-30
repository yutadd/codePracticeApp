import { describe, expect, it } from 'vitest';
import { bothNames, intervalBetween, midiOf, noteAbove, noteName, noteNameOct, readTwoKeys, SpelledNote, spellMidi } from './intervals';

const n = (name: string, octave: number): SpelledNote => {
  const letter = 'CDEFGAB'.indexOf(name[0]);
  const acc = name.slice(1) === '♯' ? 1 : name.slice(1) === '♭' ? -1 : 0;
  return { letterAbs: octave * 7 + letter, acc };
};

describe('綴り', () => {
  it('MIDI 番号と音名', () => {
    expect(midiOf(n('C', 4))).toBe(60);
    expect(midiOf(n('A', 4))).toBe(69);
    expect(midiOf(n('B♭', 3))).toBe(58);
    expect(noteNameOct(spellMidi(61))).toBe('C♯4');
    expect(noteNameOct(spellMidi(61, true))).toBe('D♭4');
    expect(bothNames(70)).toBe('A♯ / B♭');
    expect(bothNames(64)).toBe('E');
  });
});

describe('音程', () => {
  const iv = (a: SpelledNote, b: SpelledNote) => intervalBetween(a, b).name;
  it('度数は文字を数える', () => {
    expect(intervalBetween(n('C', 4), n('A', 4)).number).toBe(6);
    expect(intervalBetween(n('C', 4), n('E♭', 4)).number).toBe(3);
    expect(intervalBetween(n('C', 4), n('E', 4)).number).toBe(3);
  });
  it('完全・長・短・増・減', () => {
    expect(iv(n('C', 4), n('C', 4))).toBe('完全1度');
    expect(iv(n('C', 4), n('G', 4))).toBe('完全5度');
    expect(iv(n('C', 4), n('F', 4))).toBe('完全4度');
    expect(iv(n('C', 4), n('E', 4))).toBe('長3度');
    expect(iv(n('D', 4), n('F', 4))).toBe('短3度');
    expect(iv(n('E', 4), n('F', 4))).toBe('短2度');
    expect(iv(n('C', 4), n('D', 4))).toBe('長2度');
    expect(iv(n('B', 3), n('F', 4))).toBe('減5度');
    expect(iv(n('F', 4), n('B', 4))).toBe('増4度');
    expect(iv(n('C', 4), n('C', 5))).toBe('完全8度');
    expect(iv(n('A', 3), n('C♯', 4))).toBe('長3度');
    expect(iv(n('C', 4), n('B', 4))).toBe('長7度');
    expect(iv(n('C', 4), n('B♭', 4))).toBe('短7度');
  });
  it('オクターブを超える音程', () => {
    const i = intervalBetween(n('C', 4), n('E', 5));
    expect(i.name).toBe('長10度');
    expect(i.simpleName).toBe('長3度');
  });
  it('指定した音程の上の音', () => {
    expect(noteName(noteAbove(n('A', 3), 3, 4))).toBe('C♯');
    expect(noteName(noteAbove(n('E♭', 4), 5, 7))).toBe('B♭');
    expect(noteName(noteAbove(n('D', 4), 3, 3))).toBe('F');
  });
});

describe('音程のものさし', () => {
  it('2つの鍵を読む', () => {
    const r = readTwoKeys(60, 67);
    expect(r.interval.name).toBe('完全5度');
    expect(r.letters).toEqual(['C', 'D', 'E', 'F', 'G']);
    expect(readTwoKeys(67, 60).interval.name).toBe('完全5度'); // 押した順は問わない
    expect(readTwoKeys(60, 63).interval.name).toBe('短3度');
    expect(noteName(readTwoKeys(60, 63).upper)).toBe('E♭');
    expect(readTwoKeys(60, 66).alt).not.toBeNull();
    expect(readTwoKeys(60, 72).interval.name).toBe('完全8度');
    expect(readTwoKeys(60, 60).interval.name).toBe('完全1度');
    expect(readTwoKeys(60, 76).interval.name).toBe('長10度');
  });
  it('黒鍵から数えても、変な綴りにならない', () => {
    // D♯ から短3度上の鍵（F♯）。D♯–F♯ は短3度
    const r = readTwoKeys(63, 66);
    expect(r.interval.name).toBe('短3度');
    expect(noteName(r.upper)).toBe('F♯');
    // ♭で読むと E♭–G♭
    expect(noteName(readTwoKeys(63, 66, true).upper)).toBe('G♭');
  });
});
