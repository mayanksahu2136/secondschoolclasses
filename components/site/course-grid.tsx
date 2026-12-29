'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { LayoutGrid, ListFilter, X, GraduationCap } from 'lucide-react';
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
import type { Course } from '@/lib/types';

const CLASSES = Array.from({ length: 12 }, (_, i) => String(i + 1));

function normalizeBoard(val?: string): 'all' | 'cbse' | 'icse' {
  const b = (val || '').toLowerCase().trim();
  if (b === 'cbse' || b === 'icse') return b;
  return 'all';
}

function normalizeClass(val?: string): string {
  const raw = (val || '').trim();
  const num = Number(raw);
  if (Number.isInteger(num) && num >= 1 && num <= 12) return String(num);
  return 'all';
}

function courseMatchesClass(gradesText: string, targetClass: number): boolean {
  if (!gradesText) return false;
  // Match numeric ranges like "6-12", "6–10", "Class 1 to 12"
  const rangeRegex = /(\d{1,2})\s*(?:[-–—]|to)\s*(\d{1,2})/gi;
  let match: RegExpExecArray | null;
  while ((match = rangeRegex.exec(gradesText)) !== null) {
    const start = Number(match[1]);
    const end = Number(match[2]);
    if (start >= 1 && end <= 12 && targetClass >= Math.min(start, end) && targetClass <= Math.max(start, end)) {
      return true;
    }
  }
  // Match exact whole class numbers like "Class 10" or "9, 10" without matching "1" inside "10"
  const exactRegex = new RegExp(`\\b${targetClass}\\b`);
  return exactRegex.test(gradesText);
}

export function CourseGrid({
  courses,
  initialBoard,
  initialClass,
}: {
  courses: Course[];
  initialBoard?: string;
  initialClass?: string;
}) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('all');
  const [board, setBoard] = useState<'all' | 'cbse' | 'icse'>(() => normalizeBoard(initialBoard));
  const [grade, setGrade] = useState<string>(() => normalizeClass(initialClass));

  useEffect(() => {
    setBoard(normalizeBoard(initialBoard));
  }, [initialBoard]);

  useEffect(() => {
    setGrade(normalizeClass(initialClass));
  }, [initialClass]);

  const filtered = courses.filter((c) => {
    const q = query.toLowerCase();
    const subjects = Array.isArray(c.subjects) ? c.subjects : [];
    const matchesQuery =
      !q ||
      (c.title || '').toLowerCase().includes(q) ||
      (c.description || '').toLowerCase().includes(q) ||
      subjects.some((s) => s.toLowerCase().includes(q));
    const matchesMode = mode === 'all' || c.mode === mode || c.mode === 'hybrid';
    const boardHaystack = `${c.title || ''} ${c.description || ''} ${c.category || ''} ${c.grades || ''}`.toLowerCase();
    const matchesBoard = board === 'all' || boardHaystack.includes(board);
    const matchesGrade =
      grade === 'all' || courseMatchesClass(c.grades || '', Number(grade));
    return matchesQuery && matchesMode && matchesBoard && matchesGrade;
  });

  const hasActiveFilters = query !== '' || mode !== 'all' || board !== 'all' || grade !== 'all';

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <ListFilter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by programme or subject…"
            className="pl-9"
            aria-label="Search courses"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
          <Select value={board} onValueChange={(v) => setBoard(normalizeBoard(v))}>
            <SelectTrigger className="w-full sm:w-[140px]" aria-label="Filter by board">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Boards</SelectItem>
              <SelectItem value="cbse">CBSE</SelectItem>
              <SelectItem value="icse">ICSE</SelectItem>
            </SelectContent>
          </Select>
          <Select value={grade} onValueChange={setGrade}>
            <SelectTrigger className="w-full sm:w-[140px]" aria-label="Filter by class">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Classes</SelectItem>
              {CLASSES.map((c) => (
                <SelectItem key={c} value={c}>
                  Class {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger className="col-span-2 w-full sm:col-span-1 sm:w-[140px]" aria-label="Filter by mode">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modes</SelectItem>
              <SelectItem value="offline">Offline</SelectItem>
              <SelectItem value="online">Online</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {(board !== 'all' || grade !== 'all') && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-foreground">Showing:</span>
          {board !== 'all' && (
            <Badge variant="secondary" className="gap-1.5 text-xs font-bold uppercase">
              {board}
            </Badge>
          )}
          {grade !== 'all' && (
            <Badge variant="secondary" className="gap-1.5 text-xs font-bold">
              Class {grade}
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery('');
              setMode('all');
              setBoard('all');
              setGrade('all');
            }}
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-primary"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="mt-16 text-center text-muted-foreground">
          <LayoutGrid className="mx-auto h-10 w-10 text-primary/30" />
          <p className="mt-3 font-semibold">No programmes match your filters.</p>
          {hasActiveFilters && (
            <Button
              variant="link"
              onClick={() => {
                setQuery('');
                setMode('all');
                setBoard('all');
                setGrade('all');
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => (
            <Card key={course.id} className="group h-full overflow-hidden pt-0 transition-shadow hover:shadow-card-hover">
              <div className="relative aspect-[16/9]">
                {course.image_url ? (
                  <Image
                    src={course.image_url}
                    alt={course.title}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-primary/5">
                    <GraduationCap className="h-10 w-10 text-primary/40" />
                  </div>
                )}
                <Badge className="absolute left-3 top-3 bg-white/95 text-primary hover:bg-white/95">
                  {course.mode === 'hybrid' ? 'Online + Offline' : course.mode === 'online' ? 'Online' : 'Offline'}
                </Badge>
              </div>
              <CardContent className="space-y-3">
                <h3 className="text-lg font-extrabold">{course.title}</h3>
                <p className="line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">
                  {course.description}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(course.subjects || []).slice(0, 3).map((s) => (
                    <Badge key={s} variant="secondary" className="text-[11px] font-semibold">
                      {s}
                    </Badge>
                  ))}
                  {(course.subjects || []).length > 3 && (
                    <Badge variant="secondary" className="text-[11px] font-semibold">
                      +{(course.subjects || []).length - 3} more
                    </Badge>
                  )}
                </div>
                <p className="text-xs font-medium text-muted-foreground">{course.grades}</p>
                <div className="flex gap-2 pt-1">
                  <Link href={`/classes/${course.slug}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full font-bold">
                      View Details
                    </Button>
                  </Link>
                  <Link href={`/contact?enquiry=true&course=${course.slug}`} className="flex-1">
                    <Button size="sm" className="w-full font-bold">Enquire Now</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
