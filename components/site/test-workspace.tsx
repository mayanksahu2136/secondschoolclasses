'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  ListChecks,
  Loader2,
  Play,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { callApi } from '@/lib/api';
import { getStudentToken, apiAuthGet } from '@/components/student/auth-forms';
import { cn } from '@/lib/utils';

type Phase = 'gate' | 'loading' | 'running' | 'submitting' | 'result';

type RunnerQuestion = {
  id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  marks: number;
  negative_marks?: number;
  image_url?: string;
};

type RunnerStart = {
  attempt_token: string;
  deadline_at: string;
  test: {
    id: string;
    title: string;
    duration_minutes: number;
    instructions?: string;
    negative_marking_note?: string;
    total_marks?: number;
    passing_marks?: number;
  };
  questions: RunnerQuestion[];
};

type RunnerResult = {
  attempt: {
    id: string;
    score: number;
    total_marks: number;
    percentage: number;
    correct_count: number;
    wrong_count: number;
    unanswered_count: number;
    time_taken_seconds?: number;
    passed?: boolean | null;
    rank?: number | null;
    total_participants?: number | null;
  };
  answer_key_released?: boolean;
  show_answer_key?: string;
  leaderboard?: { student_name: string; score: number; percentage: number }[];
  answers: {
    question_id: string;
    chosen_option: number | null;
    is_correct: boolean | null;
    correct_option: number | null;
    explanation: string;
  }[];
};

function formatDuration(sec?: number) {
  if (!sec || sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export function TestWorkspace() {
  const routeParams = useParams();
  const searchParams = useSearchParams();
  const routeId = typeof routeParams?.id === 'string' ? routeParams.id : '';
  const testId = routeId || searchParams.get('test') || '';

  const [phase, setPhase] = useState<Phase>('gate');
  const [error, setError] = useState('');
  const [start, setStart] = useState<RunnerStart | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<RunnerResult | null>(null);
  const submittedRef = useRef(false);

  const storageKey = start ? `ssc_attempt_${start.attempt_token}` : '';

  useEffect(() => {
    const token = getStudentToken();
    apiAuthGet(token, true)
      .then((student) => {
        if (student?.full_name) setName((prev) => prev || student.full_name);
      })
      .catch(() => {});
  }, []);

  // Auto-save answers & review flags locally to protect against glitches
  useEffect(() => {
    if (phase !== 'running' || !storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ answers, marked }));
    } catch {}
  }, [answers, marked, phase, storageKey]);

  // Warn before accidental navigation during an active test
  useEffect(() => {
    if (phase !== 'running') return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [phase]);

  const startTest = useCallback(async () => {
    if (name.trim().length < 2) {
      setNameError('Enter your full name.');
      return;
    }
    setNameError('');
    setPhase('loading');
    setError('');
    try {
      const token = getStudentToken();
      const res = await fetch('/api/start-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'same-origin',
        body: JSON.stringify({ testId, studentName: name.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || `Request failed (${res.status})`);
      const data = json as RunnerStart;
      setStart(data);
      setSecondsLeft(Math.max(0, Math.round((new Date(data.deadline_at).getTime() - Date.now()) / 1000)));
      setAnswers({});
      setMarked({});
      setCurrent(0);
      setPhase('running');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the test.');
      setPhase('gate');
    }
  }, [testId, name]);

  const submit = useCallback(
    async (auto = false) => {
      if (!start || submittedRef.current) return;
      submittedRef.current = true;
      setPhase('submitting');
      try {
        const payload = {
          attemptToken: start.attempt_token,
          autoSubmitted: auto,
          answers: start.questions.map((q) => ({
            questionId: q.id,
            chosenOption: answers[q.id] ?? null,
          })),
        };
        const data = await callApi<RunnerResult>('submit-test', payload);
        try {
          localStorage.removeItem(`ssc_attempt_${start.attempt_token}`);
        } catch {}
        setResult(data);
        setPhase('result');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Submission failed.');
        setPhase('result');
        submittedRef.current = false;
      }
    },
    [start, answers]
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(id);
          void submit(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [phase, submit]);

  const questions = start?.questions || [];
  const q = questions[current];
  const answeredCount = Object.keys(answers).length;
  const markedCount = Object.values(marked).filter(Boolean).length;

  const mmss = useMemo(() => {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [secondsLeft]);

  const lowTime = secondsLeft <= 60 && phase === 'running';

  if (!testId) {
    return (
      <div className="container-wide py-20 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-warning" />
        <h1 className="mt-4 text-xl font-extrabold">No test selected</h1>
        <Link href="/test-series" className="mt-5 inline-block">
          <Button>Browse Test Series</Button>
        </Link>
      </div>
    );
  }

  /* ---------- GATE ---------- */
  if (phase === 'gate' || phase === 'loading') {
    return (
      <div className="container-wide max-w-md py-16">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
              <Play className="h-5 w-5 text-primary" />
            </div>
            <h1 className="mt-4 text-xl font-extrabold">Start Test</h1>
            <div className="mt-5 space-y-2 text-left">
              <Label htmlFor="student-name">Full Name</Label>
              <Input
                id="student-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                onKeyDown={(e) => e.key === 'Enter' && startTest()}
              />
              {nameError && <p className="text-xs font-medium text-destructive">{nameError}</p>}
            </div>
            {error && (
              <p role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">
                {error}
              </p>
            )}
            <Button size="lg" className="mt-5 w-full font-bold" onClick={startTest} disabled={phase === 'loading'}>
              {phase === 'loading' ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Starting…</>
              ) : (
                <><Play className="h-4 w-4" /> Start Test</>
              )}
            </Button>
            <Link href="/test-series" className="mt-4 inline-block text-xs font-semibold text-secondary hover:underline">
              Back to Test Series
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  /* ---------- RESULT ---------- */
  if (phase === 'result' && result) {
    const a = result.attempt;
    const pct = Math.round(a.percentage);
    const released = result.answer_key_released !== false;
    return (
      <div className="container-wide max-w-3xl space-y-6 py-10">
        <Card>
          <CardContent className="pt-8 text-center">
            <CheckCircle2 className={cn('mx-auto h-12 w-12', pct >= 60 ? 'text-success' : 'text-warning')} />
            <h1 className="mt-3 text-2xl font-extrabold">Result Summary</h1>
            {a.passed !== null && a.passed !== undefined && (
              <span className={cn('mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold', a.passed ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive')}>
                {a.passed ? 'Passed' : 'Needs Improvement'}
              </span>
            )}
            <div className="mx-auto mt-6 grid max-w-md grid-cols-2 gap-3">
              <div className="rounded-2xl bg-primary p-4 text-white">
                <p className="text-3xl font-extrabold">{a.score} / {a.total_marks}</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/70">Score</p>
              </div>
              <div className="rounded-2xl bg-secondary p-4 text-white">
                <p className="text-3xl font-extrabold">{pct}%</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/70">Percentage</p>
              </div>
            </div>
            <div className="mx-auto mt-4 grid max-w-lg grid-cols-2 gap-2 text-center sm:grid-cols-4">
              <div className="rounded-xl border p-3">
                <p className="text-lg font-extrabold text-success">{a.correct_count}</p>
                <p className="text-[11px] text-muted-foreground">Correct</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-lg font-extrabold text-destructive">{a.wrong_count}</p>
                <p className="text-[11px] text-muted-foreground">Incorrect</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-lg font-extrabold text-muted-foreground">{a.unanswered_count}</p>
                <p className="text-[11px] text-muted-foreground">Skipped</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="flex items-center justify-center gap-1 text-base font-extrabold text-primary">
                  <Clock className="h-3.5 w-3.5" /> {formatDuration(a.time_taken_seconds)}
                </p>
                <p className="text-[11px] text-muted-foreground">Time Taken</p>
              </div>
            </div>
            {a.rank && (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-800">
                <Trophy className="h-3.5 w-3.5" /> Rank #{a.rank} of {a.total_participants}
              </p>
            )}
          </CardContent>
        </Card>

        {(result.leaderboard || []).length > 0 && (
          <Card>
            <CardContent className="pt-5">
              <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold">
                <Trophy className="h-4 w-4 text-amber-500" /> Leaderboard
              </h2>
              <div className="space-y-1.5 text-xs">
                {result.leaderboard!.map((l, i) => (
                  <div key={`${l.student_name}-${i}`} className="flex items-center justify-between rounded-lg border px-3 py-2">
                    <span className="font-bold">#{i + 1} {l.student_name}</span>
                    <span className="font-extrabold text-primary">{l.score} ({l.percentage}%)</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {released ? (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">Answer Analysis</h2>
            {result.answers.map((ans, i) => {
              const question = questions.find((qq) => qq.id === ans.question_id);
              if (!question) return null;
              const opts = [question.option_a, question.option_b, question.option_c, question.option_d];
              const labels = ['A', 'B', 'C', 'D'];
              return (
                <Card key={ans.question_id}>
                  <CardContent className="pt-5">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-[14px] font-bold">{i + 1}. {question.question_text}</p>
                      {ans.is_correct ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                      ) : ans.chosen_option == null ? (
                        <XCircle className="h-5 w-5 shrink-0 text-muted-foreground" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-destructive" />
                      )}
                    </div>
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {opts.map((opt, oi) => (
                        <div
                          key={oi}
                          className={cn(
                            'rounded-lg border px-3 py-2 text-[13px]',
                            oi + 1 === ans.correct_option
                              ? 'border-success bg-success/5 font-bold text-success'
                              : oi + 1 === ans.chosen_option
                                ? 'border-destructive bg-destructive/5 font-semibold text-destructive'
                                : 'text-muted-foreground'
                          )}
                        >
                          <span className="mr-1.5 font-extrabold">{labels[oi]}.</span> {opt}
                        </div>
                      ))}
                    </div>
                    {ans.explanation && (
                      <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground">
                        <strong className="text-foreground">Explanation: </strong>{ans.explanation}
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              Answer key is hidden by the teacher ({result.show_answer_key === 'after_close' ? 'available after the test closes' : 'not released'}).
            </CardContent>
          </Card>
        )}

        <div className="text-center">
          <Link href="/test-series">
            <Button variant="outline" className="font-bold">Back to Test Series</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (phase === 'result') {
    return (
      <div className="container-wide py-24 text-center">
        <p className="text-sm text-muted-foreground">{error || 'Submission failed.'}</p>
        <Link href="/test-series" className="mt-4 inline-block">
          <Button variant="outline">Back to Test Series</Button>
        </Link>
      </div>
    );
  }

  /* ---------- RUNNING / SUBMITTING ---------- */
  return (
    <div className="container-wide max-w-4xl py-6 sm:py-8">
      <div className="sticky top-16 z-30 -mx-4 mb-5 flex items-center justify-between gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold sm:text-[15px]">{start?.test.title}</p>
          <p className="text-xs text-muted-foreground">
            Q{current + 1}/{questions.length} · {answeredCount} answered
            {start?.test.negative_marking_note ? ` · ${start.test.negative_marking_note}` : ''}
          </p>
        </div>
        <div
          className={cn(
            'flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-extrabold tabular-nums',
            lowTime ? 'animate-pulse bg-destructive text-white' : 'bg-primary text-white'
          )}
          aria-live="polite"
        >
          <Timer className="h-4 w-4" />
          {mmss}
        </div>
      </div>

      <Progress value={(answeredCount / Math.max(questions.length, 1)) * 100} className="mb-5" />

      {q && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="mb-2 inline-block rounded bg-muted px-2 py-0.5 text-[11px] font-bold text-muted-foreground">
                  +{q.marks} {q.negative_marks ? `/ -${q.negative_marks}` : 'marks'}
                </span>
                <p className="text-[15.5px] font-bold leading-relaxed">
                  {current + 1}. {q.question_text}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMarked((m) => ({ ...m, [q.id]: !m[q.id] }))}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors',
                  marked[q.id]
                    ? 'border-amber-400 bg-amber-50 text-amber-800'
                    : 'text-muted-foreground hover:border-amber-300'
                )}
                aria-pressed={!!marked[q.id]}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {marked[q.id] ? 'Marked' : 'Review'}
              </button>
            </div>
            {q.image_url && (
              <div className="mt-4 overflow-hidden rounded-xl border bg-muted/30 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={q.image_url} alt="Question illustration" className="mx-auto max-h-64 rounded-lg object-contain" />
              </div>
            )}
            <div className="mt-5 grid gap-2.5">
              {([['A', q.option_a], ['B', q.option_b], ['C', q.option_c], ['D', q.option_d]] as const).map(
                ([label, text], idx) => {
                  const val = idx + 1;
                  const selected = answers[q.id] === val;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        setAnswers((a) => {
                          const next = { ...a };
                          if (next[q.id] === val) delete next[q.id];
                          else next[q.id] = val;
                          return next;
                        })
                      }
                      className={cn(
                        'flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-[14px] transition-all hover:border-primary/50',
                        selected ? 'border-primary bg-primary/5 font-bold text-primary option-pressed' : 'text-foreground'
                      )}
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-extrabold',
                          selected ? 'border-primary bg-primary text-white' : 'text-muted-foreground'
                        )}
                      >
                        {label}
                      </span>
                      {text}
                    </button>
                  );
                }
              )}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="mt-5 flex items-center justify-between gap-2">
        <Button variant="outline" onClick={() => setCurrent((c) => Math.max(0, c - 1))} disabled={current === 0}>
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        <div className="flex gap-2">
          {current < questions.length - 1 ? (
            <Button onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} className="font-bold">
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          ) : null}
          <Button onClick={() => setConfirmOpen(true)} className="bg-success font-bold hover:bg-success/90">
            <Flag className="h-4 w-4" /> Submit
          </Button>
        </div>
      </div>

      <div className="mt-7 rounded-2xl border bg-card p-4">
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
          <ListChecks className="h-4 w-4" /> Question Palette
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {questions.map((qq, i) => {
            const answered = !!answers[qq.id];
            const isMarked = !!marked[qq.id];
            return (
              <button
                key={qq.id}
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`Question ${i + 1}`}
                className={cn(
                  'relative h-9 w-9 rounded-lg text-xs font-extrabold transition-colors',
                  i === current
                    ? 'bg-primary text-white'
                    : isMarked
                      ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-400'
                      : answered
                        ? 'bg-success/15 text-success ring-1 ring-success'
                        : 'bg-muted text-muted-foreground hover:bg-muted/70'
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-semibold text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-success/70" /> Answered ({answeredCount})</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Review ({markedCount})</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /> Unanswered ({questions.length - answeredCount})</span>
        </div>
      </div>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit test?</DialogTitle>
            <DialogDescription>
              Answered: {answeredCount} · Review: {markedCount} · Skipped: {questions.length - answeredCount}. Skipped questions score 0 marks. Submission is final.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Keep Working</Button>
            <Button
              className="bg-success font-bold hover:bg-success/90"
              onClick={() => {
                setConfirmOpen(false);
                void submit(false);
              }}
              disabled={phase === 'submitting'}
            >
              {phase === 'submitting' ? <><Loader2 className="h-4 w-4 animate-spin" /> Submitting…</> : 'Submit Now'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
