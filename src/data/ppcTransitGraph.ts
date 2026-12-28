export interface Landmark {
  id: string;
  name: string;
  aliases: string[];
  barangay: string;
  lat: number;
  lng: number;
  type: 'hub' | 'landmark' | 'toda_terminal' | 'mall' | 'school' | 'hospital' | 'transport';
  servedByCorridors: string[];
  servedByTodas: string[];
}

export interface TransitCorridor {
  id: string;
  mode: 'multicab' | 'jeepney';
  name: string;
  signboard: string;
  streets: string[];
  baseFarePhp: number;
  stops: string[];
}

export interface TodaZone {
  id: string;
  name: string;
  terminalLandmarkId: string;
  servesLandmarkIds: string[];
  notes: string;
}

export const PPC_LANDMARKS: readonly Landmark[] = [
  {
    id: 'rizal-ave-mendoza',
    name: 'Mendoza Park / Rizal Avenue',
    aliases: ['rizal', 'rizal ave', 'mendoza park', 'plaza', 'downtown', 'city proper'],
    barangay: 'Poblacion',
    lat: 9.7399,
    lng: 118.7359,
    type: 'hub',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'malvar-sm',
    name: 'SM City Puerto Princesa (Malvar St)',
    aliases: ['sm', 'sm ppc', 'malvar', 'malvar street', 'sm puerto princesa'],
    barangay: 'San Miguel',
    lat: 9.7405,
    lng: 118.7423,
    type: 'mall',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'nccc-mall',
    name: 'NCCC Mall Palawan',
    aliases: ['nccc', 'lacao', 'nccc palawan'],
    barangay: 'Poblacion',
    lat: 9.7393,
    lng: 118.7347,
    type: 'mall',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'old-market',
    name: 'Old Public Market (Malvar)',
    aliases: ['old market', 'lumang palengke', 'malvar market'],
    barangay: 'Poblacion',
    lat: 9.7396,
    lng: 118.7318,
    type: 'hub',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'baywalk',
    name: 'Puerto Princesa City Baywalk',
    aliases: ['baywalk', 'port', 'pier'],
    barangay: 'Liwanag',
    lat: 9.7366,
    lng: 118.7277,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'onp-hospital',
    name: 'Ospital ng Palawan (ONP)',
    aliases: ['onp', 'ospital ng palawan', 'hospital', 'malvar hospital'],
    barangay: 'San Miguel',
    lat: 9.7429,
    lng: 118.7343,
    type: 'hospital',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'pps-airport',
    name: 'Puerto Princesa International Airport',
    aliases: ['airport', 'pps', 'paliparan'],
    barangay: 'San Miguel',
    lat: 9.7421,
    lng: 118.7588,
    type: 'transport',
    servedByCorridors: ['multicab-rizal-san-pedro'],
    servedByTodas: ['airport-toda', 'city-proper-toda'],
  },
  {
    id: 'junction-1',
    name: 'Junction 1 (National Hwy)',
    aliases: ['junction 1', 'j1', 'san miguel junction'],
    barangay: 'San Miguel',
    lat: 9.747,
    lng: 118.7538,
    type: 'hub',
    servedByCorridors: [
      'multicab-rizal-san-pedro',
      'multicab-malvar-san-pedro',
      'multicab-rizal-san-jose',
      'multicab-bancao-bancao',
    ],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'kanto-libis',
    name: 'Libis Gas Station ("Kanto ng Libis")',
    aliases: ['kanto ng libis', 'libis gas station', 'libis kanto', 'kanto libis', 'san pedro gas station'],
    barangay: 'San Pedro',
    lat: 9.7547,
    lng: 118.7583,
    type: 'toda_terminal',
    servedByCorridors: [
      'multicab-rizal-san-pedro',
      'multicab-malvar-san-pedro',
      'multicab-rizal-san-jose',
    ],
    servedByTodas: ['libis-toda'],
  },
  {
    id: 'libis-interior',
    name: 'Libis Road / Interior Libis',
    aliases: ['libis', 'loob ng libis', 'libis road', 'libis san pedro'],
    barangay: 'San Pedro',
    lat: 9.7615,
    lng: 118.771,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['libis-toda'],
  },
  {
    id: 'robinsons-palawan',
    name: 'Robinsons Place Palawan',
    aliases: ['robinsons', 'rob', 'san manuel mall'],
    barangay: 'San Manuel',
    lat: 9.7717,
    lng: 118.7586,
    type: 'mall',
    servedByCorridors: ['multicab-rizal-san-jose', 'multicab-rizal-san-pedro', 'multicab-malvar-san-pedro'],
    servedByTodas: ['san-manuel-toda'],
  },
  {
    id: 'hartman-san-manuel',
    name: 'Hartman Beach / San Manuel Interior',
    aliases: ['hartman', 'hartman beach', 'san manuel beach'],
    barangay: 'San Manuel',
    lat: 9.755,
    lng: 118.7765,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['san-manuel-toda', 'libis-toda'],
  },
  {
    id: 'san-jose-new-market',
    name: 'San Jose New Public Market & Terminal',
    aliases: ['new market', 'san jose', 'bus terminal', 'van terminal', 'bagong palengke'],
    barangay: 'San Jose',
    lat: 9.7848,
    lng: 118.7556,
    type: 'transport',
    servedByCorridors: ['multicab-rizal-san-jose', 'multicab-sta-monica'],
    servedByTodas: ['san-jose-toda'],
  },
  {
    id: 'tiniguiban-proper',
    name: 'Tiniguiban Junction',
    aliases: ['tiniguiban', 'kanto ng tiniguiban'],
    barangay: 'Tiniguiban',
    lat: 9.7652,
    lng: 118.7409,
    type: 'hub',
    servedByCorridors: ['multicab-rizal-tiniguiban', 'multicab-sta-monica'],
    servedByTodas: ['tiniguiban-toda'],
  },
  {
    id: 'psu-main',
    name: 'Palawan State University (PSU Main)',
    aliases: ['psu', 'palawan state university', 'psu tiniguiban'],
    barangay: 'Tiniguiban',
    lat: 9.7764,
    lng: 118.7344,
    type: 'school',
    servedByCorridors: ['multicab-rizal-tiniguiban'],
    servedByTodas: ['tiniguiban-toda'],
  },
  {
    id: 'city-hall',
    name: 'Puerto Princesa New Green City Hall',
    aliases: ['city hall', 'new city hall', 'ctfrb', 'santa monica city hall'],
    barangay: 'Santa Monica',
    lat: 9.7858,
    lng: 118.7363,
    type: 'hub',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'bakers-hill',
    name: "Baker's Hill / Mitra's Ranch",
    aliases: ['bakers hill', "baker's hill", 'mitra', 'mitras ranch'],
    barangay: 'Santa Monica',
    lat: 9.7819,
    lng: 118.7252,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'wpu-ppc',
    name: 'Western Philippines University (WPU PPC)',
    aliases: ['wpu', 'wpu sta monica'],
    barangay: 'Santa Monica',
    lat: 9.7955,
    lng: 118.7407,
    type: 'school',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'bancao-bancao',
    name: "Bancao-Bancao / Balayong People's Park",
    aliases: ['bancao-bancao', 'bancao', 'balayong', 'balayong park'],
    barangay: 'Bancao-Bancao',
    lat: 9.7294,
    lng: 118.7559,
    type: 'landmark',
    servedByCorridors: ['multicab-bancao-bancao'],
    servedByTodas: ['bancao-toda'],
  },
  {
    id: 'sicsican-junction',
    name: 'Sicsican Junction (South Hwy)',
    aliases: ['sicsican', 'kanto ng sicsican'],
    barangay: 'Sicsican',
    lat: 9.7797,
    lng: 118.7128,
    type: 'hub',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sicsican-toda'],
  },
] as const;

export const PPC_CORRIDORS: readonly TransitCorridor[] = [
  {
    id: 'multicab-rizal-san-pedro',
    mode: 'multicab',
    name: 'Rizal Ave – San Pedro – Robinsons Multicab',
    signboard: 'San Pedro / Robinsons / San Jose',
    streets: ['Rizal Ave', 'National Hwy'],
    baseFarePhp: 13,
    stops: ['nccc-mall', 'rizal-ave-mendoza', 'junction-1', 'kanto-libis', 'robinsons-palawan'],
  },
  {
    id: 'multicab-malvar-san-pedro',
    mode: 'multicab',
    name: 'Malvar St – SM – San Pedro Multicab',
    signboard: 'San Pedro / San Manuel / Robinsons',
    streets: ['Malvar St', 'National Hwy'],
    baseFarePhp: 13,
    stops: ['old-market', 'onp-hospital', 'malvar-sm', 'junction-1', 'kanto-libis', 'robinsons-palawan'],
  },
  {
    id: 'multicab-rizal-san-jose',
    mode: 'multicab',
    name: 'City Proper – San Jose New Market Multicab',
    signboard: 'San Jose / New Market / Terminal',
    streets: ['Rizal Ave', 'Malvar St', 'North National Hwy'],
    baseFarePhp: 15,
    stops: [
      'nccc-mall',
      'rizal-ave-mendoza',
      'malvar-sm',
      'junction-1',
      'kanto-libis',
      'robinsons-palawan',
      'san-jose-new-market',
    ],
  },
  {
    id: 'multicab-rizal-tiniguiban',
    mode: 'multicab',
    name: 'Rizal / Malvar – Tiniguiban – PSU Multicab',
    signboard: 'Tiniguiban / PSU',
    streets: ['Rizal Ave', 'Malvar St', 'Tiniguiban Rd'],
    baseFarePhp: 13,
    stops: ['old-market', 'nccc-mall', 'rizal-ave-mendoza', 'onp-hospital', 'tiniguiban-proper', 'psu-main'],
  },
  {
    id: 'multicab-sta-monica',
    mode: 'jeepney',
    name: 'San Jose – City Hall – Santa Monica – Sicsican Route',
    signboard: 'Sta. Monica / City Hall / Sicsican',
    streets: ['Santa Monica Rd', 'South National Hwy'],
    baseFarePhp: 15,
    stops: ['san-jose-new-market', 'tiniguiban-proper', 'city-hall', 'wpu-ppc', 'sicsican-junction'],
  },
  {
    id: 'multicab-bancao-bancao',
    mode: 'multicab',
    name: 'Junction 1 – Bancao-Bancao Multicab',
    signboard: 'Bancao-Bancao / Balayong',
    streets: ['Rizal Ave Ext', 'Bancao-Bancao Rd'],
    baseFarePhp: 13,
    stops: ['junction-1', 'bancao-bancao'],
  },
] as const;

export const PPC_TODAS: readonly TodaZone[] = [
  {
    id: 'libis-toda',
    name: 'Libis TODA',
    terminalLandmarkId: 'kanto-libis',
    servesLandmarkIds: ['kanto-libis', 'libis-interior', 'hartman-san-manuel'],
    notes: 'Waits at Libis Gas Station ("kanto ng Libis") serving Libis Road and San Pedro interior.',
  },
  {
    id: 'san-manuel-toda',
    name: 'San Manuel TODA',
    terminalLandmarkId: 'robinsons-palawan',
    servesLandmarkIds: ['robinsons-palawan', 'hartman-san-manuel'],
    notes: 'Operates around Robinsons Place Palawan and San Manuel interior roads.',
  },
  {
    id: 'sta-monica-toda',
    name: 'Santa Monica TODA',
    terminalLandmarkId: 'city-hall',
    servesLandmarkIds: ['city-hall', 'bakers-hill', 'wpu-ppc'],
    notes: 'Serves City Hall, Baker’s Hill, Mitra’s Ranch, and Santa Monica interior.',
  },
  {
    id: 'tiniguiban-toda',
    name: 'Tiniguiban / PSU TODA',
    terminalLandmarkId: 'tiniguiban-proper',
    servesLandmarkIds: ['tiniguiban-proper', 'psu-main'],
    notes: 'Serves Tiniguiban Junction and PSU Main Campus.',
  },
  {
    id: 'san-jose-toda',
    name: 'San Jose Terminal TODA',
    terminalLandmarkId: 'san-jose-new-market',
    servesLandmarkIds: ['san-jose-new-market'],
    notes: 'Stationed at San Jose New Public Market & Bus/Van Terminal.',
  },
  {
    id: 'airport-toda',
    name: 'Airport / San Miguel TODA',
    terminalLandmarkId: 'pps-airport',
    servesLandmarkIds: ['pps-airport'],
    notes: 'Walk outside the airport gate to the main road for standard shared fares.',
  },
  {
    id: 'bancao-toda',
    name: 'Bancao-Bancao TODA',
    terminalLandmarkId: 'bancao-bancao',
    servesLandmarkIds: ['bancao-bancao'],
    notes: 'Serves Bancao-Bancao and Balayong People’s Park.',
  },
  {
    id: 'city-proper-toda',
    name: 'PPC City Proper Trike',
    terminalLandmarkId: 'rizal-ave-mendoza',
    servesLandmarkIds: [
      'rizal-ave-mendoza',
      'malvar-sm',
      'nccc-mall',
      'old-market',
      'baywalk',
      'onp-hospital',
      'junction-1',
    ],
    notes: 'City proper tricycles along Rizal Ave, Malvar St, Baywalk, and SM.',
  },
  {
    id: 'sicsican-toda',
    name: 'Sicsican TODA',
    terminalLandmarkId: 'sicsican-junction',
    servesLandmarkIds: ['sicsican-junction'],
    notes: 'Serves Sicsican Junction and nearby subdivisions.',
  },
] as const;

export function findLandmarkById(id: string): Landmark | undefined {
  return PPC_LANDMARKS.find((l) => l.id === id);
}

export function searchPpcLandmarks(query: string): Landmark[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...PPC_LANDMARKS];
  return PPC_LANDMARKS.filter(
    (l) =>
      l.name.toLowerCase().includes(q) ||
      l.barangay.toLowerCase().includes(q) ||
      l.aliases.some((a) => a.toLowerCase().includes(q))
  );
}
