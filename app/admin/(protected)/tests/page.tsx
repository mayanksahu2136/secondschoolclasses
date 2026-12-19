'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Eye,
  Layers,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  Unlock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { StepProgressBar } from '@/components/site/motion-primitives';
import { adminCrud } from '@/lib/admin-crud';
import { getAdminToken } from '@/lib/admin-auth';
import { toast } from 'sonner';

type SeriesRow = {
  id: string;
  title: string;
  slug: string;
  description: string;
  class_label: string;
  exam_name: string;
  published: boolean;
};

type BatchRow = { id: string; name: string; class_label: string; mode: string };

type TestRow = {
  id: string;
  series_id: string | null;
  series_title?: string;
  title: string;
  description: string;
  class_label: string;
  subject: string;
  duration_minutes: number;
  total_marks: number;
  passing_marks: number;
  sort_order: number;
  available_from: string | null;
  available_until: string | null;
  instructions: string;
  published: boolean;
  assigned_batch_ids?: string[];
  show_answer_key?: 'after_submit' | 'after_close' | 'never';
  show_leaderboard?: boolean;
  is_closed?: boolean;
  negative_marking_note?: string;
  question_count?: number;
  computed_marks?: number;
  attempt_count?: number;
  avg_percentage?: number | null;
};

type QuestionRow = {
  id: string;
  test_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: number;
  marks: number;
  negative_marks: number;
  explanation: string;
  image_url?: string;
  subject?: string;
  topic?: string;
  sort_order: number;
  source_test_title?: string;
};

const STEPS = [
  'Basic Details',
  'Settings',
  'Assign Batches',
  'Questions',
  'Review',
  'Publish',
] as const;

const emptyTest: Partial<TestRow> = {
  series_id: null,
  title: '',
  description: '',
  class_label: '',
  subject: '',
  duration_minutes: 30,
  total_marks: 0,
  passing_marks: 0,
  sort_order: 0,
  available_from: null,
  available_until: null,
  instructions: '',
  published: false,
  assigned_batch_ids: [],
  show_answer_key: 'after_submit',
  show_leaderboard: true,
  is_closed: false,
  negative_marking_note: '',
};

const emptySeries: Partial<SeriesRow> = {
  title: '',
  slug: '',
  description: '',
  class_label: '',
  exam_name: '',
  published: true,
};

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function getTestStatus(t: TestRow): { label: string; color: string } {
  if (t.is_closed) return { label: 'Closed', color: 'bg-slate-200 text-slate-700' };
  if (!t.published) return { label: 'Draft', color: 'bg-amber-100 text-amber-800' };
  const now = Date.now();
  if (t.available_until && new Date(t.available_until).getTime() < now) {
    return { label: 'Completed', color: 'bg-slate-200 text-slate-700' };
  }
  if (t.available_from && new Date(t.available_from).getTime() > now) {
    return { label: 'Scheduled', color: 'bg-blue-100 text-blue-800' };
  }
  return { label: 'Live', color: 'bg-success/15 text-success' };
}

function authHeaders(): Record<string, string> {
  const t = getAdminToken();
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (t) h.Authorization = `Bearer ${t}`;
  return h;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      cur += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export default function AdminTestsPage() {
  const [tests, setTests] = useState<TestRow[]>([]);
  const [series, setSeries] = useState<SeriesRow[]>([]);
  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingSeries, setEditingSeries] = useState<Partial<SeriesRow> | null>(null);

  // Guided 6-step builder state
  const [builderOpen, setBuilderOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Partial<TestRow>>(emptyTest);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [qLoading, setQLoading] = useState(false);

  // Question editor
  const [editingQ, setEditingQ] = useState<Partial<QuestionRow> | null>(null);

  // Question bank reuse modal
  const [bankOpen, setBankOpen] = useState(false);
  const [bankQuery, setBankQuery] = useState('');
  const [bankItems, setBankItems] = useState<QuestionRow[]>([]);
  const [bankSelected, setBankSelected] = useState<string[]>([]);

  // CSV import modal
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState('');

  // Results modal
  const [resultsTest, setResultsTest] = useState<TestRow | null>(null);
  const [resultsRows, setResultsRows] = useState<any[]>([]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tests-manage?section=list', {
        headers: authHeaders(),
        credentials: 'same-origin',
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j?.error || 'Could not load tests');
      setTests(j.tests || []);
      setSeries(j.series || []);
      setBatches(j.batches || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const loadQuestions = async (testId: string) => {
    setQLoading(true);
    try {
      const rows = await adminCrud<QuestionRow>({
        operation: 'select',
        table: 'questions',
        filters: { test_id: testId },
        data: { orderBy: 'sort_order', ascending: true },
      });
      setQuestions(rows);
    } finally {
      setQLoading(false);
    }
  };

  const openNewBuilder = () => {
    setDraft({ ...emptyTest });
    setQuestions([]);
    setStep(0);
    setBuilderOpen(true);
  };

  const openEditBuilder = async (t: TestRow, startStep = 0) => {
    setDraft({
      ...t,
      assigned_batch_ids: Array.isArray(t.assigned_batch_ids) ? t.assigned_batch_ids : [],
      available_from: toDatetimeLocal(t.available_from),
      available_until: toDatetimeLocal(t.available_until),
    });
    setStep(startStep);
    setBuilderOpen(true);
    await loadQuestions(t.id);
  };

  const saveDraftTest = async (overrides?: Partial<TestRow>): Promise<TestRow | null> => {
    const merged = { ...draft, ...overrides };
    if (!merged.title?.trim()) {
      toast.error('Test title is required.');
      setStep(0);
      return null;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        series_id: merged.series_id || null,
        title: merged.title.trim(),
        description: merged.description || '',
        class_label: merged.class_label || '',
        subject: merged.subject || '',
        duration_minutes: Math.max(1, Number(merged.duration_minutes) || 30),
        total_marks: Number(merged.total_marks) || questions.reduce((s, q) => s + (Number(q.marks) || 1), 0),
        passing_marks: Math.max(0, Number(merged.passing_marks) || 0),
        sort_order: Number(merged.sort_order) || 0,
        available_from: merged.available_from ? new Date(String(merged.available_from)).toISOString() : null,
        available_until: merged.available_until ? new Date(String(merged.available_until)).toISOString() : null,
        instructions: merged.instructions || '',
        published: Boolean(merged.published),
        assigned_batch_ids: Array.isArray(merged.assigned_batch_ids) ? merged.assigned_batch_ids : [],
        show_answer_key: merged.show_answer_key || 'after_submit',
        show_leaderboard: merged.show_leaderboard !== false,
        is_closed: Boolean(merged.is_closed),
        negative_marking_note: merged.negative_marking_note || '',
      };
      let saved: TestRow[];
      if (merged.id) {
        saved = await adminCrud<TestRow>({
          operation: 'update',
          table: 'tests',
          id: merged.id,
          data: payload,
        });
      } else {
        saved = await adminCrud<TestRow>({
          operation: 'insert',
          table: 'tests',
          data: payload,
        });
      }
      const row = saved[0];
      if (row) {
        setDraft((p) => ({
          ...p,
          ...row,
          available_from: toDatetimeLocal(row.available_from),
          available_until: toDatetimeLocal(row.available_until),
        }));
      }
      await loadAll();
      return row || null;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const nextStep = async () => {
    if (step === 0 && !draft.title?.trim()) {
      toast.error('Enter a test title to continue.');
      return;
    }
    if (step === 2 && !draft.id) {
      const saved = await saveDraftTest({ published: false });
      if (!saved) return;
      toast.success('Draft saved — now add questions.');
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  };

  const saveQuestion = async () => {
    if (!draft.id || !editingQ) return;
    if (
      !editingQ.question_text?.trim() ||
      !editingQ.option_a?.trim() ||
      !editingQ.option_b?.trim() ||
      !editingQ.option_c?.trim() ||
      !editingQ.option_d?.trim()
    ) {
      toast.error('Question and all 4 options (A–D) are required.');
      return;
    }
    const corr = Number(editingQ.correct_option || 1);
    if (![1, 2, 3, 4].includes(corr)) {
      toast.error('Select a valid correct answer (A–D).');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        test_id: draft.id,
        question_text: editingQ.question_text.trim(),
        option_a: editingQ.option_a.trim(),
        option_b: editingQ.option_b.trim(),
        option_c: editingQ.option_c.trim(),
        option_d: editingQ.option_d.trim(),
        correct_option: corr,
        marks: Math.max(0.25, Number(editingQ.marks) || 1),
        negative_marks: Math.max(0, Number(editingQ.negative_marks) || 0),
        explanation: editingQ.explanation || '',
        image_url: editingQ.image_url || '',
        subject: editingQ.subject || draft.subject || '',
        topic: editingQ.topic || '',
        sort_order: editingQ.id ? Number(editingQ.sort_order) || 0 : questions.length + 1,
      };
      if (editingQ.id) {
        await adminCrud({ operation: 'update', table: 'questions', id: editingQ.id, data: payload });
      } else {
        await adminCrud({ operation: 'insert', table: 'questions', data: payload });
      }
      setEditingQ(null);
      await loadQuestions(draft.id);
      const updatedTotal = questions.reduce((s, q) => s + (Number(q.marks) || 1), 0) + (editingQ.id ? 0 : payload.marks);
      setDraft((p) => ({ ...p, total_marks: updatedTotal }));
      toast.success('Question saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!draft.id || !confirm('Delete this question?')) return;
    await adminCrud({ operation: 'delete', table: 'questions', id });
    await loadQuestions(draft.id);
    toast.success('Question removed');
  };

  const moveQuestion = async (idx: number, dir: -1 | 1) => {
    if (!draft.id) return;
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[idx], next[target]] = [next[target], next[idx]];
    setQuestions(next);
    await fetch('/api/tests-manage', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'reorder-questions',
        testId: draft.id,
        orderedIds: next.map((q) => q.id),
      }),
    });
  };

  const loadBank = async (q = bankQuery) => {
    const res = await fetch(
      `/api/tests-manage?section=bank&excludeTestId=${encodeURIComponent(draft.id || '')}&search=${encodeURIComponent(q)}`,
      { headers: authHeaders(), credentials: 'same-origin' }
    );
    const j = await res.json().catch(() => ({}));
    setBankItems(j.questions || []);
  };

  const copySelectedFromBank = async () => {
    if (!draft.id || bankSelected.length === 0) return;
    const res = await fetch('/api/tests-manage', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'copy-from-bank',
        testId: draft.id,
        questionIds: bankSelected,
      }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.ok) {
      toast.success(`Added ${j.copied} question(s) from bank`);
      setBankSelected([]);
      setBankOpen(false);
      await loadQuestions(draft.id);
    } else {
      toast.error(j?.error || 'Could not copy');
    }
  };

  const importCsv = async () => {
    if (!draft.id) return;
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      toast.error('Paste CSV rows first.');
      return;
    }
    const startIdx = lines[0].toLowerCase().startsWith('question_text') ? 1 : 0;
    const parsed = lines.slice(startIdx).map((line) => {
      const cols = parseCsvLine(line);
      return {
        question_text: cols[0] || '',
        option_a: cols[1] || '',
        option_b: cols[2] || '',
        option_c: cols[3] || '',
        option_d: cols[4] || '',
        correct_option: Number(cols[5] || 1),
        marks: Number(cols[6] || 1),
        negative_marks: Number(cols[7] || 0),
        explanation: cols[8] || '',
        subject: draft.subject || '',
      };
    });
    const res = await fetch('/api/tests-manage', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'bulk-import-questions', testId: draft.id, questions: parsed }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(j?.error || 'Import failed');
      return;
    }
    toast.success(`Imported ${j.inserted} questions`);
    setCsvText('');
    setCsvOpen(false);
    await loadQuestions(draft.id);
  };

  const downloadCsvTemplate = () => {
    const sample = [
      'question_text,option_a,option_b,option_c,option_d,correct_option,marks,negative_marks,explanation',
      '"What is 2 + 2?",2,3,4,5,3,1,0.25,"Basic addition"',
    ].join('\n');
    const blob = new Blob([sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ssc-questions-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const duplicateTest = async (id: string) => {
    const res = await fetch('/api/tests-manage', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'duplicate-test', testId: id }),
    });
    if (res.ok) {
      toast.success('Test duplicated as draft');
      await loadAll();
    }
  };

  const toggleCloseTest = async (t: TestRow) => {
    const res = await fetch('/api/tests-manage', {
      method: 'POST',
      headers: authHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({ action: 'toggle-close', testId: t.id, is_closed: !t.is_closed }),
    });
    if (res.ok) {
      toast.success(t.is_closed ? 'Test reopened' : 'Test closed');
      await loadAll();
    }
  };

  const openResults = async (t: TestRow) => {
    setResultsTest(t);
    setResultsRows([]);
    const res = await fetch(`/api/tests-manage?section=results&testId=${encodeURIComponent(t.id)}`, {
      headers: authHeaders(),
      credentials: 'same-origin',
    });
    const j = await res.json().catch(() => ({}));
    setResultsRows(j.attempts || []);
  };

  const deleteTest = async (t: TestRow) => {
    if ((t.attempt_count || 0) > 0) {
      if (!confirm(`This test has ${t.attempt_count} submitted attempts. Deleting it removes those records. Consider closing it instead. Delete anyway?`)) return;
    } else if (!confirm(`Delete "${t.title}"?`)) {
      return;
    }
    await adminCrud({ operation: 'delete', table: 'tests', id: t.id });
    toast.success('Test deleted');
    await loadAll();
  };

  const saveSeries = async () => {
    if (!editingSeries?.title?.trim() || !editingSeries?.slug?.trim()) {
      toast.error('Title and slug are required');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...editingSeries };
      delete (payload as any).created_at;
      delete (payload as any).updated_at;
      if (payload.id) {
        await adminCrud({ operation: 'update', table: 'test_series', id: payload.id, data: payload });
      } else {
        await adminCrud({ operation: 'insert', table: 'test_series', data: payload });
      }
      setEditingSeries(null);
      await loadAll();
      toast.success('Series saved');
    } finally {
      setSaving(false);
    }
  };

  /* ---------- 6-STEP GUIDED BUILDER VIEW ---------- */
  if (builderOpen) {
    const computedMarks = questions.reduce((s, q) => s + (Number(q.marks) || 1), 0);
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => setBuilderOpen(false)}>
            <ArrowLeft className="h-4 w-4" /> All Tests
          </Button>
          <span className="text-xs font-bold text-muted-foreground">
            Step {step + 1} of {STEPS.length}: {STEPS[step]}
          </span>
        </div>

        <div className="space-y-3">
          <StepProgressBar current={step + 1} total={STEPS.length} />
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {STEPS.map((label, i) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  if (i > 2 && !draft.id) {
                    toast.error('Complete Step 1–3 to create draft first.');
                    return;
                  }
                  setStep(i);
                }}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  i === step
                    ? 'bg-primary text-white'
                    : i < step
                      ? 'bg-secondary/10 text-secondary'
                      : 'bg-muted text-muted-foreground'
                }`}
              >
                {i + 1}. {label}
              </button>
            ))}
          </div>
        </div>

        {(draft.attempt_count || 0) > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
            This test has {draft.attempt_count} student attempt(s). Existing results are preserved; duplicate the test for major changes.
          </div>
        )}

        <Card>
          <CardContent className="space-y-5 p-6">
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label>Test Title *</Label>
                  <Input
                    value={draft.title || ''}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g. Class 10 Quadratic Equations Mock Test"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Subject</Label>
                  <Input value={draft.subject || ''} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label>Class</Label>
                  <Input value={draft.class_label || ''} onChange={(e) => setDraft({ ...draft, class_label: e.target.value })} placeholder="Class 10" className="mt-1" />
                </div>
                <div className="sm:col-span-2">
                  <Label>Test Series (optional)</Label>
                  <select
                    className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm"
                    value={draft.series_id || ''}
                    onChange={(e) => setDraft({ ...draft, series_id: e.target.value || null })}
                  >
                    <option value="">Standalone Test</option>
                    {series.map((s) => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <Label>Instructions</Label>
                  <Textarea
                    rows={3}
                    value={draft.instructions || ''}
                    onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
                    className="mt-1"
                    placeholder="Short instructions shown before start..."
                  />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Duration (minutes)</Label>
                  <Input
                    type="number"
                    min={1}
                    value={draft.duration_minutes ?? 30}
                    onChange={(e) => setDraft({ ...draft, duration_minutes: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Passing Marks</Label>
                  <Input
                    type="number"
                    min={0}
                    value={draft.passing_marks ?? 0}
                    onChange={(e) => setDraft({ ...draft, passing_marks: Number(e.target.value) })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Available From</Label>
                  <Input
                    type="datetime-local"
                    value={String(draft.available_from || '')}
                    onChange={(e) => setDraft({ ...draft, available_from: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Available Until</Label>
                  <Input
                    type="datetime-local"
                    value={String(draft.available_until || '')}
                    onChange={(e) => setDraft({ ...draft, available_until: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Answer Key Release Rule</Label>
                  <select
                    className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm"
                    value={draft.show_answer_key || 'after_submit'}
                    onChange={(e) => setDraft({ ...draft, show_answer_key: e.target.value as any })}
                  >
                    <option value="after_submit">Show immediately after submit</option>
                    <option value="after_close">Show only after test is closed</option>
                    <option value="never">Never show answer key</option>
                  </select>
                </div>
                <div>
                  <Label>Negative Marking Note</Label>
                  <Input
                    value={draft.negative_marking_note || ''}
                    onChange={(e) => setDraft({ ...draft, negative_marking_note: e.target.value })}
                    placeholder="e.g. -0.25 per wrong answer"
                    className="mt-1"
                  />
                </div>
                <div className="flex items-center gap-3 sm:col-span-2">
                  <Switch
                    checked={draft.show_leaderboard !== false}
                    onCheckedChange={(v) => setDraft({ ...draft, show_leaderboard: v })}
                  />
                  <Label>Enable Rank &amp; Leaderboard</Label>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Leave unchecked to make open to all students, or select specific batches.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {batches.map((b) => {
                    const selected = (draft.assigned_batch_ids || []).includes(b.id);
                    return (
                      <label
                        key={b.id}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-sm font-semibold ${
                          selected ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() =>
                            setDraft((p) => {
                              const arr = p.assigned_batch_ids || [];
                              return {
                                ...p,
                                assigned_batch_ids: selected ? arr.filter((x) => x !== b.id) : [...arr, b.id],
                              };
                            })
                          }
                        />
                        <span>{b.name}</span>
                        <span className="ml-auto text-xs text-muted-foreground">{b.class_label}</span>
                      </label>
                    );
                  })}
                  {batches.length === 0 && (
                    <p className="text-xs text-muted-foreground">No batches created yet — test will be open to all students.</p>
                  )}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      setEditingQ({
                        question_text: '',
                        option_a: '',
                        option_b: '',
                        option_c: '',
                        option_d: '',
                        correct_option: 1,
                        marks: 1,
                        negative_marks: 0,
                        explanation: '',
                        image_url: '',
                        subject: draft.subject || '',
                        topic: '',
                      })
                    }
                  >
                    <Plus className="h-4 w-4" /> Add Question
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setBankOpen(true);
                      void loadBank('');
                    }}
                  >
                    <Database className="h-4 w-4" /> Question Bank
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setCsvOpen(true)}>
                    <Upload className="h-4 w-4" /> CSV Import
                  </Button>
                  <Button size="sm" variant="ghost" onClick={downloadCsvTemplate}>
                    <Download className="h-4 w-4" /> CSV Template
                  </Button>
                </div>

                {qLoading ? (
                  <div className="flex justify-center py-8"><Loader2 className="h-5 w-5 animate-spin" /></div>
                ) : questions.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                    No questions yet. Add manually, reuse from Question Bank, or import CSV.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {questions.map((q, idx) => (
                      <div key={q.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border p-3.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold">
                            {idx + 1}. {q.question_text}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Correct: Option {['A', 'B', 'C', 'D'][q.correct_option - 1]} · +{q.marks} / -{q.negative_marks}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button size="icon" variant="ghost" onClick={() => moveQuestion(idx, -1)} disabled={idx === 0} aria-label="Move up">
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => moveQuestion(idx, 1)} disabled={idx === questions.length - 1} aria-label="Move down">
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => setEditingQ(q)} aria-label="Edit">
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" onClick={() => deleteQuestion(q.id)} aria-label="Delete">
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="rounded-xl bg-muted/50 p-4 text-sm">
                  <h2 className="text-lg font-extrabold text-primary">{draft.title}</h2>
                  <p className="text-xs text-muted-foreground">
                    {draft.duration_minutes} mins · {computedMarks} marks · {questions.length} questions · Answer key: {draft.show_answer_key}
                  </p>
                  {draft.instructions && <p className="mt-2 text-xs">{draft.instructions}</p>}
                </div>
                {questions.map((q, i) => (
                  <div key={q.id} className="rounded-xl border p-4 text-sm">
                    <p className="font-bold">{i + 1}. {q.question_text}</p>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2 text-xs text-muted-foreground">
                      <span>A. {q.option_a}</span>
                      <span>B. {q.option_b}</span>
                      <span>C. {q.option_c}</span>
                      <span>D. {q.option_d}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {step === 5 && (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3 text-center">
                  <div className="rounded-xl border p-4">
                    <p className="text-2xl font-extrabold text-primary">{questions.length}</p>
                    <p className="text-xs text-muted-foreground">Questions</p>
                  </div>
                  <div className="rounded-xl border p-4">
                    <p className="text-2xl font-extrabold text-primary">{computedMarks}</p>
                    <p className="text-xs text-muted-foreground">Total Marks</p>
                  </div>
                  <div className="rounded-xl border p-4">
                    <p className="text-2xl font-extrabold text-primary">{draft.duration_minutes}m</p>
                    <p className="text-xs text-muted-foreground">Duration</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    disabled={saving}
                    onClick={async () => {
                      const saved = await saveDraftTest({ published: false, total_marks: computedMarks });
                      if (saved) {
                        toast.success('Saved as draft');
                        setBuilderOpen(false);
                      }
                    }}
                  >
                    Save as Draft
                  </Button>
                  <Button
                    disabled={saving || questions.length === 0}
                    onClick={async () => {
                      const saved = await saveDraftTest({ published: true, is_closed: false, total_marks: computedMarks });
                      if (saved) {
                        toast.success('Test published!');
                        setBuilderOpen(false);
                      }
                    }}
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                    Publish Test
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          {step < STEPS.length - 1 && (
            <Button onClick={() => void nextStep()} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Question Editor Dialog */}
        <Dialog open={!!editingQ} onOpenChange={(o) => !o && setEditingQ(null)}>
          <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
            <DialogHeader><DialogTitle>{editingQ?.id ? 'Edit Question' : 'Add Question'}</DialogTitle></DialogHeader>
            {editingQ && (
              <div className="space-y-3">
                <div><Label>Question *</Label><Textarea rows={3} value={editingQ.question_text || ''} onChange={(e) => setEditingQ({ ...editingQ, question_text: e.target.value })} className="mt-1" /></div>
                <div><Label>Image URL (optional)</Label><Input value={editingQ.image_url || ''} onChange={(e) => setEditingQ({ ...editingQ, image_url: e.target.value })} placeholder="https://... or /api/uploads/..." className="mt-1" /></div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><Label>Option A *</Label><Input value={editingQ.option_a || ''} onChange={(e) => setEditingQ({ ...editingQ, option_a: e.target.value })} className="mt-1" /></div>
                  <div><Label>Option B *</Label><Input value={editingQ.option_b || ''} onChange={(e) => setEditingQ({ ...editingQ, option_b: e.target.value })} className="mt-1" /></div>
                  <div><Label>Option C *</Label><Input value={editingQ.option_c || ''} onChange={(e) => setEditingQ({ ...editingQ, option_c: e.target.value })} className="mt-1" /></div>
                  <div><Label>Option D *</Label><Input value={editingQ.option_d || ''} onChange={(e) => setEditingQ({ ...editingQ, option_d: e.target.value })} className="mt-1" /></div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label>Correct Answer</Label>
                    <select className="mt-1 h-10 w-full rounded-lg border bg-background px-3 text-sm" value={editingQ.correct_option ?? 1} onChange={(e) => setEditingQ({ ...editingQ, correct_option: Number(e.target.value) })}>
                      <option value={1}>Option A</option>
                      <option value={2}>Option B</option>
                      <option value={3}>Option C</option>
                      <option value={4}>Option D</option>
                    </select>
                  </div>
                  <div><Label>Marks</Label><Input type="number" step="0.25" min="0.25" value={editingQ.marks ?? 1} onChange={(e) => setEditingQ({ ...editingQ, marks: Number(e.target.value) })} className="mt-1" /></div>
                  <div><Label>Negative Marks</Label><Input type="number" step="0.25" min="0" value={editingQ.negative_marks ?? 0} onChange={(e) => setEditingQ({ ...editingQ, negative_marks: Number(e.target.value) })} className="mt-1" /></div>
                </div>
                <div><Label>Explanation</Label><Textarea rows={2} value={editingQ.explanation || ''} onChange={(e) => setEditingQ({ ...editingQ, explanation: e.target.value })} className="mt-1" /></div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingQ(null)}>Cancel</Button>
              <Button onClick={saveQuestion} disabled={saving}>Save Question</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Question Bank Modal */}
        <Dialog open={bankOpen} onOpenChange={setBankOpen}>
          <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
            <DialogHeader><DialogTitle>Reuse from Question Bank</DialogTitle></DialogHeader>
            <div className="flex gap-2">
              <Input placeholder="Search question or subject..." value={bankQuery} onChange={(e) => setBankQuery(e.target.value)} />
              <Button variant="outline" onClick={() => void loadBank(bankQuery)}><Search className="h-4 w-4" /></Button>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {bankItems.map((q) => (
                <label key={q.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={bankSelected.includes(q.id)}
                    onChange={() => setBankSelected((p) => p.includes(q.id) ? p.filter((x) => x !== q.id) : [...p, q.id])}
                  />
                  <div>
                    <p className="font-bold">{q.question_text}</p>
                    <p className="text-muted-foreground">{q.source_test_title || 'Bank'} · +{q.marks}</p>
                  </div>
                </label>
              ))}
              {bankItems.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">No reusable questions found.</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBankOpen(false)}>Close</Button>
              <Button onClick={copySelectedFromBank} disabled={bankSelected.length === 0}>
                Add Selected ({bankSelected.length})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* CSV Import Modal */}
        <Dialog open={csvOpen} onOpenChange={setCsvOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>Import Questions (CSV)</DialogTitle></DialogHeader>
            <p className="text-xs text-muted-foreground">
              Columns: question_text, option_a, option_b, option_c, option_d, correct_option (1–4), marks, negative_marks, explanation
            </p>
            <Textarea rows={7} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="Paste CSV rows here..." />
            <DialogFooter>
              <Button variant="outline" onClick={() => setCsvOpen(false)}>Cancel</Button>
              <Button onClick={importCsv}>Import</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  /* ---------- MAIN TEST LIST & SERIES TABS ---------- */
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-primary">
            <ClipboardCheck className="h-6 w-6 text-secondary" /> Tests &amp; Series
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditingSeries({ ...emptySeries })}>
            <Layers className="h-4 w-4" /> New Series
          </Button>
          <Button size="sm" onClick={openNewBuilder}>
            <Plus className="h-4 w-4" /> Create Test
          </Button>
        </div>
      </div>

      <Tabs defaultValue="tests">
        <TabsList>
          <TabsTrigger value="tests">Tests ({tests.length})</TabsTrigger>
          <TabsTrigger value="series">Test Series ({series.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="mt-4">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : tests.length === 0 ? (
            <Card><CardContent className="p-10 text-center text-sm text-muted-foreground">No tests created yet. Click &ldquo;Create Test&rdquo; to launch the 6-step builder.</CardContent></Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {tests.map((t) => {
                const status = getTestStatus(t);
                return (
                  <Card key={t.id} className="transition hover:border-secondary/40 hover:shadow-md">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Badge className={`${status.color} mb-1.5 text-[11px] font-bold hover:opacity-95`}>{status.label}</Badge>
                          <CardTitle className="text-base">{t.title}</CardTitle>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {[t.class_label, t.subject, t.series_title].filter(Boolean).join(' · ') || 'General'}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-primary">{t.duration_minutes}m</span>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-2.5 text-center text-xs">
                        <div><p className="font-extrabold">{t.question_count ?? 0}</p><p className="text-[10px] text-muted-foreground">Questions</p></div>
                        <div><p className="font-extrabold">{t.attempt_count ?? 0}</p><p className="text-[10px] text-muted-foreground">Attempts</p></div>
                        <div><p className="font-extrabold">{t.avg_percentage ?? '—'}%</p><p className="text-[10px] text-muted-foreground">Avg</p></div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEditBuilder(t, 0)}><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                        <Button size="sm" variant="outline" onClick={() => openEditBuilder(t, 4)}><Eye className="h-3.5 w-3.5" /> Preview</Button>
                        <Button size="sm" variant="outline" onClick={() => openResults(t)}><BarChart3 className="h-3.5 w-3.5" /> Results</Button>
                        <Button size="sm" variant="ghost" onClick={() => duplicateTest(t.id)} title="Duplicate"><Copy className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleCloseTest(t)} title={t.is_closed ? 'Reopen' : 'Close'}>
                          {t.is_closed ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteTest(t)} title="Delete"><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="series" className="mt-4 space-y-3">
          {series.map((s) => (
            <Card key={s.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <p className="font-extrabold">{s.title}</p>
                  <p className="text-xs text-muted-foreground">{s.class_label} · {s.exam_name}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditingSeries(s)}>Edit</Button>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Series Dialog */}
      <Dialog open={!!editingSeries} onOpenChange={(o) => !o && setEditingSeries(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingSeries?.id ? 'Edit Series' : 'New Test Series'}</DialogTitle></DialogHeader>
          {editingSeries && (
            <div className="space-y-3">
              <div><Label>Title</Label><Input value={editingSeries.title || ''} onChange={(e) => setEditingSeries({ ...editingSeries, title: e.target.value })} className="mt-1" /></div>
              <div><Label>Slug</Label><Input value={editingSeries.slug || ''} onChange={(e) => setEditingSeries({ ...editingSeries, slug: e.target.value })} className="mt-1" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Class</Label><Input value={editingSeries.class_label || ''} onChange={(e) => setEditingSeries({ ...editingSeries, class_label: e.target.value })} className="mt-1" /></div>
                <div><Label>Exam</Label><Input value={editingSeries.exam_name || ''} onChange={(e) => setEditingSeries({ ...editingSeries, exam_name: e.target.value })} className="mt-1" /></div>
              </div>
              <div className="flex items-center gap-2"><Switch checked={editingSeries.published !== false} onCheckedChange={(v) => setEditingSeries({ ...editingSeries, published: v })} /><Label>Published</Label></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSeries(null)}>Cancel</Button>
            <Button onClick={saveSeries} disabled={saving}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test Results Dialog */}
      <Dialog open={!!resultsTest} onOpenChange={(o) => !o && setResultsTest(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Results — {resultsTest?.title}</DialogTitle></DialogHeader>
          {resultsRows.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No attempts submitted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b uppercase text-muted-foreground">
                  <tr><th className="py-2 pr-3">#</th><th className="py-2 pr-3">Student</th><th className="py-2 pr-3">Score</th><th className="py-2 pr-3">%</th><th className="py-2">Status</th></tr>
                </thead>
                <tbody className="divide-y">
                  {resultsRows.map((r, i) => (
                    <tr key={r.id}>
                      <td className="py-2 pr-3 font-bold">{i + 1}</td>
                      <td className="py-2 pr-3 font-semibold">{r.student_name}</td>
                      <td className="py-2 pr-3">{r.score}/{r.total_marks}</td>
                      <td className="py-2 pr-3 font-bold text-primary">{r.percentage}%</td>
                      <td className="py-2 capitalize">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
