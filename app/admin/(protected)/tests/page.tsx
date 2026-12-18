'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Pencil, Trash2, ArrowLeft, Eye, Layers, ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { adminCrud } from '@/lib/admin-crud';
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

type TestRow = {
  id: string;
  series_id: string | null;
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
  sort_order: number;
};

const emptySeries: Partial<SeriesRow> = {
  title: '',
  slug: '',
  description: '',
  class_label: '',
  exam_name: '',
  published: true,
};

const emptyTest: Partial<TestRow> = {
  series_id: null,
  title: '',
  description: '',
  class_label: '',
  subject: '',
  duration_minutes: 15,
  total_marks: 10,
  passing_marks: 0,
  sort_order: 0,
  available_from: null,
  available_until: null,
  instructions: '',
  published: true,
};

function toDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminTestsPage() {
  const [series, setSeries] = useState<SeriesRow[]>([]);
  const [tests, setTests] = useState<TestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingSeries, setEditingSeries] = useState<Partial<SeriesRow> | null>(null);
  const [editingTest, setEditingTest] = useState<Partial<TestRow> | null>(null);

  const [openTestId, setOpenTestId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Partial<QuestionRow> | null>(null);
  const [isNewQuestion, setIsNewQuestion] = useState(false);

  const [previewTest, setPreviewTest] = useState<TestRow | null>(null);
  const [previewQuestions, setPreviewQuestions] = useState<QuestionRow[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [testRows, seriesRows] = await Promise.all([
        adminCrud<TestRow>({
          operation: 'select',
          table: 'tests',
          data: { orderBy: 'sort_order', ascending: true },
        }),
        adminCrud<SeriesRow>({
          operation: 'select',
          table: 'test_series',
          data: { orderBy: 'created_at', ascending: false },
        }),
      ]);
      setTests(testRows);
      setSeries(seriesRows);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const seriesMap = new Map(series.map((s) => [s.id, s.title]));

  const saveSeries = async () => {
    if (!editingSeries) return;
    if (!editingSeries.title?.trim() || !editingSeries.slug?.trim()) {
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
      toast.success('Test series saved');
      setEditingSeries(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteSeries = async (id: string) => {
    if (!window.confirm('Delete this test series? Tests inside it will become standalone tests.')) return;
    try {
      await adminCrud({ operation: 'delete', table: 'test_series', id });
      toast.success('Test series deleted');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const saveTest = async () => {
    if (!editingTest) return;
    if (!editingTest.title?.trim()) {
      toast.error('Test title is required');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...editingTest };
      delete (payload as any).created_at;
      delete (payload as any).updated_at;
      if (payload.id) {
        await adminCrud({ operation: 'update', table: 'tests', id: payload.id, data: payload });
      } else {
        await adminCrud({ operation: 'insert', table: 'tests', data: payload });
      }
      toast.success('Saved');
      setEditingTest(null);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteTest = async (id: string) => {
    if (!window.confirm('Delete this test and all its questions?')) return;
    try {
      await adminCrud({ operation: 'delete', table: 'tests', id });
      toast.success('Test deleted');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const loadQuestions = async (testId: string) => {
    setOpenTestId(testId);
    setQuestionsLoading(true);
    try {
      const rows = await adminCrud<QuestionRow>({
        operation: 'select',
        table: 'questions',
        data: { orderBy: 'sort_order', ascending: true },
        filters: { test_id: testId },
      });
      setQuestions(rows);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load questions');
    } finally {
      setQuestionsLoading(false);
    }
  };

  const openPreview = async (t: TestRow) => {
    setPreviewTest(t);
    try {
      const rows = await adminCrud<QuestionRow>({
        operation: 'select',
        table: 'questions',
        data: { orderBy: 'sort_order', ascending: true },
        filters: { test_id: t.id },
      });
      setPreviewQuestions(rows);
    } catch {
      setPreviewQuestions([]);
    }
  };

  const saveQuestion = async () => {
    if (!editingQuestion || !openTestId) return;
    if (!editingQuestion.question_text?.trim()) {
      toast.error('Question text is required');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...editingQuestion, test_id: openTestId };
      delete (payload as any).created_at;
      if (payload.id) {
        await adminCrud({ operation: 'update', table: 'questions', id: payload.id, data: payload });
      } else {
        await adminCrud({ operation: 'insert', table: 'questions', data: payload });
      }
      toast.success('Question saved');
      setEditingQuestion(null);
      loadQuestions(openTestId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await adminCrud({ operation: 'delete', table: 'questions', id });
      toast.success('Question deleted');
      if (openTestId) loadQuestions(openTestId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="text-2xl font-extrabold">Test Series, Tests &amp; Question Bank</h1>
        <p className="text-sm text-muted-foreground">Manage series, individual tests, schedules, and MCQ questions.</p>
      </div>

      <Tabs defaultValue="tests" className="mt-5">
        <TabsList>
          <TabsTrigger value="tests" className="gap-1.5">
            <ClipboardCheck className="h-4 w-4" /> Tests ({tests.length})
          </TabsTrigger>
          <TabsTrigger value="series" className="gap-1.5">
            <Layers className="h-4 w-4" /> Test Series ({series.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="mt-4">
          <div className="flex justify-end">
            <Button onClick={() => setEditingTest({ ...emptyTest, sort_order: tests.length + 1 })}>
              <Plus className="h-4 w-4" /> Add Test
            </Button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading…
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {tests.map((t) => (
                <Card key={t.id}>
                  <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-extrabold">{t.title}</h3>
                        <Badge variant={t.published ? 'default' : 'secondary'} className="text-[11px]">
                          {t.published ? 'Published' : 'Draft'}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {[
                          t.series_id ? seriesMap.get(t.series_id) : 'Standalone',
                          t.class_label,
                          t.subject,
                          `${t.duration_minutes} min`,
                          `${t.total_marks} marks`,
                          t.passing_marks ? `Pass: ${t.passing_marks}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => loadQuestions(t.id)}>
                        Questions
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openPreview(t)}>
                        <Eye className="h-4 w-4" /> Preview
                      </Button>
                      <Button variant="ghost" size="sm" aria-label="Edit test" onClick={() => setEditingTest({ ...t })}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete test"
                        className="text-destructive"
                        onClick={() => deleteTest(t.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {tests.length === 0 && (
                <p className="py-16 text-center text-sm text-muted-foreground">No tests yet.</p>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="series" className="mt-4">
          <div className="flex justify-end">
            <Button onClick={() => setEditingSeries({ ...emptySeries })}>
              <Plus className="h-4 w-4" /> Add Test Series
            </Button>
          </div>
          <div className="mt-4 space-y-3">
            {series.map((s) => (
              <Card key={s.id}>
                <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[15px] font-extrabold">{s.title}</h3>
                      <Badge variant={s.published ? 'default' : 'secondary'} className="text-[11px]">
                        {s.published ? 'Published' : 'Draft'}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[s.class_label, s.exam_name, s.slug].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditingSeries({ ...s })} aria-label="Edit series">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => deleteSeries(s.id)} aria-label="Delete series">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Series dialog */}
      <Dialog open={!!editingSeries} onOpenChange={(o) => !o && setEditingSeries(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingSeries?.id ? 'Edit Test Series' : 'Add Test Series'}</DialogTitle>
          </DialogHeader>
          {editingSeries && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Title *</Label>
                <Input
                  value={editingSeries.title ?? ''}
                  onChange={(e) => setEditingSeries({ ...editingSeries, title: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Slug *</Label>
                <Input
                  value={editingSeries.slug ?? ''}
                  onChange={(e) => setEditingSeries({ ...editingSeries, slug: e.target.value })}
                  placeholder="class-10-board-series"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Class</Label>
                <Input
                  value={editingSeries.class_label ?? ''}
                  onChange={(e) => setEditingSeries({ ...editingSeries, class_label: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Exam Name</Label>
                <Input
                  value={editingSeries.exam_name ?? ''}
                  onChange={(e) => setEditingSeries({ ...editingSeries, exam_name: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Description</Label>
                <Textarea
                  rows={2}
                  value={editingSeries.description ?? ''}
                  onChange={(e) => setEditingSeries({ ...editingSeries, description: e.target.value })}
                  className="mt-1"
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border px-3 py-2 sm:col-span-2">
                <Label>Published</Label>
                <Switch
                  checked={!!editingSeries.published}
                  onCheckedChange={(v) => setEditingSeries({ ...editingSeries, published: v })}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingSeries(null)}>Cancel</Button>
            <Button onClick={saveSeries} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Series
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Test edit dialog */}
      <Dialog open={!!editingTest} onOpenChange={(o) => !o && setEditingTest(null)}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTest?.id ? 'Edit Test' : 'Add Test'}</DialogTitle>
          </DialogHeader>
          {editingTest && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Title</Label>
                <Input
                  value={editingTest.title ?? ''}
                  onChange={(e) => setEditingTest({ ...editingTest, title: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Test Series (optional)</Label>
                <select
                  value={editingTest.series_id ?? ''}
                  onChange={(e) =>
                    setEditingTest({ ...editingTest, series_id: e.target.value || null })
                  }
                  className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                >
                  <option value="">Standalone Test (no series)</option>
                  {series.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <Label>Description</Label>
                <Textarea
                  rows={2}
                  value={editingTest.description ?? ''}
                  onChange={(e) => setEditingTest({ ...editingTest, description: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Class Label</Label>
                <Input
                  value={editingTest.class_label ?? ''}
                  onChange={(e) => setEditingTest({ ...editingTest, class_label: e.target.value })}
                  className="mt-1.5"
                  placeholder="Class 10"
                />
              </div>
              <div>
                <Label>Subject</Label>
                <Input
                  value={editingTest.subject ?? ''}
                  onChange={(e) => setEditingTest({ ...editingTest, subject: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  value={editingTest.duration_minutes ?? 15}
                  onChange={(e) =>
                    setEditingTest({ ...editingTest, duration_minutes: Number(e.target.value) })
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Total Marks</Label>
                <Input
                  type="number"
                  value={editingTest.total_marks ?? 10}
                  onChange={(e) =>
                    setEditingTest({ ...editingTest, total_marks: Number(e.target.value) })
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Passing Marks</Label>
                <Input
                  type="number"
                  value={editingTest.passing_marks ?? 0}
                  onChange={(e) =>
                    setEditingTest({ ...editingTest, passing_marks: Number(e.target.value) })
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Display Order</Label>
                <Input
                  type="number"
                  value={editingTest.sort_order ?? 0}
                  onChange={(e) =>
                    setEditingTest({ ...editingTest, sort_order: Number(e.target.value) })
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Available From (optional)</Label>
                <Input
                  type="datetime-local"
                  value={toDatetimeLocal(editingTest.available_from)}
                  onChange={(e) =>
                    setEditingTest({
                      ...editingTest,
                      available_from: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                  className="mt-1.5"
                />
              </div>
              <div>
                <Label>Available Until (optional)</Label>
                <Input
                  type="datetime-local"
                  value={toDatetimeLocal(editingTest.available_until)}
                  onChange={(e) =>
                    setEditingTest({
                      ...editingTest,
                      available_until: e.target.value ? new Date(e.target.value).toISOString() : null,
                    })
                  }
                  className="mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Instructions</Label>
                <Textarea
                  rows={3}
                  value={editingTest.instructions ?? ''}
                  onChange={(e) => setEditingTest({ ...editingTest, instructions: e.target.value })}
                  className="mt-1.5"
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border px-3 py-2.5 sm:col-span-2">
                <Label className="font-semibold">Published</Label>
                <Switch
                  checked={!!editingTest.published}
                  onCheckedChange={(v) => setEditingTest({ ...editingTest, published: v })}
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingTest(null)}>Cancel</Button>
            <Button onClick={saveTest} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Questions manager dialog */}
      <Dialog open={!!openTestId} onOpenChange={(o) => !o && setOpenTestId(null)}>
        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <button onClick={() => setOpenTestId(null)} aria-label="Back to tests">
                <ArrowLeft className="h-4 w-4" />
              </button>
              Questions ({questions.length})
            </DialogTitle>
          </DialogHeader>
          {questionsLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                {questions.map((q, i) => (
                  <div key={q.id} className="flex items-start justify-between gap-3 rounded-xl border p-3">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-bold">
                        {i + 1}. {q.question_text}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Correct: {['A', 'B', 'C', 'D'][q.correct_option - 1]} · +{q.marks} / -{q.negative_marks} marks
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Edit question"
                        onClick={() => {
                          setEditingQuestion({ ...q });
                          setIsNewQuestion(false);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete question"
                        className="text-destructive"
                        onClick={() => deleteQuestion(q.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {questions.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">No questions yet.</p>
                )}
              </div>
              <Button
                className="w-full"
                onClick={() => {
                  setEditingQuestion({
                    question_text: '',
                    option_a: '',
                    option_b: '',
                    option_c: '',
                    option_d: '',
                    correct_option: 1,
                    marks: 1,
                    negative_marks: 0,
                    explanation: '',
                    sort_order: questions.length + 1,
                  });
                  setIsNewQuestion(true);
                }}
              >
                <Plus className="h-4 w-4" /> Add Question
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Question edit dialog */}
      <Dialog open={!!editingQuestion} onOpenChange={(o) => !o && setEditingQuestion(null)}>
        <DialogContent className="max-h-[85vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNewQuestion ? 'Add Question' : 'Edit Question'}</DialogTitle>
          </DialogHeader>
          {editingQuestion && (
            <div className="grid gap-4">
              <div>
                <Label>Question Text</Label>
                <Textarea
                  rows={2}
                  value={editingQuestion.question_text ?? ''}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, question_text: e.target.value })
                  }
                  className="mt-1.5"
                />
              </div>
              {(['option_a', 'option_b', 'option_c', 'option_d'] as const).map((k, i) => (
                <div key={k}>
                  <Label>Option {['A', 'B', 'C', 'D'][i]}</Label>
                  <Input
                    value={editingQuestion[k] ?? ''}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, [k]: e.target.value })
                    }
                    className="mt-1.5"
                  />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <Label>Correct Option</Label>
                  <select
                    value={editingQuestion.correct_option ?? 1}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        correct_option: Number(e.target.value),
                      })
                    }
                    className="mt-1.5 flex h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
                  >
                    <option value={1}>A</option>
                    <option value={2}>B</option>
                    <option value={3}>C</option>
                    <option value={4}>D</option>
                  </select>
                </div>
                <div>
                  <Label>Marks</Label>
                  <Input
                    type="number"
                    value={editingQuestion.marks ?? 1}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, marks: Number(e.target.value) })
                    }
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label>Negative</Label>
                  <Input
                    type="number"
                    value={editingQuestion.negative_marks ?? 0}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        negative_marks: Number(e.target.value),
                      })
                    }
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label>Order</Label>
                  <Input
                    type="number"
                    value={editingQuestion.sort_order ?? 1}
                    onChange={(e) =>
                      setEditingQuestion({
                        ...editingQuestion,
                        sort_order: Number(e.target.value),
                      })
                    }
                    className="mt-1.5"
                  />
                </div>
              </div>
              <div>
                <Label>Explanation (shown after submission)</Label>
                <Textarea
                  rows={2}
                  value={editingQuestion.explanation ?? ''}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, explanation: e.target.value })
                  }
                  className="mt-1.5"
                />
              </div>
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingQuestion(null)}>Cancel</Button>
            <Button onClick={saveQuestion} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Read-only Test Preview */}
      <Dialog open={!!previewTest} onOpenChange={(o) => !o && setPreviewTest(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{previewTest?.title} (Preview)</DialogTitle>
          </DialogHeader>
          {previewTest && (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Duration: {previewTest.duration_minutes} min · Total Marks: {previewTest.total_marks} · Questions: {previewQuestions.length}
              </p>
              {previewTest.instructions && (
                <p className="rounded-lg bg-muted p-3 text-xs">{previewTest.instructions}</p>
              )}
              <div className="space-y-3">
                {previewQuestions.map((q, idx) => (
                  <div key={q.id} className="rounded-lg border p-3 text-sm">
                    <p className="font-bold">
                      {idx + 1}. {q.question_text}
                    </p>
                    <ul className="mt-2 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                      <li>A. {q.option_a}</li>
                      <li>B. {q.option_b}</li>
                      <li>C. {q.option_c}</li>
                      <li>D. {q.option_d}</li>
                    </ul>
                  </div>
                ))}
                {previewQuestions.length === 0 && (
                  <p className="text-xs text-muted-foreground">No questions added yet.</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
