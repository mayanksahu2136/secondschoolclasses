'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Send, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { enquirySchema, type EnquiryFormValues } from '@/lib/validation';
import { callApi } from '@/lib/api';
import { cn } from '@/lib/utils';

const CLASS_OPTIONS = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
  'Other / Not sure yet',
];

export function EnquiryForm({
  sourcePage = '',
  defaultClass = '',
  compact = false,
}: {
  sourcePage?: string;
  defaultClass?: string;
  compact?: boolean;
}) {
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EnquiryFormValues>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      studentName: '',
      parentName: '',
      mobile: '',
      email: '',
      classInterested: defaultClass,
      subject: '',
      preferredMode: 'offline',
      message: '',
      honeypot: '',
    },
  });

  const preferredMode = watch('preferredMode');
  const classInterested = watch('classInterested');

  const onSubmit = async (values: EnquiryFormValues) => {
    setServerError('');
    try {
      await callApi('submit-enquiry', { ...values, sourcePage });
      setSubmitted(true);
      reset({ ...values, studentName: '', mobile: '', email: '', message: '' });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    }
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-success/30 bg-success/5 px-6 py-10 text-center">
        <CheckCircle2 className="h-12 w-12 text-success" />
        <h3 className="text-lg font-extrabold text-foreground">Enquiry received</h3>
        <p className="max-w-sm text-sm text-muted-foreground">
          Thank you! Our counselling team will contact you shortly. Your enquiry has been
          saved successfully.
        </p>
        <Button variant="outline" size="sm" onClick={() => setSubmitted(false)}>
          Submit another enquiry
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className={cn('grid gap-4', !compact && 'sm:grid-cols-2')}>
        <div className="space-y-1.5">
          <Label htmlFor="studentName">
            Student Name <span className="text-destructive">*</span>
          </Label>
          <Input id="studentName" placeholder="Full name" {...register('studentName')} />
          {errors.studentName && (
            <p className="text-xs font-medium text-destructive">{errors.studentName.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="parentName">Parent/Guardian Name</Label>
          <Input id="parentName" placeholder="Optional" {...register('parentName')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="mobile">
            Mobile Number <span className="text-destructive">*</span>
          </Label>
          <Input id="mobile" type="tel" placeholder="10-digit mobile number" {...register('mobile')} />
          {errors.mobile && (
            <p className="text-xs font-medium text-destructive">{errors.mobile.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="Optional" {...register('email')} />
          {errors.email && (
            <p className="text-xs font-medium text-destructive">{errors.email.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label>
            Class Interested In <span className="text-destructive">*</span>
          </Label>
          <input type="hidden" {...register('classInterested')} />
          <Select value={classInterested || undefined} onValueChange={(v) => setValue('classInterested', v, { shouldValidate: true })}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select class" />
            </SelectTrigger>
            <SelectContent>
              {CLASS_OPTIONS.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.classInterested && (
            <p className="text-xs font-medium text-destructive">{errors.classInterested.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="subject">Subject</Label>
          <Input id="subject" placeholder="Optional" {...register('subject')} />
        </div>
        <div className={cn('space-y-1.5', compact && 'sm:col-span-2')}>
          <Label>
            Preferred Learning Mode <span className="text-destructive">*</span>
          </Label>
          <input type="hidden" {...register('preferredMode')} />
          <div className="flex gap-2">
            {(['offline', 'online'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setValue('preferredMode', mode, { shouldValidate: true })}
                className={cn(
                  'flex-1 rounded-lg border px-3 py-2.5 text-sm font-semibold capitalize transition-colors',
                  preferredMode === mode
                    ? 'border-primary bg-primary/5 text-primary'
                    : 'border-input text-muted-foreground hover:border-primary/40'
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
        <div className={cn('space-y-1.5', !compact && 'sm:col-span-2')}>
          <Label htmlFor="message">Message</Label>
          <Textarea
            id="message"
            rows={compact ? 2 : 3}
            placeholder="Tell us about your requirements (optional)"
            {...register('message')}
          />
        </div>
      </div>

      {/* Honeypot: hidden from humans, filled by bots */}
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="company-website">Company</label>
        <input id="company-website" tabIndex={-1} autoComplete="off" {...register('honeypot')} />
      </div>

      {serverError && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
          {serverError}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isSubmitting} className="w-full font-bold shadow-sm">
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Submitting…
          </>
        ) : (
          <>
            <Send className="h-4 w-4" /> Submit Enquiry
          </>
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        By submitting, you agree to be contacted by our counselling team.
      </p>
    </form>
  );
}
