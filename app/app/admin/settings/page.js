import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { BillingSettingsForm } from '@/components/BillingAdmin';
import { currentUser } from '@/lib/auth';
import { getLocale } from '@/lib/locale';
import { getBilling } from '@/lib/billing';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const ar = locale !== 'en';
  if (user.role !== 'admin') {
    return <p className="card p-6 text-sm font-bold text-muted">{ar ? 'للأدمن بس.' : 'Admins only.'}</p>;
  }
  const settings = await getBilling();

  return (
    <div className="space-y-4">
      <Link href="/app/admin/billing" className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink">
        <ArrowLeft size={14} className="rtl:-scale-x-100" />
        {ar ? 'العمولات والباقات' : 'Commission & packages'}
      </Link>
      <header>
        <p className="eyebrow">{ar ? 'الأدمن' : 'Admin'}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{ar ? 'إعدادات الفلوس' : 'Money settings'}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">
          {ar ? 'رقم إنستاباي، قاعدة العمولة، وأسعار الباقات — كلها من هنا من غير كود.' : 'InstaPay number, commission rule and package prices — all editable here.'}
        </p>
      </header>
      <BillingSettingsForm settings={settings} locale={locale} />
    </div>
  );
}
