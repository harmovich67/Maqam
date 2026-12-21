export default function manifest() {
  return {
    name: 'رواق · Riwaq',
    short_name: 'رواق',
    description: 'منصة إيجار عقارات في مصر: شقق مراجَعة من سماسرة موثوقين وجولة ثلاثية الأبعاد لكل وحدة.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    lang: 'ar',
    dir: 'rtl',
    background_color: '#12140f',
    theme_color: '#12140f',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
