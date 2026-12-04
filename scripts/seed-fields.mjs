// Category fields for the focus categories: tyres, rims (also wheel sets with tyres) and phones.
// Spec and sources: docs/research/tyres-rims-phones.md. Estonian rules (studs 15.10–31.03, winter
// tyres 1.12–1.03, tread ≥ 3 mm in winter / 1.6 mm in summer) follow ERR/Transpordiamet; check the
// regulation text before quoting it as law.

const L = (et, ru, en) => ({ et, ru, en })
const opt = (v, et, ru = et, en = et) => ({ v, et, ru, en })
const nums = (list, suffix = '') => list.map(n => opt(String(n), `${n}${suffix}`))
const range = (from, to, step = 1) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => +(from + i * step).toFixed(1))
const yesNo = [opt('yes', 'Jah', 'Да', 'Yes'), opt('no', 'Ei', 'Нет', 'No')]
const newUsed = [opt('new', 'Uus', 'Новые', 'New'), opt('used', 'Kasutatud', 'Б/у', 'Used')]
const USED = { key: 'condition_tr', in: ['used'] }
const year = new Date().getFullYear()

/** Tyre fields. The rim category reuses them for wheel sets (showIf with_tyres = yes). */
function tyreFields(showIf, section) {
  const when = showIf ? { showIf } : {}
  return [
    { key: 'season', type: 'select', required: true, ...when, ...(section ? { section } : {}),
      label: L('Hooaeg', 'Сезон', 'Season'),
      options: [
        opt('summer', 'Suverehv', 'Летние', 'Summer'),
        opt('winter_studded', 'Naastrehv', 'Шипованные', 'Winter, studded'),
        opt('winter_nordic', 'Lamellrehv (Põhjamaade)', 'Фрикционные (северные)', 'Winter, Nordic friction'),
        opt('winter_central', 'Lamellrehv (Kesk-Euroopa)', 'Фрикционные (центр. Европа)', 'Winter, Central European'),
        opt('all_season', 'Universaalrehv', 'Всесезонные', 'All-season'),
      ] },
    { key: 'width_mm', type: 'select', required: true, ...when, label: L('Laius', 'Ширина', 'Width'), unit: 'mm', options: nums(range(125, 355, 10)) },
    { key: 'profile', type: 'select', required: true, ...when, label: L('Profiil', 'Профиль', 'Profile'), unit: '%', options: nums(range(25, 85, 5)) },
    { key: 'rim_in', type: 'select', required: true, ...when, label: L('Diameeter', 'Диаметр', 'Diameter'), options: range(12, 24).map(n => opt(String(n), `R${n}`)) },
    { key: 'tread_mm', type: 'number', ...when, min: 0, max: 15, step: 0.5, unit: 'mm', filter: 'range',
      label: L('Mustri sügavus (väikseim)', 'Глубина протектора (мин.)', 'Tread depth (lowest)'),
      hint: L('Mõõda iga rehvi ja kirjuta väikseim. Talvel peab olema vähemalt 3 mm, suvel 1,6 mm.',
        'Измерьте каждую шину и укажите наименьшее. Зимой минимум 3 мм, летом 1,6 мм.',
        'Measure every tyre and give the lowest. Winter minimum 3 mm, summer 1.6 mm.') },
    { key: 'dot_year', type: 'select', ...when, filter: 'range', label: L('Valmistusaasta (DOT)', 'Год выпуска (DOT)', 'Year made (DOT)'),
      options: nums(range(year - 15, year).reverse()),
      hint: L('DOT-koodi 4 viimast numbrit: 2321 = 23. nädal 2021.', 'Последние 4 цифры DOT: 2321 = 23 неделя 2021.', 'Last 4 digits of the DOT code: 2321 = week 23 of 2021.') },
    { key: 'brand', type: 'select', ...when, label: L('Tootja', 'Производитель', 'Brand'),
      options: ['Nokian', 'Continental', 'Michelin', 'Bridgestone', 'Goodyear', 'Hankook', 'Pirelli', 'Gislaved', 'Kumho', 'Nexen', 'Toyo', 'Yokohama', 'Dunlop', 'Falken', 'Sailun', 'Linglong', 'Triangle'].map(b => opt(b, b)).concat(opt('other', 'Muu', 'Другой', 'Other')) },
    { key: 'tyre_model', type: 'text', ...when, label: L('Mudel', 'Модель', 'Model'), hint: L('Nt Hakkapeliitta 10', 'Напр. Hakkapeliitta 10', 'E.g. Hakkapeliitta 10') },
    { key: 'studs', type: 'select', showIf: { key: 'season', in: ['winter_studded'] }, filter: false,
      label: L('Naastud', 'Шипы', 'Studs'),
      options: [opt('all', 'Kõik alles', 'Все на месте', 'All in place'), opt('few_missing', 'Mõni puudu', 'Несколько нет', 'A few missing'), opt('many_missing', 'Palju puudu', 'Много нет', 'Many missing')] },
    { key: 'mark_3pmsf', type: 'select', showIf: { key: 'season', in: ['winter_nordic', 'winter_central', 'all_season'] },
      label: L('Lumehelbe märk (3PMSF)', 'Знак снежинки (3PMSF)', 'Snowflake mark (3PMSF)'), options: yesNo,
      hint: L('Naastudeta talverehvil peab olema 3PMSF märk (alates 1.12.2022).', 'Нешипованная зимняя шина должна иметь знак 3PMSF (с 1.12.2022).', 'Studless winter tyres need the 3PMSF mark (since 1 Dec 2022).') },
    { key: 'load_speed', type: 'text', ...when, filter: false, label: L('Koormus- ja kiirusindeks', 'Индекс нагрузки и скорости', 'Load and speed index'), hint: L('Nt 91T', 'Напр. 91T', 'E.g. 91T') },
    { key: 'run_flat', type: 'select', ...when, label: L('Run-flat', 'Run-flat', 'Run-flat'), options: yesNo },
    { key: 'repaired', type: 'select', ...when, filter: false, label: L('Paigatud', 'Ремонтировались', 'Repaired'), options: yesNo },
  ]
}

const quantity = { key: 'quantity', type: 'select', required: true, label: L('Kogus', 'Количество', 'Quantity'), unit: 'tk', options: nums([1, 2, 3, 4, 5, 6, 8]) }
const conditionTR = { key: 'condition_tr', type: 'select', required: true, label: L('Seisukord', 'Состояние', 'Condition'), options: newUsed }

export const tyreCategory = {
  fields: [...tyreFields(null, null).slice(0, 4), conditionTR, quantity, ...tyreFields(null, null).slice(4),
    { key: 'vehicle', type: 'select', label: L('Sõiduk', 'Транспорт', 'Vehicle'),
      options: [opt('car', 'Sõiduauto', 'Легковой', 'Car'), opt('suv', 'Maastur / SUV', 'Внедорожник / SUV', 'SUV'), opt('van', 'Kaubik (C-rehv)', 'Фургон (C)', 'Van (C tyre)'), opt('moto', 'Mootorratas', 'Мотоцикл', 'Motorcycle')] },
  ],
  card: '{width_mm}/{profile} {rim_in} · {season} · {tread_mm} mm · {quantity} tk',
}

const PCD = ['4x98', '4x100', '4x108', '5x98', '5x100', '5x105', '5x108', '5x110', '5x112', '5x114.3', '5x115', '5x118', '5x120', '5x127', '5x130', '5x139.7', '5x150', '5x160', '6x114.3', '6x130', '6x139.7']
const MAKES = ['Audi', 'BMW', 'Citroën', 'Ford', 'Honda', 'Hyundai', 'Kia', 'Lexus', 'Mazda', 'Mercedes-Benz', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Renault', 'Seat', 'Skoda', 'Subaru', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo']

export const rimCategory = {
  fields: [
    conditionTR, quantity,
    { key: 'with_tyres', type: 'select', required: true, label: L('Rehvidega', 'С шинами', 'With tyres'),
      options: [opt('no', 'Ilma rehvideta', 'Без шин', 'Rims only'), opt('yes', 'Koos rehvidega (komplekt)', 'С шинами (комплект)', 'With tyres (wheel set)')] },
    { key: 'diameter_in', type: 'select', required: true, section: L('Veljed', 'Диски', 'Rims'), label: L('Diameeter', 'Диаметр', 'Diameter'), options: nums(range(13, 22), '"') },
    { key: 'pcd', type: 'select', required: true, label: L('Puurimine (PCD)', 'Сверловка (PCD)', 'Bolt pattern (PCD)'), options: PCD.map(p => opt(p, p)).concat(opt('other', 'Muu', 'Другая', 'Other')) },
    { key: 'width_j', type: 'select', label: L('Laius (J)', 'Ширина (J)', 'Width (J)'), options: nums(range(4.5, 12, 0.5), 'J') },
    { key: 'offset_et', type: 'number', min: -50, max: 80, unit: 'mm', filter: 'range', label: L('ET (sissepress)', 'Вылет (ET)', 'Offset (ET)') },
    { key: 'center_bore', type: 'number', min: 40, max: 130, step: 0.1, unit: 'mm', filter: false, label: L('Keskava', 'Центральное отверстие', 'Centre bore') },
    { key: 'material', type: 'select', required: true, label: L('Materjal', 'Материал', 'Material'),
      options: [opt('alloy', 'Valuvelg', 'Литые', 'Alloy'), opt('steel', 'Plekkvelg', 'Штампованные', 'Steel'), opt('forged', 'Sepisvelg', 'Кованые', 'Forged')] },
    { key: 'origin', type: 'select', label: L('Päritolu', 'Происхождение', 'Origin'), options: [opt('oem', 'Originaal', 'Оригинал', 'Original (OEM)'), opt('aftermarket', 'Järelturg', 'Неоригинал', 'Aftermarket')] },
    { key: 'fits_make', type: 'select', label: L('Sobib margile', 'Подходит для марки', 'Fits make'), options: MAKES.map(m => opt(m, m)) },
    { key: 'colour', type: 'select', label: L('Värv', 'Цвет', 'Colour'),
      options: [opt('silver', 'Hõbe', 'Серебристый', 'Silver'), opt('black', 'Must', 'Чёрный', 'Black'), opt('grey', 'Grafiit / hall', 'Графит / серый', 'Graphite / grey'), opt('polished', 'Poleeritud / kahevärviline', 'Полированный / двухцветный', 'Polished / two-tone'), opt('other', 'Muu', 'Другой', 'Other')] },
    // How they look: what rim buyers care about most.
    { key: 'curb_rash', type: 'select', showIf: USED, required: true, section: L('Välimus', 'Внешний вид', 'Looks'), label: L('Äärekriimud', 'Царапины по краю', 'Kerb scratches'),
      options: [opt('none', 'Puuduvad', 'Нет', 'None'), opt('light', 'Väikesed', 'Небольшие', 'Light'), opt('heavy', 'Suured', 'Сильные', 'Heavy')] },
    { key: 'bent', type: 'select', showIf: USED, required: true, filter: false, label: L('Kõver / viskab', 'Кривой / бьёт', 'Bent / wobbles'), options: yesNo },
    { key: 'cracked', type: 'select', showIf: USED, required: true, filter: false, label: L('Mõrad / keevitatud', 'Трещины / сварка', 'Cracked / welded'), options: yesNo },
    { key: 'refurbished', type: 'select', showIf: USED, filter: false, label: L('Taastatud / pulbervärvitud', 'Восстановлены / покрашены', 'Refurbished / powder-coated'), options: yesNo },
    { key: 'tpms', type: 'select', label: L('Rõhuandurid (TPMS)', 'Датчики давления (TPMS)', 'Pressure sensors (TPMS)'), options: yesNo },
    ...tyreFields({ key: 'with_tyres', in: ['yes'] }, L('Rehvid', 'Шины', 'Tyres')),
  ],
  card: '{diameter_in} · {pcd} · {width_j} ET{offset_et} · {with_tyres} · {quantity} tk',
}
// "Rehvidega" on a wheel-set listing: the card says "Koos rehvidega (komplekt)".

const IPHONES = ['iPhone 17 Pro Max', 'iPhone 17 Pro', 'iPhone Air', 'iPhone 17', 'iPhone 17e', 'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16 Plus', 'iPhone 16', 'iPhone 16e',
  'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15 Plus', 'iPhone 15', 'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14 Plus', 'iPhone 14',
  'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13', 'iPhone 13 mini', 'iPhone 12 Pro Max', 'iPhone 12 Pro', 'iPhone 12', 'iPhone 12 mini',
  'iPhone SE (2022)', 'iPhone SE (2020)', 'iPhone 11 Pro Max', 'iPhone 11 Pro', 'iPhone 11', 'iPhone XS Max', 'iPhone XS', 'iPhone XR', 'iPhone X', 'iPhone 8 Plus', 'iPhone 8']
const SAMSUNG = ['Galaxy S25 Ultra', 'Galaxy S25+', 'Galaxy S25', 'Galaxy S24 Ultra', 'Galaxy S24+', 'Galaxy S24', 'Galaxy S24 FE', 'Galaxy S23 Ultra', 'Galaxy S23', 'Galaxy S23 FE', 'Galaxy S22', 'Galaxy Z Fold', 'Galaxy Z Flip', 'Galaxy A56', 'Galaxy A55', 'Galaxy A36', 'Galaxy A35', 'Galaxy A26', 'Galaxy A25', 'Galaxy A16', 'Galaxy A15']
const PIXEL = ['Pixel 10 Pro', 'Pixel 10', 'Pixel 9 Pro', 'Pixel 9', 'Pixel 9a', 'Pixel 8 Pro', 'Pixel 8', 'Pixel 8a', 'Pixel 7']
const BRANDS = [['apple', 'Apple', IPHONES], ['samsung', 'Samsung', SAMSUNG], ['google', 'Google', PIXEL], ['xiaomi', 'Xiaomi / Redmi / POCO', []], ['oneplus', 'OnePlus', []], ['motorola', 'Motorola', []], ['nothing', 'Nothing', []], ['honor', 'Honor / Huawei', []], ['other', 'Muu', []]]
const damage = [opt('none', 'Terve', 'Целый', 'Intact'), opt('scratches', 'Kriimud', 'Царапины', 'Scratches'), opt('cracked', 'Katki', 'Разбит', 'Cracked')]
const SELLABLE = { key: 'phone_condition', in: ['new', 'like_new', 'good', 'fair'] }

export const phoneCategory = {
  fields: [
    { key: 'phone_brand', type: 'select', required: true, label: L('Tootja', 'Производитель', 'Brand'), options: BRANDS.map(([v, n]) => opt(v, n, v === 'other' ? 'Другой' : n, v === 'other' ? 'Other' : n)) },
    { key: 'phone_model', type: 'select', optionsBy: 'phone_brand', showIf: { key: 'phone_brand', in: ['apple', 'samsung', 'google'] }, required: true,
      label: L('Mudel', 'Модель', 'Model'), options: BRANDS.flatMap(([b, , models]) => models.map(m => ({ ...opt(m, m), for: b }))) },
    { key: 'storage_gb', type: 'select', required: true, label: L('Mälu', 'Память', 'Storage'), options: [32, 64, 128, 256, 512].map(n => opt(String(n), `${n} GB`)).concat(opt('1024', '1 TB'), opt('2048', '2 TB')) },
    { key: 'phone_condition', type: 'select', required: true, label: L('Seisukord', 'Состояние', 'Condition'),
      options: [opt('new', 'Uus (avamata)', 'Новый (не вскрыт)', 'New (sealed)'), opt('like_new', 'Nagu uus', 'Как новый', 'Like new'), opt('good', 'Hea (väikesed kriimud)', 'Хорошее (мелкие царапины)', 'Good (light wear)'), opt('fair', 'Rahuldav (selged kasutusjäljed)', 'Удовлетворительное', 'Fair (visible wear)'), opt('damaged', 'Vigane / osadeks', 'Неисправен / на запчасти', 'Faulty / for parts')] },
    { key: 'battery', type: 'number', min: 40, max: 100, unit: '%', filter: 'range', label: L('Aku seisukord', 'Состояние батареи', 'Battery health'),
      hint: L('iPhone: Seaded → Aku → Aku seisukord.', 'iPhone: Настройки → Аккумулятор → Состояние.', 'iPhone: Settings → Battery → Battery Health.') },
    { key: 'colour', type: 'text', label: L('Värv', 'Цвет', 'Colour'), filter: false },
    { key: 'screen', type: 'select', required: true, label: L('Ekraan', 'Экран', 'Screen'), options: damage },
    { key: 'back', type: 'select', filter: false, label: L('Tagakaas / raam', 'Задняя крышка / рамка', 'Back / frame'), options: damage },
    { key: 'repaired', type: 'select', required: true, label: L('Parandatud', 'Ремонтировался', 'Repaired'), options: yesNo,
      hint: L('iPhone: Seaded → Üldine → Teave → Osade ja hoolduse ajalugu.', 'iPhone: Настройки → Основные → Об этом устройстве → История деталей.', 'iPhone: Settings → General → About → Parts and Service History.') },
    { key: 'face_id', type: 'select', filter: false, label: L('Face ID / Touch ID töötab', 'Face ID / Touch ID работает', 'Face ID / Touch ID works'), options: yesNo },
    { key: 'find_my_off', type: 'select', required: true, showIf: SELLABLE, filter: false,
      label: L('Find My / iCloud lukk eemaldatud', 'Find My / iCloud отвязан', 'Find My / iCloud lock removed'),
      options: [opt('yes', 'Jah, eemaldan enne üleandmist', 'Да, отвяжу до передачи', 'Yes, removed before handover')],
      hint: L('Ostja peab nägema, et telefon on lähtestatud ja sinu kontost lahti seotud.', 'Покупатель должен видеть, что телефон сброшен и отвязан.', 'The buyer must see the phone reset and signed out of your account.') },
    { key: 'receipt', type: 'select', label: L('Ostutšekk olemas', 'Есть чек', 'Receipt'), options: yesNo },
    { key: 'box', type: 'select', filter: false, label: L('Originaalkarp', 'Оригинальная коробка', 'Original box'), options: yesNo },
    { key: 'imei', type: 'text', private: true, check: 'imei', showIf: SELLABLE, required: true,
      label: L('IMEI (ei avaldata)', 'IMEI (не публикуется)', 'IMEI (not shown)'),
      hint: L('Vali *#06#. IMEI-d ei näidata kellelegi; me kontrollime, et sama telefon pole juba müügis.', 'Наберите *#06#. IMEI никому не показывается; проверяем, что телефон не продаётся дважды.', 'Dial *#06#. Nobody sees it; we check the same phone is not listed twice.') },
  ],
  card: '{phone_model} · {storage_gb} · aku {battery}% · {phone_condition}',
}
