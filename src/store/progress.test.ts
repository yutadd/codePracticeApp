import { describe, expect, it } from 'vitest';
import { DEFAULT_JAM_SOUND, JamSong, mergeProgress, normalizeProgress, recordLesson } from './progress';

const song = (id: string, updatedAt: number, extra: Partial<JamSong> = {}): JamSong => ({
  id,
  title: id,
  youtube: '',
  key: { tonic: 'C', mode: 'major' },
  chords: [],
  sound: { ...DEFAULT_JAM_SOUND },
  videoVolume: 70,
  createdAt: 0,
  updatedAt,
  ...extra,
});

describe('曲のマージ', () => {
  it('両方の曲を残し、同じ曲は新しい方を採用する', () => {
    const a = normalizeProgress({ songs: { x: song('x', 10, { title: 'old' }), y: song('y', 5) } });
    const b = normalizeProgress({ songs: { x: song('x', 20, { title: 'new' }), z: song('z', 1) } });
    const m = mergeProgress(a, b);
    expect(Object.keys(m.songs).sort()).toEqual(['x', 'y', 'z']);
    expect(m.songs.x.title).toBe('new');
  });

  it('削除は新しければ復活しない', () => {
    const a = normalizeProgress({ songs: { x: song('x', 30, { deleted: true }) } });
    const b = normalizeProgress({ songs: { x: song('x', 20) } });
    expect(mergeProgress(a, b).songs.x.deleted).toBe(true);
    expect(mergeProgress(b, a).songs.x.deleted).toBe(true);
  });

  it('古いデータ（songs なし）も読める', () => {
    expect(normalizeProgress({ units: {} }).songs).toEqual({});
  });
});

describe('教科書の進み具合', () => {
  it('マージでクリアと最高正解率を保つ', () => {
    const a = normalizeProgress({ lessons: { '1-1': { plays: 2, best: 0.7, cleared: false } } });
    const b = normalizeProgress({ lessons: { '1-1': { plays: 1, best: 0.9, cleared: true }, '1-2': { plays: 1, best: 0.5, cleared: false } } });
    const m = mergeProgress(a, b);
    expect(m.lessons['1-1']).toEqual({ plays: 2, best: 0.9, cleared: true });
    expect(m.lessons['1-2'].best).toBe(0.5);
  });
  it('合格ラインでクリアになる', () => {
    const p = normalizeProgress({});
    expect(recordLesson(p, '1-1', 0.7, 0.8)).toBe(false);
    expect(recordLesson(p, '1-1', 0.8, 0.8)).toBe(true);
    expect(recordLesson(p, '1-1', 1, 0.8)).toBe(false); // すでにクリア済み
    expect(p.lessons['1-1']).toEqual({ plays: 3, best: 1, cleared: true });
  });
});
