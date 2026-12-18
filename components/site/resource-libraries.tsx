'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Download, FileText, Eye, Search, BookOpen } from 'lucide-react';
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
import type { StudyMaterial, Ebook } from '@/lib/types';

function useFilters<T extends Record<string, any>>(
  items: T[],
  fields: string[]
) {
  return useMemo(() => {
    const opts: Record<string, string[]> = {};
    for (const f of fields) {
      opts[f] = Array.from(
        new Set(items.map((i) => i[f]).filter((v) => v !== '' && v != null).map(String))
      ).sort();
    }
    return opts;
  }, [items, fields]);
}

export function MaterialLibrary({ materials }: { materials: StudyMaterial[] }) {
  const [query, setQuery] = useState('');
  const [cls, setCls] = useState('all');
  const [subject, setSubject] = useState('all');
  const [chapter, setChapter] = useState('all');
  const options = useFilters(materials, ['class_label', 'subject', 'chapter']);
  const [preview, setPreview] = useState<StudyMaterial | null>(null);

  const filtered = materials.filter((m) => {
    const q = query.toLowerCase();
    return (
      (!q ||
        (m.title || '').toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q) ||
        (m.chapter || '').toLowerCase().includes(q)) &&
      (cls === 'all' || m.class_label === cls) &&
      (subject === 'all' || m.subject === subject) &&
      (chapter === 'all' || m.chapter === chapter)
    );
  });

  return (
    <div>
      <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search study material…"
            className="pl-9"
            aria-label="Search study material"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Select value={cls} onValueChange={setCls}>
            <SelectTrigger aria-label="Filter by class"><SelectValue placeholder="Class" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {options.class_label.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger aria-label="Filter by subject"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {options.subject.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={chapter} onValueChange={setChapter}>
            <SelectTrigger aria-label="Filter by chapter"><SelectValue placeholder="Chapter" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Chapters</SelectItem>
              {options.chapter.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-14 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-primary/30" />
          <p className="mt-3 font-semibold text-muted-foreground">No material matches your filters.</p>
          <Button variant="link" onClick={() => { setQuery(''); setCls('all'); setSubject('all'); setChapter('all'); }}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((m) => (
            <Card key={m.id} className="flex h-full flex-col">
              <CardContent className="flex flex-1 flex-col gap-3 pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary/10">
                    <FileText className="h-5 w-5 text-secondary" />
                  </div>
                  <Badge variant="secondary" className="font-bold">{m.resource_type}</Badge>
                </div>
                <div>
                  <h3 className="text-[15px] font-extrabold leading-snug">{m.title}</h3>
                  <p className="mt-1 text-xs font-semibold text-secondary">
                    {[m.class_label, m.subject, m.chapter].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <p className="line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted-foreground">
                  {m.description}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 font-bold" onClick={() => setPreview(m)}>
                    <Eye className="h-4 w-4" /> Preview
                  </Button>
                  {m.pdf_url && m.download_allowed !== false ? (
                    <a href={m.pdf_url} target="_blank" rel="noopener noreferrer" className="flex-1">
                      <Button size="sm" className="w-full">
                        <Download className="h-4 w-4" /> PDF
                      </Button>
                    </a>
                  ) : (
                    <Button size="sm" className="flex-1" disabled>
                      <Download className="h-4 w-4" /> {m.pdf_url ? 'View Only' : 'Soon'}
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
              {[preview?.class_label, preview?.subject, preview?.chapter].filter(Boolean).join(' · ')}
            </DialogDescription>
          </DialogHeader>
          {preview?.pdf_url ? (
            <div className="aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
              <iframe src={preview.pdf_url} title={preview.title} className="h-full w-full" />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/50 px-6 py-10 text-center">
              <FileText className="mx-auto h-10 w-10 text-primary/30" />
              <p className="mt-3 text-sm font-semibold">PDF not uploaded yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                This is a placeholder record. The academy will upload the document from the admin dashboard.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function EbookLibrary({ ebooks }: { ebooks: Ebook[] }) {
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('all');
  const [category, setCategory] = useState('all');
  const [preview, setPreview] = useState<Ebook | null>(null);

  const subjects = useMemo(
    () => Array.from(new Set(ebooks.map((e) => e.subject).filter(Boolean))).sort(),
    [ebooks]
  );
  const categories = useMemo(
    () => Array.from(new Set(ebooks.map((e) => e.category).filter(Boolean))).sort(),
    [ebooks]
  );

  const filtered = ebooks.filter((e) => {
    const q = query.toLowerCase();
    return (
      (!q ||
        (e.title || '').toLowerCase().includes(q) ||
        (e.author || '').toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q)) &&
      (subject === 'all' || e.subject === subject) &&
      (category === 'all' || e.category === category)
    );
  });

  return (
    <div>
      <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ebooks by title, author…"
            className="pl-9"
            aria-label="Search ebooks"
          />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger aria-label="Filter by subject"><SelectValue placeholder="Subject" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subjects</SelectItem>
              {subjects.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger aria-label="Filter by category"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-14 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-primary/30" />
          <p className="mt-3 font-semibold text-muted-foreground">No ebooks match your filters.</p>
          <Button variant="link" onClick={() => { setQuery(''); setSubject('all'); setCategory('all'); }}>
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((e) => (
            <Card key={e.id} className="group h-full overflow-hidden pt-0 transition-shadow hover:shadow-card-hover">
              <div className="relative aspect-[3/4] bg-muted">
                {e.cover_url ? (
                  <ImageFallback src={e.cover_url} alt={e.title} />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <BookOpen className="h-10 w-10 text-primary/30" />
                  </div>
                )}
              </div>
              <CardContent className="space-y-2.5">
                <h3 className="line-clamp-1 text-[15px] font-extrabold">{e.title}</h3>
                <p className="text-xs font-semibold text-secondary">{e.author}</p>
                <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                  {e.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {e.subject && <Badge variant="secondary" className="text-[11px] font-semibold">{e.subject}</Badge>}
                  {e.category && <Badge variant="secondary" className="text-[11px] font-semibold">{e.category}</Badge>}
                </div>
                <div className="flex gap-2 pt-1">
                  {e.preview_allowed && (
                    <Button variant="outline" size="sm" className="flex-1 font-bold" onClick={() => setPreview(e)}>
                      <Eye className="h-4 w-4" /> Preview
                    </Button>
                  )}
                  {e.pdf_url && e.download_allowed !== false ? (
                    <a href={e.pdf_url} target="_blank" rel="noopener noreferrer" className="flex-1">
                      <Button size="sm" className="w-full">
                        <Download className="h-4 w-4" /> Get
                      </Button>
                    </a>
                  ) : (
                    <Button size="sm" className="flex-1" disabled>
                      <Download className="h-4 w-4" /> {e.pdf_url ? 'View Only' : 'Soon'}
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
              {preview?.author ? `${preview.author} · ` : ''}
              {[preview?.subject, preview?.category].filter(Boolean).join(' · ')}
            </DialogDescription>
          </DialogHeader>
          {preview?.pdf_url ? (
            <div className="aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
              <iframe src={preview.pdf_url} title={preview.title} className="h-full w-full" />
            </div>
          ) : (
            <div className="rounded-xl border border-dashed bg-muted/50 px-6 py-10 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-primary/30" />
              <p className="mt-3 text-sm font-semibold">PDF not uploaded yet</p>
              <p className="mt-1 text-[13px] text-muted-foreground">
                This is a placeholder record. Only ebooks the academy owns or has permission to distribute will be published here.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ImageFallback({ src, alt }: { src: string; alt: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}
