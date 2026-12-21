import { hashPassword } from '../passwords';

const P = 'Riwaq@2026';

const CATEGORIES = [
  ['apartment', 'شقة', 'Apartment'],
  ['studio', 'استوديو', 'Studio'],
  ['duplex', 'دوبلكس', 'Duplex'],
  ['penthouse', 'بنتهاوس', 'Penthouse'],
  ['villa', 'فيلا', 'Villa'],
  ['chalet', 'شاليه', 'Chalet'],
];

const AMEN = [
  'wifi', 'parking', 'gym', 'pool', 'elevator', 'security',
  'balcony', 'ac', 'washer', 'kitchen', 'garden', 'doorman', 'pets',
];

const LISTINGS = [
  {
    broker: 0, cat: 'apartment',
    title_ar: 'شقة مفروشة بلكونة على النيل في الزمالك',
    title_en: 'Furnished balcony flat facing the Nile, Zamalek',
    description_ar:
      'شقة مفروشة بالكامل في شارع هادي في الزمالك، الدور الرابع بأسانسير. الصالة واسعة ببلكونة بتطل على النيل مباشرة، مطبخ مجهّز بالكامل، وغرفة نوم رئيسية بدولاب كبير. التكييف في كل الغرف والواي فاي مركّب. العمارة فيها بواب وأمن، ومناسبة لسكن فرد أو زوجين.',
    description_en:
      'Fully furnished flat on a quiet Zamalek street, fourth floor with a lift. A wide living room opens onto a balcony straight over the Nile, with a full kitchen and a main bedroom with built-in wardrobes. Air conditioning throughout, Wi-Fi already installed. The building has a doorman and security, and it suits a single tenant or a couple.',
    city: 'القاهرة', district: 'الزمالك', address: 'شارع البرازيل، الزمالك',
    price: 18000, area: 120, rooms: 2, baths: 1, floor: 4, total: 8,
    furnished: 1, status: 'published', featured: 1,
    amenities: ['wifi', 'elevator', 'security', 'balcony', 'ac', 'kitchen', 'doorman'],
    photos: ['living-1', 'bedroom-1', 'kitchen-1', 'bath-1', 'balcony-1'],
  },
  {
    broker: 1, cat: 'duplex',
    title_ar: 'دوبلكس بحديقة خاصة في المعادي',
    title_en: 'Duplex with a private garden in Maadi',
    description_ar:
      'دوبلكس على دورين في منطقة دجلة المعادي، بحديقة خاصة 40 متر. الدور الأرضي صالة كبيرة بالريسبشن والمطبخ وغرفة ضيوف، والدور العلوي فيه ثلاث غرف نوم وحمامين. تشطيب سوبر لوكس، أرضيات باركيه، ومطبخ ألماني. الباركينج جوه الكومباوند.',
    description_en:
      'A two-floor duplex in Degla, Maadi, with a private 40 m² garden. The ground floor holds a large reception, kitchen and guest room; upstairs are three bedrooms and two bathrooms. Super-lux finishing, parquet floors, German kitchen. Parking inside the compound.',
    city: 'القاهرة', district: 'المعادي', address: 'دجلة، المعادي',
    price: 25000, area: 180, rooms: 3, baths: 2, floor: 1, total: 2,
    furnished: 0, status: 'published', featured: 1,
    amenities: ['parking', 'garden', 'ac', 'kitchen', 'security', 'balcony'],
    photos: ['living-2', 'dining-1', 'bedroom-2', 'kitchen-2', 'bath-2', 'balcony-2'],
  },
  {
    broker: 0, cat: 'penthouse',
    title_ar: 'بنتهاوس بتراس بانورامي في التجمع الخامس',
    title_en: 'Penthouse with a panoramic terrace, Fifth Settlement',
    description_ar:
      'بنتهاوس في كمبوند بالتجمع الخامس بتراس 60 متر يطل على لاندسكيب مفتوح. أربع غرف نوم، ريسبشن بثلاث قطع، مطبخ أمريكي مفتوح، وغرفة خدمة. الكمبوند فيه أمن 24 ساعة، جيم، وحمام سباحة. السعر شامل صيانة الكمبوند.',
    description_en:
      'Penthouse in a Fifth Settlement compound with a 60 m² terrace over open landscaping. Four bedrooms, a three-piece reception, open American kitchen and a maid room. The compound has 24h security, a gym and a pool. Rent includes compound maintenance.',
    city: 'القاهرة', district: 'التجمع الخامس', address: 'الحي الأول، التجمع الخامس',
    price: 35000, area: 220, rooms: 4, baths: 3, floor: 6, total: 6,
    furnished: 0, status: 'published', featured: 1,
    amenities: ['parking', 'gym', 'pool', 'elevator', 'security', 'ac', 'kitchen', 'balcony'],
    photos: ['living-3', 'dining-2', 'bedroom-3', 'kitchen-3', 'bath-3', 'balcony-3', 'exterior-1'],
  },
  {
    broker: 2, cat: 'studio',
    title_ar: 'استوديو مجهّز في مصر الجديدة',
    title_en: 'Ready studio in Heliopolis',
    description_ar:
      'استوديو 45 متر في مصر الجديدة، قريب من مترو كلية البنات. مجهّز بالكامل: سرير، مكتب، مطبخ صغير، وحمام حديث. مناسب لطالب أو موظف. الكهرباء والمياه على المستأجر، والواي فاي موجود.',
    description_en:
      'A 45 m² studio in Heliopolis, close to the College of Girls metro station. Fully set up: bed, desk, kitchenette and a modern bathroom. Good for a student or a single professional. Utilities in the tenants name, Wi-Fi present.',
    city: 'القاهرة', district: 'مصر الجديدة', address: 'شارع النزهة، مصر الجديدة',
    price: 9500, area: 45, rooms: 1, baths: 1, floor: 2, total: 5,
    furnished: 1, status: 'published', featured: 0,
    amenities: ['wifi', 'elevator', 'kitchen', 'ac', 'washer'],
    photos: ['living-4', 'kitchen-4', 'bath-4'],
  },
  {
    broker: 1, cat: 'apartment',
    title_ar: 'شقة عائلية في الشيخ زايد بفيو مفتوح',
    title_en: 'Family flat in Sheikh Zayed with an open view',
    description_ar:
      'شقة 110 متر في الشيخ زايد، الحي السابع، بفيو مفتوح على لاندسكيب. غرفتين نوم، حمامين، ريسبشن واسع ومطبخ. العمارة جديدة وفيها أسانسير وباركينج. قريبة من مول العرب والمدارس الدولية.',
    description_en:
      'A 110 m² flat in Sheikh Zayed, seventh district, looking out over open landscaping. Two bedrooms, two bathrooms, a wide reception and kitchen. New building with a lift and parking. Close to Mall of Arabia and the international schools.',
    city: 'الجيزة', district: 'الشيخ زايد', address: 'الحي السابع، الشيخ زايد',
    price: 14000, area: 110, rooms: 2, baths: 2, floor: 3, total: 6,
    furnished: 0, status: 'pending', featured: 0,
    amenities: ['parking', 'elevator', 'balcony', 'ac', 'kitchen', 'security'],
    photos: ['living-5', 'bedroom-4', 'kitchen-5', 'bath-5'],
  },
  {
    broker: 2, cat: 'apartment',
    title_ar: 'شقة بتشطيب حديث في المهندسين',
    title_en: 'Newly finished flat in Mohandessin',
    description_ar:
      'شقة 130 متر في شارع رئيسي بالمهندسين، تشطيب حديث 2025. ثلاث غرف نوم، حمامين، ريسبشن كبير ومطبخ مجهّز. الدور الخامس بأسانسير، والبلكونة بتطل على شارع هادي. قريبة من مترو البحوث.',
    description_en:
      'A 130 m² flat on a main Mohandessin street, finished in 2025. Three bedrooms, two bathrooms, a large reception and an equipped kitchen. Fifth floor with a lift, balcony over a quiet street. Near Behooth metro.',
    city: 'الجيزة', district: 'المهندسين', address: 'شارع جامعة الدول، المهندسين',
    price: 16500, area: 130, rooms: 3, baths: 2, floor: 5, total: 9,
    furnished: 0, status: 'published', featured: 0,
    amenities: ['elevator', 'balcony', 'ac', 'kitchen', 'security'],
    photos: ['living-2', 'dining-3', 'bedroom-5', 'kitchen-1', 'bath-2'],
  },
  {
    broker: 0, cat: 'villa',
    title_ar: 'فيلا مستقلة بحديقة في 6 أكتوبر',
    title_en: 'Standalone villa with a garden, 6th of October',
    description_ar:
      'فيلا مستقلة 320 متر على أرض 500 متر في 6 أكتوبر، بحديقة وجراج لسيارتين. خمس غرف نوم، أربع حمامات، ريسبشن بثلاث قطع، مطبخ كبير وغرفة خدمة. المكان هادي ومناسب لعيلة كبيرة، وقريب من طريق مصر إسكندرية الصحراوي.',
    description_en:
      'A 320 m² standalone villa on 500 m² of land in 6th of October, with a garden and a two-car garage. Five bedrooms, four bathrooms, a three-piece reception, a big kitchen and a maid room. Quiet and right for a large family, close to the Cairo-Alexandria desert road.',
    city: 'الجيزة', district: '6 أكتوبر', address: 'الحي المتميز، 6 أكتوبر',
    price: 40000, area: 320, rooms: 5, baths: 4, floor: 0, total: 2,
    furnished: 0, status: 'published', featured: 0,
    amenities: ['parking', 'garden', 'ac', 'kitchen', 'security', 'doorman'],
    photos: ['exterior-2', 'living-1', 'dining-4', 'bedroom-1', 'kitchen-2', 'bath-3'],
  },
  {
    broker: 1, cat: 'apartment',
    title_ar: 'شقة اقتصادية في مدينة نصر',
    title_en: 'Well-priced flat in Nasr City',
    description_ar:
      'شقة 95 متر في مدينة نصر، الحي العاشر، الدور الثاني. غرفتين نوم، حمام، ريسبشن ومطبخ. العمارة قديمة بس نظيفة وفيها أسانسير. قريبة من جامعة الأزهر وخدمات الحي.',
    description_en:
      'A 95 m² flat in Nasr City, tenth district, second floor. Two bedrooms, one bathroom, reception and kitchen. The building is older but clean and has a lift. Near Al-Azhar University and the districts services.',
    city: 'القاهرة', district: 'مدينة نصر', address: 'الحي العاشر، مدينة نصر',
    price: 11000, area: 95, rooms: 2, baths: 1, floor: 2, total: 7,
    furnished: 0, status: 'pending', featured: 0,
    amenities: ['elevator', 'kitchen', 'balcony'],
    photos: ['living-4', 'bedroom-2', 'kitchen-3'],
  },
  {
    broker: 2, cat: 'apartment',
    title_ar: 'شقة بوسط البلد بسقف عالي وشبابيك كبيرة',
    title_en: 'Downtown flat with high ceilings and tall windows',
    description_ar:
      'شقة 80 متر في عمارة تاريخية بوسط البلد، سقف عالي 4 متر وشبابيك خشب كبيرة. غرفتين وحمام وريسبشن واسع. العمارة بتراث معماري جميل وقريبة من مترو محمد نجيب. مناسبة لمكتب صغير أو سكن.',
    description_en:
      'An 80 m² flat in a historic Downtown building, 4 m ceilings and tall timber windows. Two rooms, a bathroom and a wide reception. The building has real architectural character and sits near Mohamed Naguib metro. Works as a small office or a home.',
    city: 'القاهرة', district: 'وسط البلد', address: 'شارع عبد الخالق ثروت، وسط البلد',
    price: 8000, area: 80, rooms: 2, baths: 1, floor: 3, total: 5,
    furnished: 0, status: 'published', featured: 0,
    amenities: ['wifi', 'kitchen', 'balcony'],
    photos: ['living-5', 'dining-5', 'bedroom-3', 'bath-1'],
  },
  {
    broker: 0, cat: 'chalet',
    title_ar: 'شاليه بفيو بحر في العين السخنة',
    title_en: 'Sea-view chalet in Ain Sokhna',
    description_ar:
      'شاليه 100 متر في قرية بالعين السخنة، الدور الأرضي بتراس على البحر مباشرة. غرفتين نوم، حمامين، صالة ومطبخ مفتوح. القرية فيها حمامات سباحة وشاطئ خاص وأمن. متاح للإيجار الشهري أو الموسمي.',
    description_en:
      'A 100 m² chalet in an Ain Sokhna village, ground floor with a terrace straight onto the sea. Two bedrooms, two bathrooms, a living area and open kitchen. The village has pools, a private beach and security. Available monthly or seasonally.',
    city: 'السويس', district: 'العين السخنة', address: 'قرية الزعفرانة، العين السخنة',
    price: 20000, area: 100, rooms: 2, baths: 2, floor: 0, total: 2,
    furnished: 1, status: 'published', featured: 1,
    amenities: ['pool', 'security', 'ac', 'kitchen', 'balcony', 'parking'],
    photos: ['balcony-4', 'living-1', 'bedroom-4', 'bath-5', 'kitchen-4'],
  },
];

function daysAgo(days) {
  return new Date(Date.now() - days * 86400000).toISOString();
}

export async function seed(conn) {
  const now = new Date().toISOString();

  for (const [slug, ar, en] of CATEGORIES) {
    await conn.run(`INSERT INTO categories (slug, name_ar, name_en) VALUES (?, ?, ?)`, [slug, ar, en]);
  }
  const cats = await conn.all(`SELECT id, slug FROM categories`);
  const catId = (slug) => cats.find((c) => c.slug === slug).id;

  const people = [
    ['نادر فتحي', 'broker@riwaq.app', 'broker', '+201001234567', 'فتحي للعقارات', 'سمسار عقارات في القاهرة منذ 2012، متخصص في الزمالك والمعادي والتجمع.'],
    ['سلمى عبد الرحمن', 'salma@riwaq.app', 'broker', '+201112345678', 'سلمى للعقارات', 'بشتغل في إيجار الشقق العائلية في غرب القاهرة والكمبوندات.'],
    ['كريم منصور', 'karim@riwaq.app', 'broker', '+201223456789', 'منصور بروبرتيز', 'استوديوهات وشقق صغيرة للشباب في وسط البلد ومصر الجديدة.'],
    ['إدارة رواق', 'admin@riwaq.app', 'admin', '+201000000000', 'Riwaq', 'فريق مراجعة الإعلانات.'],
    ['هدى سامي', 'tenant@riwaq.app', 'tenant', '+201098765432', null, null],
    ['عمر خالد', 'omar@riwaq.app', 'tenant', '+201287654321', null, null],
  ];

  const ids = [];
  for (const [name, email, role, phone, company, bio] of people) {
    const row = await conn.all(
      `INSERT INTO users (name, email, password_hash, role, phone, company, bio, verified, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [name, email, hashPassword(P), role, phone, company, bio, role === 'broker' ? 1 : 0, now]
    );
    ids.push(row[0].id);
  }
  const brokers = ids.slice(0, 3);
  const tenants = [ids[4], ids[5]];

  const listingIds = [];
  for (let i = 0; i < LISTINGS.length; i += 1) {
    const l = LISTINGS[i];
    const created = daysAgo(12 - i);
    const row = await conn.all(
      `INSERT INTO listings (broker_id, category_id, title_ar, title_en, description_ar, description_en,
        city, district, address, price_monthly, area_m2, rooms, bathrooms, floor, total_floors,
        furnished, amenities, cover, status, featured, available_from, views, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`,
      [
        brokers[l.broker], catId(l.cat), l.title_ar, l.title_en, l.description_ar, l.description_en,
        l.city, l.district, l.address, l.price, l.area, l.rooms, l.baths, l.floor, l.total,
        l.furnished, JSON.stringify(l.amenities), `/photos/${l.photos[0]}.jpg`, l.status, l.featured,
        daysAgo(-5), 120 + i * 37, created, created,
      ]
    );
    const id = row[0].id;
    listingIds.push(id);
    const rooms = ['living', 'bedroom', 'kitchen', 'bath', 'balcony', 'dining', 'exterior'];
    for (let p = 0; p < l.photos.length; p += 1) {
      const file = l.photos[p];
      const room = rooms.find((r) => file.startsWith(r)) || null;
      await conn.run(
        `INSERT INTO listing_photos (listing_id, url, room, position) VALUES (?, ?, ?, ?)`,
        [id, `/photos/${file}.jpg`, room, p]
      );
    }
  }

  // accounts start empty on purpose: no seeded favourites, inquiries, tours or reports
  return { users: ids.length, listings: listingIds.length };
}

export { AMEN, CATEGORIES };
