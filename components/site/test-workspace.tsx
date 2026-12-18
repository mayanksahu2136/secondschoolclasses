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
import type { AttemptResult, AttemptStart } from '@/lib/types';
import { cn } from '@/lib/utils';

type Phase = 'gate' | 'loading' | 'running' | 'submitting' | 'result' | 'error';

export function TestWorkspace() {
  const routeParams = useParams();
  const searchParams = useSearchParams();
  const routeId = typeof routeParams?.id === 'string' ? routeParams.id : '';
  const testId = routeId || searchParams.get('test') || '';

  const [phase, setPhase] = useState<Phase>('gate');
  const [error, setError] = useState('');
  const [start, setStart] = useState<AttemptStart | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const submittedRef = useRef(false);

  useEffect(() => {
    const token = getStudentToken();
    apiAuthGet(token, true)
      .then((student) => {
        if (student?.full_name) {
          setName((prev) => (prev ? prev : student.full_name));
        }
      })
      .catch(() => {});
  }, []);

  const startTest = useCallback(async () => {
    if (name.trim().length < 2) {
      setNameError('Please enter your full name');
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
        body: JSON.stringify({
          testId,
          studentName: name.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || `Request failed (${res.status})`);
      }
      const data = json as AttemptStart;
      setStart(data);
      setSecondsLeft(
        Math.max(0, Math.round((new Date(data.deadline_at).getTime() - Date.now()) / 1000))
      );
      setAnswers({});
      setMarked({});
      setCurrent(0);
      setPhase('running');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the test');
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
        const data = await callApi<AttemptResult>('submit-test', payload);
        setResult(data);
        setPhase('result');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Submission failed');
        setPhase('result');
        submittedRef.current = false;
      }
    },
    [start, answers]
  );

  // Server-anchored countdown with auto-submit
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

  const mmss = useMemo(() => {
    const m = Math.floor(secondsLeft / 60);
    const s = secondsLeft % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [secondsLeft]);

  const lowTime = secondsLeft <= 60 && phase === 'running';

  if (!testId) {
    return (
      <div className="container-wide py-24 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-warning" />
        <h1 className="mt-4 text-xl font-extrabold">No test selected</h1>
        <p className="mt-2 text-sm text-muted-foreground">Pick a test from the Test Series page.</p>
        <Link href="/test-series" className="mt-5 inline-block">
          <Button>Browse Test Series</Button>
        </Link>
      </div>
    );
  }

  /* ---------- GATE ---------- */
  if (phase === 'gate' || phase === 'loading') {
    return (
      <div className="container-wide max-w-lg py-16">
        <Card>
          <CardContent className="pt-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/8">
              <Play className="h-6 w-6 text-primary" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold">Start Your Test</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Enter your name to begin. Your timer starts on the server the moment the test is
              created, and the test auto-submits when time runs out. One attempt per student.
            </p>
            <div className="mt-6 space-y-2 text-left">
              <Label htmlFor="student-name">Your Full Name</Label>
              <Input
                id="student-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Aarav Sharma"
                onKeyDown={(e) => e.key === 'Enter' && startTest()}
              />
              {nameError && <p className="text-xs font-medium text-destructive">{nameError}</p>}
            </div>
            {error && (
              <p className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            <Button
              size="lg"
              className="mt-6 w-full font-bold"
              onClick={startTest}
              disabled={phase === 'loading'}
            >
              {phase === 'loading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Preparing your test…
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Start Test
                </>
              )}
            </Button>
            <Link href="/test-series" className="mt-4 inline-block text-sm font-semibold text-secondary hover:underline">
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
    return (
      <div className="container-wide max-w-3xl py-12">
        <Card>
          <CardContent className="pt-8 text-center">
            <CheckCircle2 className={cn('mx-auto h-14 w-14', pct >= 60 ? 'text-success' : 'text-warning')} />
            <h1 className="mt-3 text-2xl font-extrabold">Test Submitted</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Your answers were evaluated on our servers.
            </p>
            <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-3">
              <div className="rounded-2xl bg-primary p-4 text-white">
                <p className="text-3xl font-extrabold">
                  {a.score} / {a.total_marks}
                </p>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/70">Score</p>
              </div>
              <div className="rounded-2xl bg-secondary p-4 text-white">
                <p className="text-3xl font-extrabold">{pct}%</p>
                <p className="text-xs font-semibold uppercase tracking-wide text-white/70">Percentage</p>
              </div>
            </div>
            <div className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border p-3">
                <p className="text-lg font-extrabold text-success">{a.correct_count}</p>
                <p className="text-[11px] font-semibold text-muted-foreground">Correct</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-lg font-extrabold text-destructive">{a.wrong_count}</p>
                <p className="text-[11px] font-semibold text-muted-foreground">Incorrect</p>
              </div>
              <div className="rounded-xl border p-3">
                <p className="text-lg font-extrabold text-muted-foreground">{a.unanswered_count}</p>
                <p className="text-[11px] font-semibold text-muted-foreground">Skipped</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <h2 className="mt-10 text-xl font-extrabold">Answer Analysis</h2>
        <div className="mt-4 space-y-4">
          {result.answers.map((ans, i) => {
            const question = questions.find((qq) => qq.id === ans.question_id);
            if (!question) return null;
            const opts = [question.option_a, question.option_b, question.option_c, question.option_d];
            const labels = ['A', 'B', 'C', 'D'];
            return (
              <Card key={ans.question_id}>
                <CardContent className="pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[14px] font-bold">
                      {i + 1}. {question.question_text}
                    </p>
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
                        {oi + 1 === ans.correct_option && ' (correct answer)'}
                        {oi + 1 === ans.chosen_option && oi + 1 !== ans.correct_option && ' (your answer)'}
                      </div>
                    ))}
                  </div>
                  {ans.explanation && (
                    <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-[13px] text-muted-foreground">
                      <span className="font-bold text-foreground">Explanation: </span>
                      {ans.explanation}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
        <div className="mt-8 text-center">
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
    <div className="container-wide max-w-4xl py-8">
      {/* Header bar */}
      <div className="sticky top-16 z-30 -mx-4 mb-6 flex items-center justify-between gap-4 border-b bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-5">
        <div>
          <p className="text-sm font-extrabold sm:text-[15px]">{start?.test.title}</p>
          <p className="text-xs text-muted-foreground">
            Question {current + 1} of {questions.length} - {answeredCount} answered
          </p>
        </div>
        <div
          className={cn(
            'flex items-center gap-2 rounded-xl px-3.5 py-2 font-extrabold tabular-nums',
            lowTime ? 'animate-pulse bg-destructive text-white' : 'bg-primary text-white'
          )}
          aria-live="polite"
        >
          <Timer className="h-4 w-4" />
          {mmss}
        </div>
      </div>

      <Progress value={(answeredCount / Math.max(questions.length, 1)) * 100} className="mb-6" />

      {/* Question card */}
      {q && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between gap-3">
              <p className="text-[15.5px] font-bold leading-relaxed">
                {current + 1}. {q.question_text}
              </p>
              <button
                onClick={() => setMarked((m) => ({ ...m, [q.id]: !m[q.id] }))}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors',
                  marked[q.id]
                    ? 'border-gold bg-gold/10 text-[#8a5b00]'
                    : 'text-muted-foreground hover:border-gold/50'
                )}
                aria-pressed={!!marked[q.id]}
              >
                <Bookmark className="h-3.5 w-3.5" />
                {marked[q.id] ? 'Marked' : 'Mark for review'}
              </button>
            </div>
            <div className="mt-5 grid gap-2.5">
              {([['A', q.option_a], ['B', q.option_b], ['C', q.option_c], ['D', q.option_d]] as const).map(
                ([label, text]) => {
                  const selected = answers[q.id] === ['A', 'B', 'C', 'D'].indexOf(label) + 1;
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() =>
                        setAnswers((a) => {
                          const next = { ...a };
                          if (next[q.id] === ['A', 'B', 'C', 'D'].indexOf(label) + 1) delete next[q.id];
                          else next[q.id] = ['A', 'B', 'C', 'D'].indexOf(label) + 1;
                          return next;
                        })
                      }
                      className={cn(
                        'flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-[14px] transition-all hover:border-primary/50',
                        selected
                          ? 'border-primary bg-primary/5 font-bold text-primary option-pressed'
                          : 'text-foreground'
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

      {/* Navigation */}
      <div className="mt-6 flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
          disabled={current === 0}
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        {current < questions.length - 1 ? (
          <Button onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} className="font-bold">
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={() => setConfirmOpen(true)} className="bg-success font-bold hover:bg-success/90">
            <Flag className="h-4 w-4" /> Submit Test
          </Button>
        )}
      </div>

      {/* Question palette */}
      <div className="mt-8 rounded-2xl border bg-card p-4">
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
                onClick={() => setCurrent(i)}
                aria-label={`Go to question ${i + 1}`}
                className={cn(
                  'relative h-9 w-9 rounded-lg text-xs font-extrabold transition-colors',
                  i === current
                    ? 'bg-primary text-white'
                    : isMarked
                      ? 'bg-gold/20 text-[#8a5b00] ring-1 ring-gold'
                      : answered
                        ? 'bg-success/15 text-success ring-1 ring-success'
                        : 'bg-muted text-muted-foreground hover:bg-muted/70'
                )}
              >
                {i + 1}
                {isMarked && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-gold ring-2 ring-white" />
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] font-semibold text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-success/60" /> Answered ({answeredCount})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-gold/70" /> Marked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" /> Not answered
          </span>
        </div>
      </div>

      {/* Submit confirm */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit your test?</DialogTitle>
            <DialogDescription>
              You have answered {answeredCount} of {questions.length} questions.
              {questions.length - answeredCount > 0 &&
                ` ${questions.length - answeredCount} unanswered question(s) will be marked incorrect.`}{' '}
              Submission is final.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Keep Working
            </Button>
            <Button className="bg-success font-bold hover:bg-success/90" onClick={() => { setConfirmOpen(false); void submit(false); }} disabled={phase === 'submitting'}>
              {phase === 'submitting' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
                </>
              ) : (
                'Submit Now'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
