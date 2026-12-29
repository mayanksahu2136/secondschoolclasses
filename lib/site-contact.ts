export const SSC_CONTACT = {
  name: 'Second School Classes',
  city: 'Prayagraj',
  phone: '+91 78449 97666',
  phoneTel: '+917844997666',
  whatsappDigits: '917844997666',
  email: 'secondschoolclasses@gmail.com',
  address:
    'MIG 88, Preetam Nagar Colony (Sulem Sarai / Dhoomanganj), Prayagraj, Uttar Pradesh – 211011 (opposite Vivekanand Shiksha Niketan School, near UCO Bank)',
  hours: 'Mon–Sat · 3:00 PM – 8:00 PM (confirm batch timings before visiting)',
  mapQuery: 'MIG 88 Preetam Nagar Colony Dhoomanganj Prayagraj 211011 Uttar Pradesh',
  rating: '4.7/5 on Justdial (26 ratings)',
  instagram: 'https://www.instagram.com/secondschoolclasses/',
  facebook: 'https://www.facebook.com/second.school.classes/',
  whatsappMessage:
    'Hello Second School Classes, I would like to enquire about classes, batch timings, and admissions.',
  aboutSummary:
    'Coaching & tuition institute in Preetam Nagar, Prayagraj offering CBSE & ICSE classes (Pre-Nursery/LKG to Class 12), Spoken English, typing, and computer courses (NIELIT O Level, MS Office, HTML, CSS, JavaScript & Python).',
} as const;

export function buildTelHref(rawPhone?: string): string {
  const cleaned = (rawPhone || SSC_CONTACT.phoneTel).replace(/[^\d+]/g, '');
  return `tel:${cleaned || SSC_CONTACT.phoneTel}`;
}

export function buildWhatsAppHref(rawPhone?: string, customUrl?: string): string {
  const text = encodeURIComponent(SSC_CONTACT.whatsappMessage);
  if (customUrl && /^https?:\/\//i.test(customUrl.trim())) {
    const trimmed = customUrl.trim();
    return trimmed.includes('?') ? trimmed : `${trimmed}?text=${text}`;
  }
  const digitsOnly = (rawPhone || SSC_CONTACT.whatsappDigits).replace(/\D/g, '');
  const fullDigits =
    digitsOnly.length === 10 ? `91${digitsOnly}` : digitsOnly || SSC_CONTACT.whatsappDigits;
  return `https://wa.me/${fullDigits}?text=${text}`;
}
