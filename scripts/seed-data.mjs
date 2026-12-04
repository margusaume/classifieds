// Seed data: sites, the EE category tree and DEMO listings (clearly marked as test data on the site).
import { phoneCategory, rimCategory, tyreCategory } from './seed-fields.mjs'

export const sites = [
  { id: 'kuuluta-ee', name: 'kuuluta', domains: ['kuuluta.ee', 'www.kuuluta.ee'], country: 'EE', default_lang: 'et', category_paths: [], skin: 'default' },
  // Demo of the add-on: the TV guide's marketplace shows only electronics + tickets, in its own skin.
  { id: 'kava-ee', name: 'kava turg', domains: ['turg.kava.ee'], country: 'EE', default_lang: 'et', category_paths: ['elektroonika', 'hobi/piletid'], skin: 'kava' },
]

const L = (et, ru, en) => ({ et, ru, en })
const opt = (v, et, ru, en) => ({ v, et, ru, en })

const carFields = [
  { key: 'make', type: 'select', label: L('Mark', 'Марка', 'Make'), options: ['Audi', 'BMW', 'Ford', 'Honda', 'Mazda', 'Mercedes-Benz', 'Nissan', 'Opel', 'Peugeot', 'Renault', 'Skoda', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo'].map(m => opt(m, m, m, m)) },
  { key: 'year', type: 'number', label: L('Aasta', 'Год', 'Year') },
  { key: 'mileage_km', type: 'number', unit: 'km', label: L('Läbisõit', 'Пробег', 'Mileage') },
  { key: 'fuel', type: 'select', label: L('Kütus', 'Топливо', 'Fuel'), options: [opt('petrol', 'Bensiin', 'Бензин', 'Petrol'), opt('diesel', 'Diisel', 'Дизель', 'Diesel'), opt('hybrid', 'Hübriid', 'Гибрид', 'Hybrid'), opt('electric', 'Elekter', 'Электро', 'Electric')] },
  { key: 'gearbox', type: 'select', label: L('Käigukast', 'Коробка передач', 'Gearbox'), options: [opt('manual', 'Manuaal', 'Механика', 'Manual'), opt('auto', 'Automaat', 'Автомат', 'Automatic')] },
]
const flatFields = [
  { key: 'rooms', type: 'number', label: L('Tube', 'Комнат', 'Rooms') },
  { key: 'area_m2', type: 'number', unit: 'm²', label: L('Üldpind', 'Площадь', 'Area') },
  { key: 'floor', type: 'text', label: L('Korrus', 'Этаж', 'Floor') },
]

// [slug, names, icon, tint, fields, children[]]
export const categories = [
  ['soidukid', L('Sõidukid', 'Транспорт', 'Vehicles'), 'car', 'vehicles', [], [
    ['autod', L('Sõiduautod', 'Легковые авто', 'Cars'), carFields],
    ['mootorrattad', L('Mootorrattad', 'Мотоциклы', 'Motorcycles')],
    ['rehvid', L('Rehvid', 'Шины', 'Tyres'), tyreCategory.fields, tyreCategory.card],
    ['veljed', L('Veljed ja komplektid', 'Диски и комплекты', 'Rims & wheel sets'), rimCategory.fields, rimCategory.card],
    ['varuosad', L('Varuosad', 'Запчасти', 'Spare parts')],
  ]],
  ['kinnisvara', L('Kinnisvara', 'Недвижимость', 'Real estate'), 'home', 'property', [], [
    ['korterid-myyk', L('Korterid (müük)', 'Квартиры (продажа)', 'Flats for sale'), flatFields],
    ['korterid-yyr', L('Korterid (üür)', 'Квартиры (аренда)', 'Flats for rent'), flatFields],
    ['majad', L('Majad', 'Дома', 'Houses')],
    ['maa', L('Maatükid', 'Земля', 'Land')],
  ]],
  ['elektroonika', L('Elektroonika', 'Электроника', 'Electronics'), 'smartphone', 'electronics', [], [
    ['telefonid', L('Telefonid', 'Телефоны', 'Phones'), phoneCategory.fields, phoneCategory.card],
    ['arvutid', L('Arvutid', 'Компьютеры', 'Computers')],
    ['telerid', L('Telerid', 'Телевизоры', 'TVs')],
    ['audio', L('Audio', 'Аудио', 'Audio')],
    ['mangukonsoolid', L('Mängukonsoolid', 'Игровые приставки', 'Game consoles')],
    ['foto', L('Foto ja video', 'Фото и видео', 'Photo & video')],
  ]],
  ['kodu-aed', L('Kodu ja aed', 'Дом и сад', 'Home & garden'), 'sofa', 'home', [], [
    ['moobel', L('Mööbel', 'Мебель', 'Furniture')],
    ['kodumasinad', L('Kodumasinad', 'Бытовая техника', 'Appliances')],
    ['aed', L('Aed', 'Сад', 'Garden')],
    ['tooriistad', L('Tööriistad', 'Инструменты', 'Tools')],
  ]],
  ['riided', L('Riided ja jalanõud', 'Одежда и обувь', 'Clothing & shoes'), 'shirt', 'fashion', [], [
    ['naiste', L('Naistele', 'Для женщин', 'Women')],
    ['meeste', L('Meestele', 'Для мужчин', 'Men')],
    ['jalanoud', L('Jalanõud', 'Обувь', 'Shoes')],
  ]],
  ['lapsed', L('Lastele', 'Детям', 'Kids'), 'baby', 'kids', [], [
    ['vankrid', L('Lapsevankrid', 'Коляски', 'Prams')],
    ['manguasjad', L('Mänguasjad', 'Игрушки', 'Toys')],
    ['lasteriided', L('Lasteriided', 'Детская одежда', 'Kids clothing')],
  ]],
  ['hobi', L('Hobi ja vaba aeg', 'Хобби и отдых', 'Hobby & leisure'), 'bike', 'hobby', [], [
    ['sport', L('Sport', 'Спорт', 'Sport')],
    ['jalgrattad', L('Jalgrattad', 'Велосипеды', 'Bicycles')],
    ['muusikariistad', L('Muusikariistad', 'Музыкальные инструменты', 'Instruments')],
    ['raamatud', L('Raamatud', 'Книги', 'Books')],
    ['piletid', L('Piletid', 'Билеты', 'Tickets')],
  ]],
  ['loomad', L('Loomad', 'Животные', 'Animals'), 'paw-print', 'animals', [], [
    ['koerad', L('Koerad', 'Собаки', 'Dogs')],
    ['kassid', L('Kassid', 'Кошки', 'Cats')],
    ['tarvikud', L('Lemmikloomatarbed', 'Зоотовары', 'Pet supplies')],
  ]],
  ['too', L('Töö', 'Работа', 'Jobs'), 'briefcase', 'jobs', [], [
    ['pakun', L('Pakun tööd', 'Предлагаю работу', 'Job offers')],
    ['otsin', L('Otsin tööd', 'Ищу работу', 'Looking for work')],
  ]],
  ['teenused', L('Teenused', 'Услуги', 'Services'), 'wrench', 'services', [], [
    ['ehitus', L('Ehitus ja remont', 'Строительство и ремонт', 'Construction')],
    ['transport', L('Transport ja kolimine', 'Транспорт и переезд', 'Moving & transport')],
    ['ilu', L('Ilu ja tervis', 'Красота и здоровье', 'Beauty & health')],
    ['koolitus', L('Koolitus', 'Обучение', 'Tutoring')],
  ]],
]

export const users = [
  ['Mart K.', '+372 5000 0101'], ['Liis T.', '+372 5000 0102'], ['Andres P.', '+372 5000 0103'],
  ['Kadri M.', '+372 5000 0104'], ['Sergei V.', '+372 5000 0105'], ['Triin L.', '+372 5000 0106'],
  ['Peeter S.', '+372 5000 0107'], ['Jaanus R.', '+372 5000 0108'],
]

/** Field values for the demo listings in the focus categories (also back-filled into an existing DB). */
export const DEMO_ATTRS = {
  'Nokian Hakkapeliitta 10 205/55 R16, 4 tk': { condition_tr: 'used', quantity: '4', season: 'winter_studded', width_mm: '205', profile: '55', rim_in: '16', tread_mm: 9, dot_year: '2023', brand: 'Nokian', tyre_model: 'Hakkapeliitta 10', studs: 'all', vehicle: 'car' },
  'Valuveljed 5x112 R17 VW/Audi/Skoda': { condition_tr: 'used', quantity: '4', with_tyres: 'no', diameter_in: '17', pcd: '5x112', width_j: '7', offset_et: 49, center_bore: 57.1, material: 'alloy', origin: 'oem', fits_make: 'Volkswagen', colour: 'silver', curb_rash: 'light', bent: 'no', cracked: 'no' },
  'iPhone 14 128GB, must, aku 89%': { phone_brand: 'apple', phone_model: 'iPhone 14', storage_gb: '128', phone_condition: 'good', battery: 89, colour: 'Must', screen: 'none', back: 'none', repaired: 'no', face_id: 'yes', find_my_off: 'yes', box: 'yes' },
  'Samsung Galaxy S23 256GB': { phone_brand: 'samsung', phone_model: 'Galaxy S23', storage_gb: '256', phone_condition: 'like_new', screen: 'none', repaired: 'no', find_my_off: 'yes', receipt: 'yes' },
  'Google Pixel 8 Pro': { phone_brand: 'google', phone_model: 'Pixel 8 Pro', storage_gb: '128', phone_condition: 'good', screen: 'scratches', repaired: 'no', find_my_off: 'yes' },
}

// [category path, title, price € (null = no price), price_type, city, condition, attrs, description]
export const listings = [
  ['soidukid/autod', 'Toyota Corolla 1.8 Hybrid 2019, hooldusraamat', 15900, 'negotiable', 'Tallinn', 'used', { make: 'Toyota', year: 2019, mileage_km: 98000, fuel: 'hybrid', gearbox: 'auto' }, 'Esimesest omanikust, kogu hooldusajalugu esinduses. Talverehvid veljedel kaasa. Ülevaatus kehtib 2027 aprillini.'],
  ['soidukid/autod', 'Skoda Octavia Combi 2.0 TDI 2017', 11500, 'fixed', 'Tartu', 'used', { make: 'Skoda', year: 2017, mileage_km: 186000, fuel: 'diesel', gearbox: 'manual' }, 'Ökonoomne pereauto, kütusekulu 5,2 l. Uued piduriklotsid ja kettad. Proovisõit võimalik nädalavahetusel.'],
  ['soidukid/autod', 'Volkswagen Golf VII 1.4 TSI', 8900, 'negotiable', 'Pärnu', 'used', { make: 'Volkswagen', year: 2014, mileage_km: 154000, fuel: 'petrol', gearbox: 'auto' }, 'DSG kast vahetatud 2024. Kliimaseade, püsikiirusehoidja, parkimisandurid.'],
  ['soidukid/autod', 'Tesla Model 3 Long Range 2021', 27900, 'fixed', 'Tallinn', 'used', { make: 'Tesla', year: 2021, mileage_km: 72000, fuel: 'electric', gearbox: 'auto' }, 'Autopilot, valge sisu, talve- ja suverehvid. Aku tervis 93 %.'],
  ['soidukid/autod', 'Volvo V60 D4 Summum', 13400, 'negotiable', 'Viljandi', 'used', { make: 'Volvo', year: 2016, mileage_km: 210000, fuel: 'diesel', gearbox: 'auto' }, 'Nahksisu, istmesoojendused, haakekonks. Rooste puudub.'],
  ['soidukid/mootorrattad', 'Honda CB500F 2020, A2 kategooria', 5200, 'fixed', 'Tartu', 'like_new', {}, 'Ainult 8000 km, garaažis hoitud. Kaasa kiiver ja paagikott.'],
  ['soidukid/rehvid', 'Nokian Hakkapeliitta 10 205/55 R16, 4 tk', 260, 'fixed', 'Tallinn', 'used', DEMO_ATTRS['Nokian Hakkapeliitta 10 205/55 R16, 4 tk'], 'Naastrehvid ühe hooaja vanused, mustrisügavus 9 mm.'],
  ['soidukid/veljed', 'Valuveljed 5x112 R17 VW/Audi/Skoda', 320, 'negotiable', 'Rakvere', 'used', DEMO_ATTRS['Valuveljed 5x112 R17 VW/Audi/Skoda'], 'Originaalveljed, ilma kriimudeta. Sobivad Golf, Octavia, A3.'],
  ['soidukid/varuosad', 'BMW E90 esituled, komplekt', 140, 'fixed', 'Narva', 'used', {}, 'Xenon esituled, töökorras. Saadan pakiautomaati.'],

  ['kinnisvara/korterid-myyk', '2-toaline korter Kalamajas, rõduga', 189000, 'fixed', 'Tallinn', null, { rooms: 2, area_m2: 48, floor: '3/4' }, 'Renoveeritud puitmaja, kõrged laed, puupõrandad. Vaikne sisehoov, parkimine hoovis.'],
  ['kinnisvara/korterid-myyk', '3-toaline korter Annelinnas', 112000, 'negotiable', 'Tartu', null, { rooms: 3, area_m2: 64, floor: '5/9' }, 'Renoveeritud maja, uued aknad, klaasitud rõdu. Kool ja pood kõrval.'],
  ['kinnisvara/korterid-myyk', '1-toaline stuudio kesklinnas', 79000, 'fixed', 'Pärnu', null, { rooms: 1, area_m2: 29, floor: '2/5' }, 'Sobib investeeringuks, rannani 800 m. Möbleeritud.'],
  ['kinnisvara/korterid-yyr', 'Üürile 2-toaline korter Mustamäel', 650, 'fixed', 'Tallinn', null, { rooms: 2, area_m2: 51, floor: '4/9' }, 'Möbleeritud, nõudepesumasin, kiire internet. Kommunaalid talvel ~150 €.'],
  ['kinnisvara/korterid-yyr', 'Tuba üliõpilasele Supilinnas', 280, 'fixed', 'Tartu', null, { rooms: 1, area_m2: 14, floor: '1/2' }, 'Tuba jagatud korteris, ühine köök ja vannituba. Kommunaalid hinna sees.'],
  ['kinnisvara/majad', 'Eramu Viimsis, 5 tuba, saun', 465000, 'negotiable', 'Viimsi', null, {}, '2012. aasta maja, maasoojuspump, krunt 1200 m². Aed ja terrass.'],
  ['kinnisvara/maa', 'Elamumaa krunt Saue vallas, 2500 m²', 59000, 'fixed', 'Saue', null, {}, 'Detailplaneering olemas, elekter krundi piiril. Rahulik koht metsa ääres.'],

  ['elektroonika/telefonid', 'iPhone 14 128GB, must, aku 89%', 470, 'fixed', 'Tallinn', 'used', DEMO_ATTRS['iPhone 14 128GB, must, aku 89%'], 'Ekraanikaitse peal algusest, ümbris kaasas. Karp ja laadija juhe olemas.'],
  ['elektroonika/telefonid', 'Samsung Galaxy S23 256GB', 520, 'negotiable', 'Tartu', 'like_new', DEMO_ATTRS['Samsung Galaxy S23 256GB'], 'Ostetud 2024, garantii kehtib. Vahetus iPhone vastu võimalik.'],
  ['elektroonika/telefonid', 'Google Pixel 8 Pro', 560, 'fixed', 'Narva', 'used', DEMO_ATTRS['Google Pixel 8 Pro'], 'Väga hea seisukord, väike kriim tagaküljel.'],
  ['elektroonika/arvutid', 'MacBook Air M2 13" 16GB/512GB', 990, 'fixed', 'Tallinn', 'like_new', {}, 'Ostetud 2024, akutsükleid 74. Originaalkarp ja laadija.'],
  ['elektroonika/arvutid', 'Lenovo ThinkPad T14 Gen 2, i5, 16GB', 430, 'negotiable', 'Tartu', 'used', {}, 'Kontoriarvuti, eesti klaviatuur, Windows 11 Pro litsents.'],
  ['elektroonika/arvutid', 'Mänguriarvuti RTX 3070, Ryzen 7 5800X', 890, 'negotiable', 'Pärnu', 'used', {}, '32 GB RAM, 1 TB NVMe. Kõik osad töökorras, vaikne korpus.'],
  ['elektroonika/telerid', 'Samsung 55" QLED 4K Smart TV', 420, 'fixed', 'Tallinn', 'used', { }, 'Q70 seeria, 2022. Kaasas pult ja seinakinnitus. Pilt ideaalne.'],
  ['elektroonika/telerid', 'LG OLED 65" C2', 1050, 'negotiable', 'Tartu', 'like_new', {}, 'Ostetud 2023, garantii veel aasta. Ei mingeid põletusjälgi.'],
  ['elektroonika/telerid', 'Philips 43" Ambilight, ideaalne magamistuppa', 160, 'fixed', 'Haapsalu', 'used', {}, 'Android TV, Netflix ja Go3 rakendused töötavad.'],
  ['elektroonika/telerid', 'Sony Bravia 50" 4K', 300, 'swap', 'Jõhvi', 'used', {}, 'Vahetan väiksema teleri + juurdemakse vastu.'],
  ['elektroonika/audio', 'Sonos Beam Gen 2 heliriba', 330, 'fixed', 'Tallinn', 'like_new', {}, 'Dolby Atmos, HDMI eARC. Karp alles.'],
  ['elektroonika/audio', 'Sony WH-1000XM5 kõrvaklapid', 210, 'fixed', 'Tartu', 'used', {}, 'Mürasummutus töötab ideaalselt, kõrvapadjad uued.'],
  ['elektroonika/mangukonsoolid', 'PlayStation 5 + 2 puldi + 4 mängu', 390, 'negotiable', 'Tallinn', 'used', {}, 'Disc-versioon. Mängud: FC 25, Spider-Man 2, GT7, Hogwarts Legacy.'],
  ['elektroonika/mangukonsoolid', 'Nintendo Switch OLED', 230, 'fixed', 'Kuressaare', 'like_new', {}, 'Valge, vähe kasutatud. Kaasas Mario Kart 8.'],
  ['elektroonika/foto', 'Fujifilm X-T30 II + 18-55 objektiiv', 760, 'fixed', 'Tallinn', 'used', {}, 'Säriarv 6200, kaasas 2 akut ja kott.'],

  ['kodu-aed/moobel', 'Nurgadiivan, hall, avatav', 280, 'negotiable', 'Tallinn', 'used', {}, 'Laius 260 cm, voodikastiga. Peab ise ära viima, 3. korrus liftiga.'],
  ['kodu-aed/moobel', 'Tammepuidust söögilaud + 6 tooli', 450, 'fixed', 'Tartu', 'used', {}, 'Massiivne tamm, laud pikendatav 180→240 cm.'],
  ['kodu-aed/moobel', 'IKEA Malm kummut, valge', null, 'free', 'Tallinn', 'used', {}, 'Annan tasuta ära, järgi tulla Lasnamäelt sel nädalal.'],
  ['kodu-aed/kodumasinad', 'Bosch nõudepesumasin 60 cm, integreeritav', 190, 'fixed', 'Pärnu', 'used', {}, 'Vaikne (44 dB), töökorras. Vahetasin köögi.'],
  ['kodu-aed/kodumasinad', 'Robottolmuimeja Roborock S7', 220, 'fixed', 'Tallinn', 'used', {}, 'Moppimisega, uued harjad ja filter kaasas.'],
  ['kodu-aed/aed', 'Murutraktor Husqvarna TC 138', 1350, 'negotiable', 'Viljandi', 'used', {}, 'Kogumiskastiga, hooldatud igal kevadel. Mootortunde 210.'],
  ['kodu-aed/aed', 'Küttepuud, kask 40 cm, 3 rm', 195, 'fixed', 'Rapla', 'new', {}, 'Kuivad küttepuud, transport Rapla maakonnas hinna sees.'],
  ['kodu-aed/tooriistad', 'Makita akutrell + 2 akut', 120, 'fixed', 'Tartu', 'used', {}, '18 V, kohvris, laadija kaasas.'],

  ['riided/naiste', 'Talvejope Didriksons, suurus 38', 60, 'fixed', 'Tallinn', 'like_new', {}, 'Kantud üks talv, soe ja veekindel.'],
  ['riided/meeste', 'Ülikond Hugo Boss 50, tumesinine', 120, 'negotiable', 'Tartu', 'like_new', {}, 'Kantud kahel pulmal, keemiliselt puhastatud.'],
  ['riided/jalanoud', 'Nike Air Max 90, 43', 45, 'fixed', 'Narva', 'used', {}, 'Heas korras, puhastatud.'],

  ['lapsed/vankrid', 'Cybex Priam 2-in-1 vanker', 590, 'negotiable', 'Tallinn', 'used', {}, 'Korv ja jalutusosa, vihmakile ja jalakott.'],
  ['lapsed/manguasjad', 'LEGO Technic komplektid, 4 tk', 140, 'fixed', 'Tartu', 'used', {}, 'Kõik osad olemas, juhendid kaasas.'],
  ['lapsed/lasteriided', 'Lenne talvekombe 98 cm', 35, 'fixed', 'Pärnu', 'used', {}, 'Üks hooaeg kantud, vigastusteta.'],

  ['hobi/sport', 'Suusakomplekt Fischer klassika 197 cm', 110, 'fixed', 'Otepää', 'used', {}, 'Suusad, kepid ja saapad 42. Määritud.'],
  ['hobi/sport', 'Jõusaali hantlid 2x20 kg', 70, 'fixed', 'Tallinn', 'used', {}, 'Reguleeritavad, kettad ja lukud kaasas.'],
  ['hobi/jalgrattad', 'Maastikuratas Trek Marlin 7, L', 650, 'negotiable', 'Tartu', 'used', {}, '2022 mudel, hüdraulilised pidurid, hooldatud.'],
  ['hobi/jalgrattad', 'Elektriratas Cube Kathmandu Hybrid', 1900, 'fixed', 'Tallinn', 'used', {}, 'Bosch mootor, 625 Wh aku, läbisõit 3200 km.'],
  ['hobi/muusikariistad', 'Yamaha P-45 digiklaver', 280, 'fixed', 'Tartu', 'used', {}, 'Kaasas pedaal ja alus. Ideaalne algajale.'],
  ['hobi/raamatud', 'Eesti klassika, 30 raamatut', 40, 'fixed', 'Viljandi', 'used', {}, 'Tammsaare, Kross, Luts jt. Müün korraga.'],
  ['hobi/piletid', '2 piletit: Eesti – Soome jalgpall, A.Le Coq Arena', 60, 'fixed', 'Tallinn', 'new', {}, 'Kõrvuti kohad, sektor B. Müün nominaalhinnaga.'],
  ['hobi/piletid', 'Kontserdipilet Saku Suurhall, laupäev', 55, 'fixed', 'Tallinn', 'new', {}, 'Seisukoht. Ei saa ise minna, saadan e-piletina.'],
  ['hobi/piletid', 'Teatripiletid "Vanemuine", 2 tk', 38, 'negotiable', 'Tartu', 'new', {}, 'Rõdu, 1. rida. Etendus järgmisel reedel.'],

  ['loomad/koerad', 'Labradori kutsikad, EKL dokumentidega', 900, 'fixed', 'Paide', null, {}, 'Kiibistatud ja vaktsineeritud. Kodusesse kasvatusse.'],
  ['loomad/kassid', 'Kassipojad otsivad kodu', null, 'free', 'Võru', null, {}, '3 kassipoega, 10 nädalat vanad, liivakastiga harjunud.'],
  ['loomad/tarvikud', 'Koera transpordipuur, suur', 50, 'fixed', 'Tallinn', 'used', {}, 'Sobib kuni 35 kg koerale, autosse ja lennukisse.'],

  ['too/pakun', 'Otsime laotöötajat, täistööaeg', null, 'negotiable', 'Tallinn', null, {}, 'Töö Ülemistes, graafik 5/2. Palk 1400–1700 € bruto. Kandideeri sõnumiga.'],
  ['too/pakun', 'Kokk restorani Tartu kesklinnas', null, 'negotiable', 'Tartu', null, {}, 'Kogemus vähemalt 2 aastat. Paindlik graafik, toitlustus.'],
  ['too/otsin', 'Otsin tööd autojuhina (B, C)', null, 'negotiable', 'Narva', null, {}, '10 aastat kogemust, puhas juhtimisõiguse ajalugu.'],

  ['teenused/ehitus', 'Plaatimine ja vannitubade remont', null, 'negotiable', 'Tallinn', null, {}, 'Pikaajaline kogemus, garantii tööle. Tasuta hinnapakkumine.'],
  ['teenused/ehitus', 'Katuste pesu ja värvimine', null, 'negotiable', 'Pärnu', null, {}, 'Plekk- ja eterniitkatused. Kõrgtööd tõstukiga.'],
  ['teenused/transport', 'Kolimisteenus, kaubik + 2 meest', 45, 'fixed', 'Tallinn', null, {}, 'Hind tunnis. Ka nädalavahetusel ja üle Eesti.'],
  ['teenused/ilu', 'Maniküür ja geelküüned Kesklinnas', 30, 'fixed', 'Tallinn', null, {}, 'Uued kliendid -20%. Broneeri sõnumiga.'],
  ['teenused/koolitus', 'Matemaatika eratunnid põhikoolile', 20, 'fixed', 'Tartu', null, {}, 'Tund 45 min, kohapeal või Zoomis. Ettevalmistus eksamiks.'],
]
