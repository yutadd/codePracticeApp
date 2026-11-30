// ⓪教科書：章の一覧、章（説明 → 触る → 小テスト）、音程のものさし
import { Fragment, useEffect, useMemo, useState } from 'react';
import { KeyMark, Keyboard } from '../components/Keyboard';
import { IntervalTable, playNotes, TwoKeyExplorer } from '../components/TwoKeyExplorer';
import { CHAPTERS, chapterById, isChapterOpen, PARTS } from '../lessons/index';
import { Chapter, PASS_RATE, Question } from '../lessons/types';
import { mod12 } from '../music/theory';
import { recordLesson, updateProgress, useProgress } from '../store/progress';

/** **太字** を <b> にする */
function Rich({ text }: { text: string }) {
  const parts = text.split('**');
  return (
    <>
      {parts.map((t, i) => (i % 2 === 1 ? <b key={i}>{t}</b> : <Fragment key={i}>{t}</Fragment>))}
    </>
  );
}

const KB_START = 48; // C3
const KB_OCTAVES = 2;

// ---- 章の一覧 ----

interface HomeProps {
  onBack: () => void;
  onOpen: (id: string) => void;
  onRuler: () => void;
}

export function TextbookHome({ onBack, onOpen, onRuler }: HomeProps) {
  const p = useProgress();
  const unlockAll = p.settings.unlockAll;
  return (
    <div className="screen textbook">
      <header className="bar">
        <button className="ghost" onClick={onBack}>
          ← 戻る
        </button>
        <h2>教科書</h2>
        <span className="spacer" />
        <button className="ghost" onClick={onRuler}>
          📏 ものさし
        </button>
      </header>
      <p className="small muted">
        丸暗記ではなく、少しの規則から導けるようになるための教科書です。各章は「説明 → 鍵盤で触る → 小テスト（見て答える・聞いて答える）」の順に進み、正解率
        {Math.round(PASS_RATE * 100)}%以上で次の章が開きます。
      </p>
      {PARTS.map((part) => {
        const chapters = CHAPTERS.filter((c) => c.part === part.part);
        return (
          <section key={part.part} className={`part-card ${part.ready ? '' : 'locked'}`}>
            <h3>
              第{part.part}部　{part.title}
            </h3>
            {!part.ready && <p className="small muted">準備中</p>}
            <div className="chapter-list">
              {chapters.map((ch) => {
                const open = isChapterOpen(p.lessons, ch.id, unlockAll);
                const l = p.lessons[ch.id];
                return (
                  <button key={ch.id} className={`chapter-btn ${l?.cleared ? 'cleared' : ''}`} disabled={!open} onClick={() => onOpen(ch.id)}>
                    <span className="chapter-num">{ch.number}</span>
                    <span className="chapter-text">
                      <span className="chapter-title">
                        {open ? '' : '🔒 '}
                        {ch.title}
                      </span>
                      <span className="small muted">{ch.summary}</span>
                    </span>
                    <span className="chapter-status small">
                      {l?.cleared ? '✓ クリア' : l ? `最高 ${Math.round(l.best * 100)}%` : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

// ---- 章 ----

type Tab = 'learn' | 'touch' | 'quiz';

interface LessonProps {
  id: string;
  onBack: () => void;
  onNext: (id: string) => void;
}

export function Lesson({ id, onBack, onNext }: LessonProps) {
  const ch = chapterById(id);
  const [tab, setTab] = useState<Tab>('learn');
  const [page, setPage] = useState(0);
  // 小テストを始めるたびに作り直す
  const [quizKey, setQuizKey] = useState(0);
  if (!ch) {
    return (
      <div className="screen">
        <header className="bar">
          <button className="ghost" onClick={onBack}>
            ← 戻る
          </button>
        </header>
        <p>この章は見つかりません。</p>
      </div>
    );
  }
  const idx = CHAPTERS.indexOf(ch);
  const next = CHAPTERS[idx + 1];

  return (
    <div className="screen lesson">
      <header className="bar">
        <button className="ghost" onClick={onBack}>
          ← 一覧
        </button>
        <h2 className="lesson-title">
          {ch.number} {ch.title}
        </h2>
      </header>
      <nav className="lesson-tabs" role="tablist">
        {(
          [
            ['learn', '① 説明'],
            ['touch', '② 触る'],
            ['quiz', '③ 小テスト'],
          ] as [Tab, string][]
        ).map(([t, label]) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            className={tab === t ? 'primary' : ''}
            onClick={() => {
              if (t === 'quiz' && tab !== 'quiz') setQuizKey((k) => k + 1);
              setTab(t);
            }}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === 'learn' && (
        <LearnPages
          ch={ch}
          page={page}
          setPage={setPage}
          onDone={() => setTab('touch')}
        />
      )}
      {tab === 'touch' && (
        <div className="lesson-body">
          <p className="small">{ch.touchHint}</p>
          <TwoKeyExplorer key={ch.id} mode={ch.touch} start={KB_START} octaves={KB_OCTAVES} />
          {ch.touch === 'ruler' && (
            <details className="table-details">
              <summary>音程の早見表</summary>
              <IntervalTable />
            </details>
          )}
          <div className="row lesson-nav">
            <button onClick={() => setTab('learn')}>← 説明</button>
            <span className="spacer" />
            <button
              className="primary"
              onClick={() => {
                setQuizKey((k) => k + 1);
                setTab('quiz');
              }}
            >
              小テストへ →
            </button>
          </div>
        </div>
      )}
      {tab === 'quiz' && (
        <Quiz
          key={quizKey}
          ch={ch}
          next={next}
          onRetry={() => setQuizKey((k) => k + 1)}
          onNext={next ? () => onNext(next.id) : undefined}
          onBack={onBack}
          onReview={() => {
            setPage(0);
            setTab('learn');
          }}
        />
      )}
    </div>
  );
}

function LearnPages({ ch, page, setPage, onDone }: { ch: Chapter; page: number; setPage: (n: number) => void; onDone: () => void }) {
  const pg = ch.pages[page];
  const demoMarks = new Map<number, KeyMark>();
  pg.demo?.notes.forEach((m) => demoMarks.set(m, 'lit'));
  const last = page === ch.pages.length - 1;
  return (
    <div className="lesson-body">
      <div className="page-dots small muted">
        {page + 1} / {ch.pages.length}
      </div>
      <h3 className="page-title">{pg.title}</h3>
      {pg.body.map((t, i) => (
        <p key={i} className="page-text">
          <Rich text={t} />
        </p>
      ))}
      {pg.intervalTable && <IntervalTable />}
      {pg.demo && (
        <div className="demo">
          <Keyboard start={KB_START} octaves={KB_OCTAVES} marks={demoMarks} height="120px" />
          <button onClick={() => void playNotes(pg.demo!.notes, pg.demo!.play)}>▶ 鳴らす</button>
        </div>
      )}
      <div className="row lesson-nav">
        <button onClick={() => setPage(page - 1)} disabled={page === 0}>
          ← 前へ
        </button>
        <span className="spacer" />
        {last ? (
          <button className="primary" onClick={onDone}>
            触ってみる →
          </button>
        ) : (
          <button className="primary" onClick={() => setPage(page + 1)}>
            次へ →
          </button>
        )}
      </div>
    </div>
  );
}

// ---- 小テスト ----

interface QuizProps {
  ch: Chapter;
  next?: Chapter;
  onRetry: () => void;
  onNext?: () => void;
  onBack: () => void;
  onReview: () => void;
}

function Quiz({ ch, next, onRetry, onNext, onBack, onReview }: QuizProps) {
  const questions = useMemo(() => ch.makeQuiz(), [ch]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [tapped, setTapped] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState<{ accuracy: number; newlyCleared: boolean } | null>(null);
  const q: Question | undefined = questions[i];
  const answered = picked !== null || tapped !== null;
  const right =
    q && answered ? (q.keyAnswer ? tapped !== null && mod12(tapped) === q.keyAnswer.pc : picked === q.answer) : false;

  // 聞いて答える問題は、出たときに鳴らす
  useEffect(() => {
    if (!q || q.kind !== 'hear' || !q.play) return;
    const t = window.setTimeout(() => void playNotes(q.play!.notes, q.play!.mode), 350);
    return () => window.clearTimeout(t);
  }, [q]);

  const settle = (ok: boolean) => {
    if (ok) setCorrect((c) => c + 1);
    // 見て答える問題は、答えたあとに音を鳴らして響きと結びつける
    if (q?.kind === 'see' && q.play) void playNotes(q.play.notes, q.play.mode);
  };
  const choose = (k: number) => {
    if (answered || !q) return;
    setPicked(k);
    settle(k === q.answer);
  };
  const tapKey = (m: number) => {
    if (answered || !q?.keyAnswer) return;
    setTapped(m);
    settle(mod12(m) === q.keyAnswer.pc);
  };
  const advance = () => {
    if (i + 1 < questions.length) {
      setI(i + 1);
      setPicked(null);
      setTapped(null);
      return;
    }
    const accuracy = correct / questions.length;
    let newlyCleared = false;
    updateProgress((p) => {
      newlyCleared = recordLesson(p, ch.id, accuracy, PASS_RATE);
    });
    setDone({ accuracy, newlyCleared });
  };

  if (done) {
    const pass = done.accuracy >= PASS_RATE;
    return (
      <div className="lesson-body quiz-result">
        <div className={`result-big ${pass ? 'ok' : 'ng-text'}`}>
          {Math.round(done.accuracy * 100)}%
        </div>
        <p>
          {questions.length}問中 {correct}問 正解。
          {pass
            ? '合格です！'
            : done.accuracy >= PASS_RATE - 0.15
              ? `合格まであと少しです（${Math.round(PASS_RATE * 100)}%以上で合格）。`
              : `合格は${Math.round(PASS_RATE * 100)}%以上です。間違えた問題の解説を思い出しながら、説明や「触る」で確かめてから、もう一度挑戦してみましょう。`}
        </p>
        {done.newlyCleared && next && (
          <p className="ok">
            次の章「{next.number} {next.title}」が開きました。
          </p>
        )}
        {done.newlyCleared && !next && <p className="ok">第1部はここまでです。続きの部は準備中です。</p>}
        <div className="row">
          <button onClick={onRetry}>もう一度</button>
          {!pass && <button onClick={onReview}>説明を読み直す</button>}
          {pass && onNext && (
            <button className="primary" onClick={onNext}>
              次の章へ →
            </button>
          )}
          <button className="ghost" onClick={onBack}>
            章の一覧
          </button>
        </div>
      </div>
    );
  }
  if (!q) return null;

  // 鍵盤の表示：問題で示す音、答えたあとは答え合わせ
  const marks = new Map<number, KeyMark>();
  const labels = new Map<number, string>();
  if (q.kind === 'see' || answered) {
    (q.show ?? []).forEach((m) => marks.set(m, 'lit'));
    Object.entries(q.labels ?? {}).forEach(([m, l]) => labels.set(Number(m), l));
  }
  if (answered) {
    (q.reveal ?? []).forEach((m) => marks.set(m, 'correct'));
    Object.entries(q.revealLabels ?? {}).forEach(([m, l]) => labels.set(Number(m), l));
    if (tapped !== null) marks.set(tapped, right ? 'correct' : 'wrong');
  }
  const showKeyboard = q.kind === 'see' || q.keyAnswer || (answered && q.reveal);

  return (
    <div className="lesson-body quiz">
      <div className="row quiz-head">
        <span className="small muted">
          問題 {i + 1} / {questions.length}
        </span>
        <span className={`quiz-kind ${q.kind}`}>{q.kind === 'hear' ? '👂 聞いて答える' : '👀 見て答える'}</span>
        <span className="spacer" />
        <span className="small muted">正解 {correct}</span>
      </div>
      <p className="quiz-prompt">{q.prompt}</p>
      {q.kind === 'hear' && q.play && (
        <div className="row">
          <button onClick={() => void playNotes(q.play!.notes, q.play!.mode)}>🔊 もう一度聞く</button>
        </div>
      )}
      {showKeyboard ? (
        <Keyboard
          start={KB_START}
          octaves={KB_OCTAVES}
          marks={marks}
          label={(m) => labels.get(m) ?? null}
          onPress={q.keyAnswer && !answered ? tapKey : undefined}
          height="140px"
        />
      ) : (
        <div className="keyboard-placeholder small muted">（答えると鍵盤に表示します）</div>
      )}
      {q.choices && (
        <div className={`choices n${q.choices.length}`}>
          {q.choices.map((c, k) => (
            <button
              key={c}
              className={`choice ${answered && k === q.answer ? 'right' : ''} ${answered && k === picked && k !== q.answer ? 'wrong' : ''}`}
              onClick={() => choose(k)}
              disabled={answered}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      {q.keyAnswer && !answered && <p className="small muted">画面の鍵盤で答えてください（オクターブは問いません）。</p>}
      {answered && (
        <div className={`feedback ${right ? 'ok-box' : 'ng-box'}`}>
          <b>{right ? '正解！' : `不正解${q.keyAnswer ? `（答え：${q.keyAnswer.name}）` : `（答え：${q.choices![q.answer!]}）`}`}</b>
          <p>{q.explain}</p>
          <div className="row">
            {q.play && <button onClick={() => void playNotes(q.play!.notes, q.play!.mode)}>▶ 聞き直す</button>}
            <span className="spacer" />
            <button className="primary" onClick={advance}>
              {i + 1 < questions.length ? '次へ →' : '結果を見る'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ---- 音程のものさし ----

export function Ruler({ onBack }: { onBack: () => void }) {
  return (
    <div className="screen ruler">
      <header className="bar">
        <button className="ghost" onClick={onBack}>
          ← 戻る
        </button>
        <h2>音程のものさし</h2>
      </header>
      <p className="small muted">
        鍵を2つ押すと、文字の数（度数）と半音の数から音程を読みます。度数は文字を数え、完全・長・短などは半音の数で決まります。
      </p>
      <TwoKeyExplorer mode="ruler" start={48} octaves={2} shiftable />
      <h3>早見表</h3>
      <IntervalTable />
    </div>
  );
}
