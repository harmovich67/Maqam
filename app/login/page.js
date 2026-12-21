import Image from 'next/image';
import { redirect } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import AuthForm from '@/components/AuthForm';
import { t } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const locale = await getLocale();
  return { title: locale === 'en' ? 'Log in' : 'تسجيل الدخول', robots: { index: false, follow: true } };
}

export default async function LoginPage() {
  const locale = await getLocale();
  const user = await currentUser();
  if (user) redirect('/app');

  return (
    <div className="min-h-dvh bg-cream">
      <SiteHeader />
      <main className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-16">
        <div className="hidden lg:block">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem]">
            <Image src="/photos/living-3.jpg" alt="" fill sizes="480px" className="object-cover" priority />
            <div className="absolute inset-0 bg-gradient-to-t from-night/80 to-transparent" />
            <div className="absolute inset-x-5 bottom-5 text-cream">
              <p className="eyebrow text-brass-soft">{t(locale, 'brand')}</p>
              <p className="mt-1 font-display text-xl font-extrabold leading-snug">{t(locale, 'tagline')}</p>
            </div>
          </div>
        </div>

        <div>
          <h1 className="font-display text-3xl font-extrabold">{t(locale, 'welcome_back')}</h1>
          <p className="mt-1.5 text-sm font-semibold text-muted">
            {locale === 'en' ? 'Sign in to manage units, saves and requests.' : 'ادخل تدير وحداتك ومحفوظاتك وطلباتك.'}
          </p>
          <div className="mt-6">
            <AuthForm mode="login" locale={locale} />
          </div>
        </div>
      </main>
    </div>
  );
}
