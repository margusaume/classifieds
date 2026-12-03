export const LANGS = ['et', 'ru', 'en'] as const
export type Lang = (typeof LANGS)[number]
export type Names = Partial<Record<Lang | 'lv' | 'lt', string>>

export const pick = (names: Names | null | undefined, lang: Lang) => names?.[lang] ?? names?.et ?? ''
export const isLang = (v: unknown): v is Lang => typeof v === 'string' && (LANGS as readonly string[]).includes(v)

const dict = {
  search_placeholder: { et: 'Mida otsid?', ru: 'Что вы ищете?', en: 'What are you looking for?' },
  search: { et: 'Otsi', ru: 'Найти', en: 'Search' },
  post: { et: 'Lisa kuulutus', ru: 'Подать объявление', en: 'Post an ad' },
  post_short: { et: 'Lisa', ru: 'Подать', en: 'Post' },
  home: { et: 'Avaleht', ru: 'Главная', en: 'Home' },
  categories: { et: 'Kategooriad', ru: 'Категории', en: 'Categories' },
  all_categories: { et: 'Kõik kategooriad', ru: 'Все категории', en: 'All categories' },
  newest: { et: 'Uued kuulutused', ru: 'Новые объявления', en: 'New listings' },
  hero_title: { et: 'Osta ja müü lihtsalt.', ru: 'Покупайте и продавайте просто.', en: 'Buy and sell, simply.' },
  hero_sub: { et: '{n} kuulutust üle Eesti. Kuulutuse lisamine on tasuta.', ru: '{n} объявлений по всей Эстонии. Подача бесплатна.', en: '{n} listings across Estonia. Posting is free.' },
  listings_n: { et: '{n} kuulutust', ru: '{n} объявл.', en: '{n} listings' },
  free: { et: 'Tasuta', ru: 'Бесплатно', en: 'Free' },
  swap: { et: 'Vahetus', ru: 'Обмен', en: 'Swap' },
  by_agreement: { et: 'Kokkuleppel', ru: 'Договорная', en: 'By agreement' },
  negotiable: { et: 'tingitav', ru: 'торг', en: 'negotiable' },
  today: { et: 'täna', ru: 'сегодня', en: 'today' },
  yesterday: { et: 'eile', ru: 'вчера', en: 'yesterday' },
  sort: { et: 'Järjesta', ru: 'Сортировка', en: 'Sort' },
  sort_new: { et: 'Uuemad enne', ru: 'Сначала новые', en: 'Newest' },
  sort_cheap: { et: 'Odavamad enne', ru: 'Сначала дешевле', en: 'Cheapest' },
  sort_dear: { et: 'Kallimad enne', ru: 'Сначала дороже', en: 'Most expensive' },
  price: { et: 'Hind', ru: 'Цена', en: 'Price' },
  price_from: { et: 'alates €', ru: 'от €', en: 'from €' },
  price_to: { et: 'kuni €', ru: 'до €', en: 'to €' },
  city: { et: 'Asukoht', ru: 'Город', en: 'Location' },
  all_cities: { et: 'Kogu Eesti', ru: 'Вся Эстония', en: 'All of Estonia' },
  filter: { et: 'Näita', ru: 'Показать', en: 'Apply' },
  clear: { et: 'Tühjenda', ru: 'Сбросить', en: 'Clear' },
  condition: { et: 'Seisukord', ru: 'Состояние', en: 'Condition' },
  cond_new: { et: 'Uus', ru: 'Новое', en: 'New' },
  cond_like_new: { et: 'Nagu uus', ru: 'Как новое', en: 'Like new' },
  cond_used: { et: 'Kasutatud', ru: 'Б/у', en: 'Used' },
  cond_for_parts: { et: 'Varuosadeks', ru: 'На запчасти', en: 'For parts' },
  details: { et: 'Andmed', ru: 'Данные', en: 'Details' },
  description: { et: 'Kirjeldus', ru: 'Описание', en: 'Description' },
  seller: { et: 'Müüja', ru: 'Продавец', en: 'Seller' },
  member_since: { et: 'Kasutaja alates {d}', ru: 'На сайте с {d}', en: 'Member since {d}' },
  show_phone: { et: 'Näita numbrit', ru: 'Показать номер', en: 'Show number' },
  send_message: { et: 'Saada sõnum', ru: 'Написать', en: 'Send message' },
  coming_soon: { et: 'tulekul', ru: 'скоро', en: 'coming soon' },
  report: { et: 'Teata rikkumisest', ru: 'Пожаловаться', en: 'Report' },
  views: { et: '{n} vaatamist', ru: '{n} просмотров', en: '{n} views' },
  posted: { et: 'Lisatud', ru: 'Добавлено', en: 'Posted' },
  expires: { et: 'Aegub', ru: 'Истекает', en: 'Expires' },
  similar: { et: 'Sarnased kuulutused', ru: 'Похожие объявления', en: 'Similar listings' },
  no_results: { et: 'Kuulutusi ei leitud.', ru: 'Объявления не найдены.', en: 'No listings found.' },
  results_for: { et: 'Otsing: „{q}“', ru: 'Поиск: «{q}»', en: 'Search: “{q}”' },
  found_n: { et: 'Leitud {n} kuulutust', ru: 'Найдено объявлений: {n}', en: '{n} listings found' },
  in_categories: { et: 'Kategooriates', ru: 'В категориях', en: 'In categories' },
  demo_banner: { et: 'Testversioon — kõik kuulutused on näidisandmed.', ru: 'Тестовая версия — все объявления условные.', en: 'Test version — all listings are sample data.' },
  site_switch: { et: 'Vaade', ru: 'Вид', en: 'View' },
  addon_demo: { et: 'Lisamooduli demo', ru: 'Демо модуля', en: 'Add-on demo' },
  post_soon: {
    et: 'Kuulutuse lisamine tuleb järgmises etapis: sisselogimine (e-post või Google), telefoni kinnitus ja fotode üleslaadimine.',
    ru: 'Подача объявлений появится на следующем этапе: вход (e-mail или Google), подтверждение телефона и загрузка фото.',
    en: 'Posting comes in the next step: login (e-mail or Google), phone verification and photo upload.',
  },
  steps: { et: 'Nii see töötab', ru: 'Как это работает', en: 'How it works' },
  step1: { et: 'Vali kategooria', ru: 'Выберите категорию', en: 'Pick a category' },
  step2: { et: 'Lisa fotod ja kirjeldus', ru: 'Добавьте фото и описание', en: 'Add photos and a description' },
  step3: { et: 'Kinnita telefon ja avalda', ru: 'Подтвердите телефон и опубликуйте', en: 'Verify your phone and publish' },
  back_home: { et: 'Tagasi avalehele', ru: 'На главную', en: 'Back to home' },
  not_found: { et: 'Lehte ei leitud', ru: 'Страница не найдена', en: 'Page not found' },
  see_all: { et: 'Vaata kõiki', ru: 'Смотреть все', en: 'See all' },
  more_on: { et: 'Rohkem kuulutusi', ru: 'Больше объявлений', en: 'More listings' },
  filters: { et: 'Filtrid', ru: 'Фильтры', en: 'Filters' },
} satisfies Record<string, Record<Lang, string>>

export type Key = keyof typeof dict
export function t(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  let s: string = dict[key][lang] ?? dict[key].et
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v))
  return s
}
