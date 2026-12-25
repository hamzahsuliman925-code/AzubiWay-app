export interface FederalState {
  code: string;
  nameDe: string;
  nameAr: string;
  capital: string;
}

export const GERMAN_STATES: FederalState[] = [
  { code: 'BW', nameDe: 'Baden-Württemberg', nameAr: 'بادن-فورتمبيرغ', capital: 'Stuttgart' },
  { code: 'BY', nameDe: 'Bayern', nameAr: 'بافاريا', capital: 'München' },
  { code: 'BE', nameDe: 'Berlin', nameAr: 'برلين', capital: 'Berlin' },
  { code: 'BB', nameDe: 'Brandenburg', nameAr: 'براندنبورغ', capital: 'Potsdam' },
  { code: 'HB', nameDe: 'Bremen', nameAr: 'بريمن', capital: 'Bremen' },
  { code: 'HH', nameDe: 'Hamburg', nameAr: 'هامبورغ', capital: 'Hamburg' },
  { code: 'HE', nameDe: 'Hessen', nameAr: 'هيسن', capital: 'Wiesbaden' },
  { code: 'MV', nameDe: 'Mecklenburg-Vorpommern', nameAr: 'مكلنبورغ-فوربومرن', capital: 'Schwerin' },
  { code: 'NI', nameDe: 'Niedersachsen', nameAr: 'سكسونيا السفلى', capital: 'Hannover' },
  { code: 'NW', nameDe: 'Nordrhein-Westfalen', nameAr: 'شمال الراين-وستفاليا', capital: 'Düsseldorf' },
  { code: 'RP', nameDe: 'Rheinland-Pfalz', nameAr: 'راينلاند-بالاتينات', capital: 'Mainz' },
  { code: 'SL', nameDe: 'Saarland', nameAr: 'سارلاند', capital: 'Saarbrücken' },
  { code: 'SN', nameDe: 'Sachsen', nameAr: 'سكسونيا', capital: 'Dresden' },
  { code: 'ST', nameDe: 'Sachsen-Anhalt', nameAr: 'سكسونيا-أنهالت', capital: 'Magdeburg' },
  { code: 'SH', nameDe: 'Schleswig-Holstein', nameAr: 'شليسفيغ-هولشتاين', capital: 'Kiel' },
  { code: 'TH', nameDe: 'Thüringen', nameAr: 'تورينغن', capital: 'Erfurt' },
];

export const GERMAN_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'native'] as const;

export const APPLICATION_STATUS_LIST = [
  'saved',
  'preparing',
  'applied',
  'interview',
  'offer',
  'rejected',
] as const;

export const SECTORS = [
  { id: 'it', de: 'IT & Digitalisierung', ar: 'تقنية المعلومات والرقمنة' },
  { id: 'health', de: 'Gesundheit & Pflege', ar: 'الصحة والتمريض' },
  { id: 'engineering', de: 'Technik & Industrie', ar: 'الهندسة والصناعة' },
  { id: 'trades', de: 'Handwerk & Energie', ar: 'الحرف والطاقة' },
  { id: 'business', de: 'Kaufmännisch & Verwaltung', ar: 'الأعمال والإدارة' },
  { id: 'hospitality', de: 'Gastronomie & Hotel', ar: 'الضيافة والفندقة' },
  { id: 'social', de: 'Soziales & Bildung', ar: 'العمل الاجتماعي والتعليم' },
];

export const HERO_IMAGE = '/src/assets/images/hero_azubiway_campus_1798197251786.jpg';
export const SECTOR_IMAGES = {
  it: '/src/assets/images/sector_it_tech_1798197253036.jpg',
  health: '/src/assets/images/sector_healthcare_1798197252285.jpg',
  trades: '/src/assets/images/sector_trades_engineering_1798197253857.jpg',
};
