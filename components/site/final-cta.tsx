import Link from 'next/link';
import { ArrowRight, PhoneCall } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function FinalCta({ settings }: { settings?: Record<string, string> }) {
  const title = settings?.cta_title || 'Start Your Learning Journey Today.';
  const subtitle =
    settings?.cta_subtitle ||
    'Talk to our counsellors, visit a class, or simply ask us how we can help.';

  return (
    <section className="bg-primary py-14 lg:py-16">
      <div className="container-wide text-center">
        <h2 className="text-2xl font-extrabold text-white sm:text-4xl">{title}</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/75">{subtitle}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/contact?enquiry=true">
            <Button size="lg" variant="gold">
              Enquire Now <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/contact">
            <Button size="lg" variant="outlineLight">
              <PhoneCall className="h-4 w-4" /> Contact Us
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
