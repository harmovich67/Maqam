import { Cairo, Instrument_Serif } from 'next/font/google';
import './globals.css';
import { getLocale } from '@/lib/locale';
import { SITE_URL, COPY } from '@/lib/site';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-cairo',
  display: 'swap',
});

const instrument = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument',
  display: 'swap',
});

export async function generateMetadata() {
  const locale = await getLocale();
  const c = COPY[locale] || COPY.ar;
  const other = locale === 'ar' ? 'en' : 'ar';

  return {
    metadataBase: new URL(SITE_URL),
    title: { default: c.title, template: c.template },
    description: c.description,
    keywords: c.keywords,
    applicationName: 'رواق · Riwaq',
    authors: [{ name: 'Riwaq' }],
    creator: 'Riwaq',
    publisher: 'Riwaq',
    category: 'real estate',
    formatDetection: { telephone: false, email: false, address: false },
    manifest: '/manifest.webmanifest',
    appleWebApp: { capable: true, title: 'رواق', statusBarStyle: 'black-translucent' },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    openGraph: {
      type: 'website',
      siteName: 'رواق · Riwaq',
      title: c.title,
      description: c.description,
      locale: c.ogLocale,
      alternateLocale: [COPY[other].ogLocale],
      images: [{ url: '/og.png', width: 1200, height: 630, alt: 'رواق · Riwaq — إيجار راقي' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: c.title,
      description: c.description,
      images: ['/og.png'],
    },
  };
}

export const viewport = {
  themeColor: '#12140f',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'رواق · Riwaq',
      inLanguage: ['ar', 'en'],
      publisher: { '@id': `${SITE_URL}/#org` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#org`,
      name: 'رواق · Riwaq',
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      areaServed: { '@type': 'Country', name: 'Egypt' },
    },
  ],
};

export default async function RootLayout({ children }) {
  const locale = await getLocale();
  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} className={`${cairo.variable} ${instrument.variable}`}>
      <body className="min-h-dvh">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        {children}
      </body>
    </html>
  );
}
