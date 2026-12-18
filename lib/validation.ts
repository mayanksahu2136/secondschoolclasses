import { z } from 'zod';

const indianMobile = /^(\+91[\s-]?)?[6-9]\d{9}$/;

export const enquirySchema = z.object({
  studentName: z.string().trim().min(2, 'Student name is required'),
  parentName: z.string().trim().optional(),
  mobile: z
    .string()
    .trim()
    .regex(indianMobile, 'Enter a valid Indian mobile number'),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  classInterested: z.string().min(1, 'Select a class'),
  subject: z.string().trim().optional(),
  preferredMode: z.enum(['online', 'offline'], {
    required_error: 'Select a learning mode',
  }),
  message: z.string().trim().max(2000, 'Message is too long').optional(),
  honeypot: z.string().max(0).optional(),
});

export type EnquiryFormValues = z.infer<typeof enquirySchema>;
