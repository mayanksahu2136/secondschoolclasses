'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, FileText, Eye, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import type { QuestionPaper } from '@/lib/types';

export function PaperLibrary({ papers }: { papers: QuestionPaper[] }) {
  const [query, setQuery] = useState('');
  const [cls, setCls] = useState('all');
  const [subject, setSubject] = useState('all');
  const [board, setBoard] = useState('all');
  const [year, setYear] = useState('all');
  const [type, setType] = useState('all');
  const [preview, setPreview] = useState<QuestionPaper | null>(null);

  const uniq = (vals: (string | number | null | undefined)[]) =>
    Array.from(
      new Set(vals.filter((v) => v !== '' && v != null && v !== undefined).map(String))
    ).sort();

  const classes = useMemo(() => uniq(papers.map((p) => p.class_label)), [papers]);
  const subjects = useMemo(() => uniq(papers.map((p) => p.subject)), [papers]);
  const boards = useMemo(() => uniq(papers.map((p) => p.board)), [papers]);
  const years = useMemo(() => uniq(papers.map((p) => p.exam_year)).reverse(), [papers]);
  const types = useMemo(() => uniq(papers.map((p) => p.paper_type)), [papers]);

  const filtered = papers.filter((p) => {
    const q = query.toLowerCase();
    return (
      (!q || (p.title || '').toLowerCase().includes(q) || (p.description || '').toLowerCase().includes(q)) &&
      (cls === 'all' || p.class_label === cls) &&
      (subject === 'all' || p.subject === subject) &&
      (board === 'all' || p.board === board) &&
      (year === 'all' || String(p.exam_year) === year) &&
      (type === 'all' || p.paper_type === type)
    );
  });

  const reset = () => {
    setQuery(''); setCls('all'); setSubject('all'); setBoard('all'); setYear('all'); setType('all');
  };

  return (
    <div>
      <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search papers by title or description…"
            className="pl-9"
            aria-label="Search question papers"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          <Select value={cls} onValueChange={setCls}>
            <SelectTrigger aria-label="Filter by class"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {classes.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger aria-label="Filter by subject"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={board} onValueChange={setBoard}>
            <SelectTrigger aria-label="Filter by board"><SelectValue placeholder="Board" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Boards</SelectItem>
              {boards.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger aria-label="Filter by year"><SelectValue placeholder="Year" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Years</SelectItem>
              {years.map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger aria-label="Filter by paper type"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {types.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-14 text-center">
          <FileText className="mx-auto h-10 w-10 text-primary/30" />
          <p className="mt-3 font-semibold text-muted-foreground">No papers match your filters.</p>
          <Button variant="link" onClick={reset}>Clear filters</Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Card key={p.id} className="flex h-full flex-col">
              <CardContent className="flex flex-1 flex-col gap-3 pt-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/8">
                    <FileText className="h-5 w-5 text-primary" />
                  </div>
                  {p.exam_year && <Badge variant="secondary" className="font-bold">{p.exam_year}</Badge>}
                </div>
                <div>
                  <h3 className="text-[15px] font-extrabold leading-snug">{p.title}</h3>
                  <p className="mt-1 text-xs font-semibold text-secondary">
                    {[p.class_label, p.subject, p.board, p.paper_type].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <p className="line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">
                  {p.description}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 font-bold"
                    onClick={() => setPreview(p)}
                  >
                    <Eye className="h-4 w-4" /> Preview
                  </Button>
                  {p.pdf_url && p.download_allowed !== false ? (
                    <a href={p.pdf_url} target="_blank" rel="noopener noreferrer" className="flex-1">
                      <Button size="sm" className="w-full">
                        <Download className="h-4 w-4" /> PDF
                      </Button>
                    </a>
                  ) : (
                    <Button size="sm" className="flex-1" disabled>
                      <Download className="h-4 w-4" /> {p.pdf_url ? 'View Only' : 'Soon'}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{preview?.title}</DialogTitle>
            <DialogDescription>
              {[preview?.class_label, preview?.subject, preview?.board, preview?.exam_year, preview?.paper_type]
                .filter(Boolean)
                .join(' · ')}
            </DialogDescription>
          </DialogHeader>
          {preview?.pdf_url ? (
            <div className="aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
              <iframe src={preview.pdf_url} title={preview.title} className="h-full w-full" />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/50 px-6 py-10 text-center">
              <FileText className="mx-auto h-10 w-10 text-primary/30" />
              <p className="mt-3 text-sm font-semibold text-foreground">PDF not uploaded yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                This is a placeholder record. The academy will upload the paper PDF from the admin dashboard - only content the academy has permission to distribute will be published.
              </p>
              <Link href="/contact?enquiry=true" className="mt-4 inline-block">
                <Button variant="outline" size="sm">Request this paper</Button>
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
