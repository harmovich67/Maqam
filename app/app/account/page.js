import { ShieldCheck, LogOut, Globe } from 'lucide-react';
import ProfileForm from '@/components/ProfileForm';
import LocaleSwitch from '@/components/LocaleSwitch';
import { currentUser } from '@/lib/auth';
import { t, dateLabel } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { logoutAction } from '@/lib/actions';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await currentUser();
  const locale = await getLocale();
  const roleLabel = user.role === 'admin' ? 'admin_role' : user.role === 'broker' ? 'broker_role' : 'tenant';

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'account')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{user.name}</h1>
        <p className="mt-1 text-sm font-semibold text-muted" dir="ltr">{user.email}</p>
      </header>

      <div className="card flex items-center gap-3 p-4">
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-ink text-xl font-black text-cream">
          {user.name?.slice(0, 1)}
        </span>
        <div>
          <p className="flex items-center gap-1.5 text-sm font-extrabold">
            {t(locale, roleLabel)}
            {user.role === 'broker' && user.verified ? <ShieldCheck size={14} className="text-brass" /> : null}
          </p>
          <p className="text-[0.7rem] font-semibold text-muted">
            {t(locale, 'member_since')} {dateLabel(user.created_at, locale)}
          </p>
        </div>
      </div>

      <section className="card p-4">
        <h2 className="mb-3 font-display text-base font-extrabold">{t(locale, 'account')}</h2>
        <ProfileForm locale={locale} user={user} />
      </section>

      <section className="card flex items-center justify-between p-4">
        <span className="flex items-center gap-2 text-sm font-bold">
          <Globe size={16} className="text-brass" />
          {t(locale, 'language')}
        </span>
        <LocaleSwitch locale={locale} />
      </section>

      <form action={logoutAction}>
        <button className="btn btn-ghost w-full text-clay">
          <LogOut size={15} className="rtl:-scale-x-100" />
          {t(locale, 'logout')}
        </button>
      </form>
    </div>
  );
}
