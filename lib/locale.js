import { cookies } from 'next/headers';
import { LOCALES } from './i18n';

export async function getLocale() {
  const store = await cookies();
  const value = store.get('riwaq_locale')?.value;
  return LOCALES.includes(value) ? value : 'ar';
}
