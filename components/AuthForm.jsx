'use client';

import { useActionState, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { loginAction, signupAction } from '@/lib/actions';
import { t } from '@/lib/i18n';

const SHOW_DEMO = process.env.NEXT_PUBLIC_DEMO === '1';

const DEMOS = [
  { role: 'admin_role', email: 'admin@riwaq.app' },
  { role: 'broker_role', email: 'broker@riwaq.app' },
  { role: 'tenant', email: 'tenant@riwaq.app' },
];

export default function AuthForm({ mode, locale }) {
  const action = mode === 'login' ? loginAction : signupAction;
  const [state, formAction, pending] = useActionState(action, {});
  const [role, setRole] = useState('tenant');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="space-y-5">
      <form action={formAction} className="space-y-3.5">
        {mode === 'signup' ? (
          <>
            <div>
              <label className="label" htmlFor="name">{locale === 'en' ? 'Full name' : 'الاسم بالكامل'}</label>
              <input id="name" name="name" required className="field" />
            </div>
            <div>
              <span className="label">{t(locale, 'account_type')}</span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['tenant', t(locale, 'tenant')],
                  ['broker', t(locale, 'broker_role')],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRole(value)}
                    className={`tap-target rounded-2xl border px-3 py-3 text-sm font-bold transition ${
                      role === value ? 'border-ink bg-ink text-cream' : 'border-ink/10 bg-white text-ink-soft'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input type="hidden" name="role" value={role} />
            </div>
          </>
        ) : null}

        <div>
          <label className="label" htmlFor="email">{t(locale, 'email')}</label>
          <input
            id="email"
            name="email"
            type="email"
            dir="ltr"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="password">{t(locale, 'password')}</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field"
            dir="ltr"
          />
        </div>
        {mode === 'signup' ? (
          <>
            <div>
              <label className="label" htmlFor="phone">{t(locale, 'phone')}</label>
              <input id="phone" name="phone" type="tel" dir="ltr" className="field" />
            </div>
            {role === 'broker' ? (
              <div>
                <label className="label" htmlFor="company">{t(locale, 'company')}</label>
                <input id="company" name="company" className="field" />
              </div>
            ) : null}
          </>
        ) : null}

        {state?.error ? (
          <p className="rounded-xl bg-[#f6e0da] px-3 py-2 text-xs font-bold text-[#8c3a25]">
            {state.error === 'taken' ? t(locale, 'email_taken') : state.error === 'bad' ? t(locale, 'wrong_login') : t(locale, 'required')}
          </p>
        ) : null}

        <button disabled={pending} className="btn btn-primary w-full">
          {pending ? '…' : mode === 'login' ? t(locale, 'login') : t(locale, 'signup')}
          <ArrowRight size={16} className="rtl:-scale-x-100" />
        </button>
      </form>

      {mode === 'login' && SHOW_DEMO ? (
        <div className="space-y-2 rounded-2xl border border-dashed border-ink/15 bg-white/60 p-3.5">
          <p className="eyebrow">{t(locale, 'demo_accounts')}</p>
          <div className="flex flex-wrap gap-2">
            {DEMOS.map((demo) => (
              <button
                key={demo.email}
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword('Riwaq@2026');
                }}
                className="rounded-full bg-sand px-3 py-1.5 text-[0.7rem] font-bold text-ink-soft hover:bg-brass-soft"
              >
                {t(locale, demo.role)}
              </button>
            ))}
          </div>
          <p className="text-[0.72rem] font-semibold text-muted" dir="ltr">
            broker@riwaq.app · Riwaq@2026
          </p>
        </div>
      ) : null}

      <p className="text-center text-xs font-semibold text-muted">
        {mode === 'login'
          ? locale === 'en' ? 'New here? ' : 'أول مرة؟ '
          : locale === 'en' ? 'Already have an account? ' : 'عندك حساب؟ '}
        <Link
          href={mode === 'login' ? '/signup' : '/login'}
          className="font-bold text-ink underline underline-offset-4"
        >
          {mode === 'login' ? t(locale, 'signup') : t(locale, 'login')}
        </Link>
      </p>
    </div>
  );
}
