import { NextRequest } from 'next/server';
import { insertEnquiry } from '@/lib/queries';
import {
  createRateLimiter,
  getClientIp,
  handleApiError,
  jsonResponse,
  optionsResponse,
} from '@/lib/http';

const indianMobile = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isRateLimited = createRateLimiter(5, 10 * 60 * 1000);

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      studentName,
      parentName,
      mobile,
      email,
      classInterested,
      subject,
      preferredMode,
      message,
      honeypot,
      sourcePage,
    } = body ?? {};

    if (typeof honeypot === 'string' && honeypot.length > 0) {
      return jsonResponse({ ok: true });
    }

    if (typeof studentName !== 'string' || studentName.trim().length < 2) {
      return jsonResponse({ error: 'Student name is required' }, 400);
    }
    if (typeof mobile !== 'string' || !indianMobile.test(mobile.trim())) {
      return jsonResponse({ error: 'Enter a valid Indian mobile number' }, 400);
    }
    if (email && (typeof email !== 'string' || !emailRe.test(email.trim()))) {
      return jsonResponse({ error: 'Enter a valid email address' }, 400);
    }
    if (!classInterested || typeof classInterested !== 'string') {
      return jsonResponse({ error: 'Select a class' }, 400);
    }
    if (preferredMode !== 'online' && preferredMode !== 'offline') {
      return jsonResponse({ error: 'Select a learning mode' }, 400);
    }

    const ip = getClientIp(req);
    if (isRateLimited(`${mobile.trim()}:${ip}`)) {
      return jsonResponse({ error: 'Too many enquiries from this number. Please try again later.' }, 429);
    }

    await insertEnquiry({
      student_name: studentName.trim().slice(0, 120),
      parent_name: typeof parentName === 'string' && parentName.trim() ? parentName.trim().slice(0, 120) : null,
      mobile: mobile.trim().slice(0, 20),
      email: email && email.trim() ? email.trim().slice(0, 200) : null,
      class_interested: classInterested.trim().slice(0, 60),
      subject: typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 120) : null,
      preferred_mode: preferredMode,
      message: typeof message === 'string' && message.trim() ? message.trim().slice(0, 2000) : null,
      source_page: typeof sourcePage === 'string' ? sourcePage.slice(0, 200) : '',
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return handleApiError('submit-enquiry', err, 'Something went wrong. Please try again.');
  }
}
