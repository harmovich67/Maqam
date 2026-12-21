import fs from 'node:fs';

const edit = (path, pairs) => {
  let s = fs.readFileSync(path, 'utf8');
  for (const [oldText, newText] of pairs) {
    if (!s.includes(oldText)) {
      console.log('MISS', path, oldText.slice(0, 70).replace(/\n/g, ' '));
      continue;
    }
    s = s.replace(oldText, newText);
  }
  fs.writeFileSync(path, s);
  console.log('ok', path);
};

// 3) seed only the catalogue: no seeded favourites, inquiries or reports
edit('lib/db/seed.js', [
  [
    `  for (const [i, listingId] of listingIds.slice(0, 5).entries()) {
    await conn.run(\`INSERT INTO favourites (user_id, listing_id, created_at) VALUES (?, ?, ?)\`, [
      tenants[i % 2], listingId, now,
    ]);
  }

  await conn.run(
    \`INSERT INTO inquiries (listing_id, broker_id, tenant_id, name, phone, message, status, created_at)
     VALUES (?,?,?,?,?,?,?,?)\`,
    [listingIds[0], brokers[0], tenants[0], 'هدى سامي', '+201098765432',
      'مهتمة بالشقة، ممكن معاينة يوم السبت الصبح؟', 'new', daysAgo(1)]
  );
  await conn.run(
    \`INSERT INTO inquiries (listing_id, broker_id, tenant_id, name, phone, message, status, created_at)
     VALUES (?,?,?,?,?,?,?,?)\`,
    [listingIds[1], brokers[1], tenants[1], 'عمر خالد', '+201287654321',
      'هل الدوبلكس متاح من أول الشهر الجاي؟', 'read', daysAgo(3)]
  );

  await conn.run(
    \`INSERT INTO reports (listing_id, reporter_id, reason, status, created_at) VALUES (?,?,?,?,?)\`,
    [listingIds[7], tenants[0], 'السعر في الإعلان مختلف عن اللي اتقالي على التليفون.', 'open', daysAgo(2)]
  );

  return { users: ids.length, listings: listingIds.length };`,
    `  // accounts start empty on purpose: no seeded favourites, inquiries, tours or reports
  return { users: ids.length, listings: listingIds.length };`,
  ],
]);

// 7) pagination in the catalogue query
edit('lib/queries.js', [
  [
    `  return all(\`\${BASE} WHERE \${where.join(' AND ')} ORDER BY \${order} LIMIT 60\`, args);
}`,
    `  const pageSize = 9;
  const requested = Math.max(1, Number(params.page) || 1);
  const countRow = await get(
    \`SELECT COUNT(*) AS n FROM listings l
       JOIN categories c ON c.id = l.category_id
       JOIN users u ON u.id = l.broker_id
      WHERE \${where.join(' AND ')}\`,
    args
  );
  const total = Number(countRow?.n || 0);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requested, pages);
  const items = await all(
    \`\${BASE} WHERE \${where.join(' AND ')} ORDER BY \${order} LIMIT ? OFFSET ?\`,
    [...args, pageSize, (page - 1) * pageSize]
  );
  return { items, total, page, pages };
}`,
  ],
]);

// 10) inbox clears the fixed bar
edit('app/app/inbox/page.js', [
  [
    `    return (
      <div className="space-y-5">
        <header>
          <p className="eyebrow">{t(locale, 'app')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'inbox')}</h1>
          <p className="mt-1 text-sm font-semibold text-muted">
            {locale === 'en' ? 'Your viewing requests' : 'طلبات المعاينة بتاعتك'}`,
    `    return (
      <div className="space-y-5 pb-24 lg:pb-0">
        <header>
          <p className="eyebrow">{t(locale, 'app')}</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'inbox')}</h1>
          <p className="mt-1 text-sm font-semibold text-muted">
            {locale === 'en' ? 'Your viewing requests' : 'طلبات المعاينة بتاعتك'}`,
  ],
  [
    `  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">{t(locale, 'app')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'inbox')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{items.length} {t(locale, 'inquiries')}</p>`,
    `  return (
    <div className="space-y-5 pb-24 lg:pb-0">
      <header>
        <p className="eyebrow">{t(locale, 'app')}</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">{t(locale, 'inbox')}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{items.length} {t(locale, 'inquiries')}</p>`,
  ],
]);
