// 鍵盤を押して確かめる：音名／半音・全音／度数／音程（音程のものさし）
import { useState } from 'react';
import { audio } from '../audio/engine';
import { bothNames, INTERVAL_TABLE, isBlack, noteNameOct, readTwoKeys, SOLFEGE, spellMidi } from '../music/intervals';
import type { TouchMode } from '../lessons/types';
import { KeyMark, Keyboard } from './Keyboard';

export async function playNotes(notes: number[], mode: 'seq' | 'chord' | 'both') {
  try {
    await audio.start();
  } catch {
    return;
  }
  const t = audio.now();
  const gap = 0.6;
  if (mode === 'chord') {
    notes.forEach((m) => audio.playNote(m, 1.6, t, 0.75));
    return;
  }
  notes.forEach((m, i) => audio.playNote(m, 0.9, t + i * gap, 0.75));
  if (mode === 'both') {
    const t2 = t + notes.length * gap + 0.25;
    notes.forEach((m) => audio.playNote(m, 1.6, t2, 0.7));
  }
}

const solfege = (m: number, flat: boolean) => {
  const s = spellMidi(m, flat);
  const acc = s.acc === 1 ? '♯' : s.acc === -1 ? '♭' : '';
  return SOLFEGE[((s.letterAbs % 7) + 7) % 7] + acc;
};

interface Props {
  mode: TouchMode;
  /** 一番左の音 */
  start?: number;
  octaves?: number;
  /** 上下に動かせる範囲（ものさし用） */
  shiftable?: boolean;
}

export function TwoKeyExplorer({ mode, start: start0 = 48, octaves = 2, shiftable = false }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const [flat, setFlat] = useState(false);
  const [start, setStart] = useState(start0);

  const press = (m: number) => {
    void playNotes([m], 'seq');
    setPicked((p) => (mode === 'names' ? [m] : [...p, m].slice(-2)));
  };

  const marks = new Map<number, KeyMark>();
  const labels = new Map<number, string>();
  picked.forEach((m, i) => {
    marks.set(m, i === 0 && picked.length === 2 ? 'held' : 'lit');
    labels.set(m, noteNameOct(spellMidi(m, flat)).replace(/\d+$/, ''));
  });
  if (picked.length === 2 && picked[0] === picked[1]) marks.set(picked[0], 'lit');

  let main: React.ReactNode = null;
  let sub: React.ReactNode = null;
  const two = picked.length === 2;
  if (mode === 'names' && picked.length === 1) {
    const m = picked[0];
    const black = isBlack(m);
    main = black ? `${noteNameOct(spellMidi(m))} / ${noteNameOct(spellMidi(m, true))}` : noteNameOct(spellMidi(m));
    sub = black
      ? `${solfege(m, false)} / ${solfege(m, true)}。黒鍵は左の白鍵の ♯、右の白鍵の ♭ の2つの名前を持ちます`
      : `${solfege(m, false)}。数字はオクターブの番号（C4 が真ん中のド）`;
  } else if (mode === 'steps' && two) {
    const d = Math.abs(picked[1] - picked[0]);
    const [a, b] = picked.map((m) => bothNames(m));
    main = d === 1 ? '半音' : d === 2 ? '全音' : d === 0 ? '同じ音' : `半音${d}つ`;
    sub = `${a} → ${b}：半音${d}つ${d === 2 ? '（半音2つ＝全音）' : d > 2 ? `（全音${Math.floor(d / 2)}つ${d % 2 ? '＋半音1つ' : ''}分）` : ''}`;
  } else if ((mode === 'degrees' || mode === 'ruler') && two) {
    const r = readTwoKeys(picked[0], picked[1], flat);
    const letters = r.letters.length <= 9 ? r.letters.join(' ') : `${r.letters.slice(0, 3).join(' ')} … ${r.letters.slice(-2).join(' ')}`;
    const names = `${noteNameOct(r.lower)} → ${noteNameOct(r.upper)}`;
    if (mode === 'degrees') {
      main = `${r.interval.number}度`;
      sub = `${names}：文字を数えて ${letters} → ${r.letters.length}つ`;
    } else {
      const iv = r.interval;
      main = iv.name + (iv.number > 8 ? `（オクターブ＋${iv.simpleName}）` : '');
      sub = (
        <>
          {names}：文字{r.letters.length}つ（{letters}）で{iv.number}度、半音{iv.semitones}つ。
          {r.alt && <> 同じ鍵の組を {r.alt}とも読みます。</>}
          {iv.number === 1 && ' 同じ音です。'}
        </>
      );
    }
  }

  const hint =
    mode === 'names'
      ? '鍵を押してください'
      : picked.length === 0
        ? '鍵を2つ続けて押してください'
        : picked.length === 1
          ? 'もう1つ押してください'
          : null;

  return (
    <div className="explorer">
      <div className="explorer-readout" aria-live="polite">
        {main ? (
          <>
            <div className="explorer-main">{main}</div>
            <div className="explorer-sub small">{sub}</div>
          </>
        ) : (
          <div className="muted">{hint}</div>
        )}
      </div>
      <div className="row explorer-tools">
        {two && (
          <>
            <button onClick={() => void playNotes(picked, 'seq')}>▶ 順に</button>
            <button onClick={() => void playNotes(picked, 'chord')}>▶ 同時に</button>
          </>
        )}
        {mode !== 'names' && mode !== 'steps' && (
          <label className="check small">
            <input type="checkbox" checked={flat} onChange={(e) => setFlat(e.target.checked)} />
            黒鍵を ♭ で読む
          </label>
        )}
        {picked.length > 0 && (
          <button className="ghost" onClick={() => setPicked([])}>
            クリア
          </button>
        )}
        {shiftable && (
          <span className="explorer-shift">
            <button className="ghost" onClick={() => setStart((s) => Math.max(24, s - 12))} disabled={start <= 24}>
              ◀
            </button>
            <span className="small muted">{noteNameOct(spellMidi(start))}〜</span>
            <button className="ghost" onClick={() => setStart((s) => Math.min(72, s + 12))} disabled={start >= 72}>
              ▶
            </button>
          </span>
        )}
      </div>
      <Keyboard
        start={start}
        octaves={octaves}
        marks={marks}
        label={(m) => labels.get(m) ?? (m % 12 === 0 ? noteNameOct(spellMidi(m)) : null)}
        onPress={press}
        height="170px"
      />
    </div>
  );
}

/** 音程の早見表 */
export function IntervalTable() {
  return (
    <div className="table-wrap">
      <table className="table interval-table">
        <thead>
          <tr>
            <th>半音</th>
            <th>音程</th>
            <th>C から</th>
            <th>メモ</th>
          </tr>
        </thead>
        <tbody>
          {INTERVAL_TABLE.map(({ semitones: semi, name, hint: memo }) => {
            const r = readTwoKeys(60, 60 + semi);
            const important = semi === 3 || semi === 4 || semi === 7;
            return (
              <tr key={semi} className={important ? 'important' : ''}>
                <td className="num">{semi}</td>
                <td>{name}</td>
                <td className="nowrap">
                  C–{noteNameOct(r.upper).replace(/\d+$/, '')}
                  {semi === 12 && '（上）'}
                  <button className="ghost tiny" onClick={() => void playNotes([60, 60 + semi], 'both')} aria-label={`${name}を鳴らす`}>
                    ▶
                  </button>
                </td>
                <td className="small muted">{memo}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
