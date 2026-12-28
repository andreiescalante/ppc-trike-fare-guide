export type MainRoadAccessType = 'on_main_road' | 'walk_to_main_road' | 'trike_to_main_road';

export interface MainRoadAccessInfo {
  type: MainRoadAccessType;
  /** Exact name of the nearest main multicab/jeepney road */
  mainRoadName: string;
  /** Approx. walking minutes when type === 'walk_to_main_road' */
  walkMinutes?: number;
  /** Nearest kanto / transfer landmark ID when type === 'trike_to_main_road' */
  kantoLandmarkId?: string;
}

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
  /** Optional explicit main-road access hint (inferred cleanly if omitted) */
  mainRoadAccess?: MainRoadAccessInfo;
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

/**
 * Curated Puerto Princesa City landmarks verified directly against OpenStreetMap (OSM)
 * coordinates so every map pin aligns accurately with the OSM map tiles.
 */
export const PPC_LANDMARKS: readonly Landmark[] = [
  // --- City Proper / Poblacion & San Miguel ---
  {
    id: 'rizal-ave-mendoza',
    name: 'Mendoza Park / Rizal Avenue',
    aliases: ['rizal', 'rizal ave', 'mendoza park', 'plaza', 'downtown', 'city proper'],
    barangay: 'Poblacion',
    lat: 9.74037,
    lng: 118.73704,
    type: 'hub',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'malvar-sm',
    name: 'SM City Puerto Princesa (Malvar St)',
    aliases: ['sm', 'sm ppc', 'malvar', 'malvar street', 'sm puerto princesa'],
    barangay: 'San Miguel',
    lat: 9.74319,
    lng: 118.73847,
    type: 'mall',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'nccc-mall',
    name: 'NCCC Mall Palawan (Lacao St)',
    aliases: ['nccc', 'lacao', 'nccc palawan', 'nccc mall'],
    barangay: 'Maningning',
    lat: 9.73889,
    lng: 118.74064,
    type: 'mall',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'unitop-ppc',
    name: 'Unitop Shopping Mall',
    aliases: ['unitop', 'malvar mall', 'shopping'],
    barangay: 'Poblacion',
    lat: 9.74236,
    lng: 118.73526,
    type: 'mall',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'old-market',
    name: 'Old Public Market (Valencia / Malvar)',
    aliases: ['old market', 'lumang palengke', 'malvar market', 'valencia'],
    barangay: 'Poblacion',
    lat: 9.73772,
    lng: 118.7351,
    type: 'hub',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'baywalk',
    name: 'Puerto Princesa City Baywalk',
    aliases: ['baywalk', 'baywalk park', 'waterfront', 'seaside'],
    barangay: 'Matahimik',
    lat: 9.74377,
    lng: 118.7317,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['city-proper-toda'],
    mainRoadAccess: {
      type: 'walk_to_main_road',
      mainRoadName: 'Malvar Street / Rizal Avenue',
      walkMinutes: 5,
    },
  },
  {
    id: 'pps-seaport',
    name: 'Port of Puerto Princesa (Seaport / Pier)',
    aliases: ['port', 'pier', 'seaport', 'ferry', '2go', 'ppa'],
    barangay: 'Liwanag',
    lat: 9.74222,
    lng: 118.72784,
    type: 'transport',
    servedByCorridors: [],
    servedByTodas: ['city-proper-toda'],
    mainRoadAccess: {
      type: 'walk_to_main_road',
      mainRoadName: 'Rizal Avenue',
      walkMinutes: 4,
    },
  },
  {
    id: 'plaza-cuartel',
    name: 'Plaza Cuartel',
    aliases: ['plaza cuartel', 'fort', 'historic park', 'cathedral'],
    barangay: 'Liwanag',
    lat: 9.7402,
    lng: 118.72959,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['city-proper-toda'],
    mainRoadAccess: {
      type: 'walk_to_main_road',
      mainRoadName: 'Rizal Avenue',
      walkMinutes: 2,
    },
  },
  {
    id: 'immaculate-cathedral',
    name: 'Immaculate Conception Cathedral',
    aliases: ['cathedral', 'church', 'simbahan', 'immaculate conception'],
    barangay: 'Liwanag',
    lat: 9.74018,
    lng: 118.73018,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['city-proper-toda'],
    mainRoadAccess: {
      type: 'walk_to_main_road',
      mainRoadName: 'Rizal Avenue',
      walkMinutes: 2,
    },
  },
  {
    id: 'provincial-capitol',
    name: 'Palawan Provincial Capitol',
    aliases: ['capitol', 'provincial capitol', 'kapitolyo', 'rizal ave capitol'],
    barangay: 'Manggahan',
    lat: 9.73997,
    lng: 118.74406,
    type: 'hub',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'pns-highschool',
    name: 'Palawan National School (PNS)',
    aliases: ['pns', 'palawan national school', 'high school'],
    barangay: 'Manggahan',
    lat: 9.7403,
    lng: 118.73823,
    type: 'school',
    servedByCorridors: ['multicab-rizal-san-pedro'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'polytechnic-ppc',
    name: 'Palawan Polytechnic College',
    aliases: ['ppc', 'polytechnic', 'manalo ext'],
    barangay: 'Milagrosa',
    lat: 9.73648,
    lng: 118.75235,
    type: 'school',
    servedByCorridors: [],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'kalui-restaurant',
    name: 'KaLui Restaurant',
    aliases: ['kalui', 'rizal ave restaurant', 'seafood'],
    barangay: 'San Miguel',
    lat: 9.73981,
    lng: 118.74768,
    type: 'landmark',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'kinabuchs',
    name: 'Kinabuchs Grill & Bar',
    aliases: ['kinabuchs', 'kinabuch', 'rizal ave bar', 'tamilok'],
    barangay: 'San Miguel',
    lat: 9.73989,
    lng: 118.74605,
    type: 'landmark',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'onp-hospital',
    name: 'Ospital ng Palawan (ONP)',
    aliases: ['onp', 'ospital ng palawan', 'hospital', 'malvar hospital'],
    barangay: 'San Miguel',
    lat: 9.74742,
    lng: 118.74414,
    type: 'hospital',
    servedByCorridors: ['multicab-malvar-san-pedro', 'multicab-rizal-tiniguiban'],
    servedByTodas: ['city-proper-toda'],
  },
  {
    id: 'pps-airport',
    name: 'Puerto Princesa International Airport',
    aliases: ['airport', 'pps', 'paliparan', 'terminal', 'new airport'],
    barangay: 'San Miguel',
    lat: 9.74624,
    lng: 118.7506,
    type: 'transport',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['airport-toda', 'city-proper-toda'],
    mainRoadAccess: {
      type: 'walk_to_main_road',
      mainRoadName: 'Puerto Princesa South Road (National Hwy)',
      walkMinutes: 5,
    },
  },
  {
    id: 'junction-1',
    name: 'Junction 1 (National Hwy)',
    aliases: ['junction 1', 'j1', 'san miguel junction', 'national highway'],
    barangay: 'San Miguel',
    lat: 9.747,
    lng: 118.7474,
    type: 'hub',
    servedByCorridors: [
      'multicab-rizal-san-pedro',
      'multicab-malvar-san-pedro',
      'multicab-rizal-san-jose',
      'multicab-bancao-bancao',
    ],
    servedByTodas: ['city-proper-toda'],
  },

  // --- San Pedro & San Manuel Corridor ---
  {
    id: 'city-coliseum',
    name: 'Puerto Princesa City Coliseum',
    aliases: ['coliseum', 'city coliseum', 'san pedro coliseum', 'arena'],
    barangay: 'San Pedro',
    lat: 9.75473,
    lng: 118.74743,
    type: 'landmark',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-malvar-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['libis-toda'],
  },
  {
    id: 'san-pedro-proper',
    name: 'San Pedro Junction (NCCC Supermarket)',
    aliases: ['san pedro', 'nccc san pedro', 'san pedro highway'],
    barangay: 'San Pedro',
    lat: 9.76096,
    lng: 118.74736,
    type: 'hub',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-malvar-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['libis-toda'],
  },
  {
    id: 'kanto-libis',
    name: 'Libis Gas Station ("Kanto ng Libis")',
    aliases: ['kanto ng libis', 'libis gas station', 'libis kanto', 'kanto libis', 'san pedro gas station', 'ponce de leon'],
    barangay: 'San Pedro',
    lat: 9.75839,
    lng: 118.75418,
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
    lat: 9.76065,
    lng: 118.7652,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['libis-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa North Road (Kanto ng Libis)',
      kantoLandmarkId: 'kanto-libis',
    },
  },
  {
    id: 'costa-palawan',
    name: 'Costa Palawan Resort',
    aliases: ['costa palawan', 'san pedro beach', 'resort'],
    barangay: 'San Pedro',
    lat: 9.76065,
    lng: 118.77084,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['libis-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa North Road (Kanto ng Libis)',
      kantoLandmarkId: 'kanto-libis',
    },
  },
  {
    id: 'adventist-hospital',
    name: 'Adventist Hospital Palawan',
    aliases: ['adventist', 'ahp', 'san pedro hospital', 'hospital'],
    barangay: 'San Pedro',
    lat: 9.76424,
    lng: 118.74736,
    type: 'hospital',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-malvar-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['san-manuel-toda'],
  },
  {
    id: 'hue-hotels',
    name: 'Hue Hotels & Resorts Puerto Princesa',
    aliases: ['hue hotel', 'hue', 'hotel san manuel', 'robinsons hotel'],
    barangay: 'San Manuel',
    lat: 9.76589,
    lng: 118.7476,
    type: 'landmark',
    servedByCorridors: ['multicab-rizal-san-pedro', 'multicab-malvar-san-pedro', 'multicab-rizal-san-jose'],
    servedByTodas: ['san-manuel-toda'],
  },
  {
    id: 'robinsons-palawan',
    name: 'Robinsons Place Palawan',
    aliases: ['robinsons', 'rob', 'san manuel mall', 'robinsons mall'],
    barangay: 'San Manuel',
    lat: 9.7672,
    lng: 118.74751,
    type: 'mall',
    servedByCorridors: ['multicab-rizal-san-jose', 'multicab-rizal-san-pedro', 'multicab-malvar-san-pedro'],
    servedByTodas: ['san-manuel-toda'],
  },
  {
    id: 'aziza-hotel',
    name: 'Aziza Paradise Hotel',
    aliases: ['aziza', 'aziza hotel', 'san manuel hotel'],
    barangay: 'San Manuel',
    lat: 9.76583,
    lng: 118.75562,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['san-manuel-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa North Road (BM Road corner)',
      kantoLandmarkId: 'robinsons-palawan',
    },
  },
  {
    id: 'hartman-san-manuel',
    name: 'Hartman Beach / San Manuel Interior',
    aliases: ['hartman', 'hartman beach', 'san manuel beach'],
    barangay: 'San Manuel',
    lat: 9.7662,
    lng: 118.7715,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['san-manuel-toda', 'libis-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa North Road (Robinsons / BM Rd)',
      kantoLandmarkId: 'robinsons-palawan',
    },
  },
  {
    id: 'microtel-ppc',
    name: 'Microtel by Wyndham Puerto Princesa',
    aliases: ['microtel', 'emerald playa', 'wyndham', 'beach resort'],
    barangay: 'San Jose',
    lat: 9.79067,
    lng: 118.77201,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['san-jose-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa North Road (San Jose Terminal)',
      kantoLandmarkId: 'san-jose-new-market',
    },
  },

  // --- Tiniguiban, San Jose, Santa Monica, Sicsican & Tagburos ---
  {
    id: 'ace-medical',
    name: 'ACE Medical Center Palawan',
    aliases: ['ace', 'ace medical', 'ace hospital', 'tiniguiban hospital'],
    barangay: 'Tiniguiban',
    lat: 9.76693,
    lng: 118.74204,
    type: 'hospital',
    servedByCorridors: ['multicab-rizal-tiniguiban'],
    servedByTodas: ['tiniguiban-toda'],
  },
  {
    id: 'tiniguiban-proper',
    name: 'Tiniguiban Junction',
    aliases: ['tiniguiban', 'kanto ng tiniguiban'],
    barangay: 'Tiniguiban',
    lat: 9.77468,
    lng: 118.73805,
    type: 'hub',
    servedByCorridors: ['multicab-rizal-tiniguiban', 'multicab-sta-monica'],
    servedByTodas: ['tiniguiban-toda'],
  },
  {
    id: 'psu-main',
    name: 'Palawan State University (PSU Main)',
    aliases: ['psu', 'palawan state university', 'psu tiniguiban'],
    barangay: 'Tiniguiban',
    lat: 9.77679,
    lng: 118.73645,
    type: 'school',
    servedByCorridors: ['multicab-rizal-tiniguiban'],
    servedByTodas: ['tiniguiban-toda'],
  },
  {
    id: 'san-jose-new-market',
    name: 'San Jose New Public Market & Terminal',
    aliases: ['new market', 'san jose', 'bus terminal', 'van terminal', 'bagong palengke'],
    barangay: 'San Jose',
    lat: 9.78383,
    lng: 118.74653,
    type: 'transport',
    servedByCorridors: ['multicab-rizal-san-jose', 'multicab-sta-monica'],
    servedByTodas: ['san-jose-toda'],
  },
  {
    id: 'city-hall',
    name: 'Puerto Princesa New Green City Hall',
    aliases: ['city hall', 'new city hall', 'ctfrb', 'santa monica city hall', 'traffic desk'],
    barangay: 'Santa Monica',
    lat: 9.78277,
    lng: 118.73208,
    type: 'hub',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'balayong-park',
    name: "Balayong People's Park",
    aliases: ['balayong', 'balayong park', 'peoples park', 'city hall park'],
    barangay: 'Santa Monica',
    lat: 9.78264,
    lng: 118.73588,
    type: 'landmark',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'wpu-ppc',
    name: 'Western Philippines University (WPU PPC)',
    aliases: ['wpu', 'wpu sta monica', 'western philippines university'],
    barangay: 'Santa Monica',
    lat: 9.78478,
    lng: 118.72702,
    type: 'school',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'htu-ppc',
    name: 'Holy Trinity University (HTU)',
    aliases: ['htu', 'holy trinity', 'holy trinity university'],
    barangay: 'Santa Monica',
    lat: 9.79363,
    lng: 118.73583,
    type: 'school',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sta-monica-toda'],
  },
  {
    id: 'butterfly-garden',
    name: 'Palawan Butterfly Ecological Garden',
    aliases: ['butterfly garden', 'butterfly', 'tribal village', 'sta monica tour'],
    barangay: 'Santa Monica',
    lat: 9.79508,
    lng: 118.73248,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['sta-monica-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa South Road (Santa Monica)',
      kantoLandmarkId: 'city-hall',
    },
  },
  {
    id: 'bakers-hill',
    name: "Baker's Hill / Mitra's Ranch",
    aliases: ['bakers hill', "baker's hill", 'mitra', 'mitras ranch', 'hopia'],
    barangay: 'Santa Monica',
    lat: 9.80746,
    lng: 118.73407,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['sta-monica-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Puerto Princesa South Road (Santa Monica / City Hall)',
      kantoLandmarkId: 'city-hall',
    },
  },
  {
    id: 'sicsican-junction',
    name: 'Sicsican Junction (South Hwy)',
    aliases: ['sicsican', 'kanto ng sicsican'],
    barangay: 'Sicsican',
    lat: 9.79551,
    lng: 118.71165,
    type: 'hub',
    servedByCorridors: ['multicab-sta-monica'],
    servedByTodas: ['sicsican-toda'],
  },
  {
    id: 'tagburos-proper',
    name: 'Tagburos Junction (North Hwy)',
    aliases: ['tagburos', 'north highway', 'honda bay road'],
    barangay: 'Tagburos',
    lat: 9.82015,
    lng: 118.73998,
    type: 'hub',
    servedByCorridors: [],
    servedByTodas: ['san-jose-toda'],
  },

  // --- South / Bancao-Bancao & Beaches ---
  {
    id: 'badjao-seafront',
    name: 'Badjao Seafront Restaurant',
    aliases: ['badjao', 'badjao seafront', 'mangrove restaurant'],
    barangay: 'Bancao-Bancao',
    lat: 9.73031,
    lng: 118.74966,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['bancao-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Manalo Extension / Bancao-Bancao Road',
      kantoLandmarkId: 'bancao-bancao',
    },
  },
  {
    id: 'pristine-beach',
    name: 'Pristine Beach',
    aliases: ['pristine', 'pristine beach', 'beach'],
    barangay: 'Bancao-Bancao',
    lat: 9.72726,
    lng: 118.75665,
    type: 'landmark',
    servedByCorridors: [],
    servedByTodas: ['bancao-toda'],
    mainRoadAccess: {
      type: 'trike_to_main_road',
      mainRoadName: 'Manalo Extension / Bancao-Bancao Road',
      kantoLandmarkId: 'bancao-bancao',
    },
  },
  {
    id: 'bancao-bancao',
    name: 'Bancao-Bancao Proper',
    aliases: ['bancao-bancao', 'bancao', 'abueg'],
    barangay: 'Bancao-Bancao',
    lat: 9.73505,
    lng: 118.76258,
    type: 'hub',
    servedByCorridors: ['multicab-bancao-bancao'],
    servedByTodas: ['bancao-toda'],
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
    stops: [
      'nccc-mall',
      'rizal-ave-mendoza',
      'provincial-capitol',
      'kinabuchs',
      'kalui-restaurant',
      'junction-1',
      'pps-airport',
      'city-coliseum',
      'kanto-libis',
      'san-pedro-proper',
      'adventist-hospital',
      'hue-hotels',
      'robinsons-palawan',
    ],
  },
  {
    id: 'multicab-malvar-san-pedro',
    mode: 'multicab',
    name: 'Malvar St – SM – San Pedro Multicab',
    signboard: 'San Pedro / San Manuel / Robinsons',
    streets: ['Malvar St', 'National Hwy'],
    baseFarePhp: 13,
    stops: [
      'old-market',
      'unitop-ppc',
      'malvar-sm',
      'onp-hospital',
      'junction-1',
      'city-coliseum',
      'kanto-libis',
      'san-pedro-proper',
      'adventist-hospital',
      'hue-hotels',
      'robinsons-palawan',
    ],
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
      'provincial-capitol',
      'malvar-sm',
      'junction-1',
      'pps-airport',
      'city-coliseum',
      'kanto-libis',
      'san-pedro-proper',
      'adventist-hospital',
      'hue-hotels',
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
    stops: [
      'old-market',
      'unitop-ppc',
      'nccc-mall',
      'rizal-ave-mendoza',
      'onp-hospital',
      'ace-medical',
      'tiniguiban-proper',
      'psu-main',
    ],
  },
  {
    id: 'multicab-sta-monica',
    mode: 'jeepney',
    name: 'San Jose – City Hall – Santa Monica – Sicsican Route',
    signboard: 'Sta. Monica / City Hall / Sicsican',
    streets: ['Santa Monica Rd', 'South National Hwy'],
    baseFarePhp: 15,
    stops: [
      'san-jose-new-market',
      'tiniguiban-proper',
      'balayong-park',
      'city-hall',
      'wpu-ppc',
      'htu-ppc',
      'sicsican-junction',
    ],
  },
  {
    id: 'multicab-bancao-bancao',
    mode: 'multicab',
    name: 'Junction 1 – Bancao-Bancao Multicab',
    signboard: 'Bancao-Bancao / Pristine',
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
    servesLandmarkIds: ['kanto-libis', 'libis-interior', 'costa-palawan', 'hartman-san-manuel'],
    notes: 'Waits at Libis Gas Station ("kanto ng Libis") serving Libis Road and San Pedro interior.',
  },
  {
    id: 'san-manuel-toda',
    name: 'San Manuel TODA',
    terminalLandmarkId: 'robinsons-palawan',
    servesLandmarkIds: ['robinsons-palawan', 'hue-hotels', 'aziza-hotel', 'hartman-san-manuel'],
    notes: 'Operates around Robinsons Place Palawan and San Manuel interior roads.',
  },
  {
    id: 'sta-monica-toda',
    name: 'Santa Monica TODA',
    terminalLandmarkId: 'city-hall',
    servesLandmarkIds: ['city-hall', 'balayong-park', 'bakers-hill', 'butterfly-garden', 'wpu-ppc', 'htu-ppc'],
    notes: 'Serves City Hall, Balayong Park, Baker’s Hill, Butterfly Garden, and Santa Monica interior.',
  },
  {
    id: 'tiniguiban-toda',
    name: 'Tiniguiban / PSU TODA',
    terminalLandmarkId: 'tiniguiban-proper',
    servesLandmarkIds: ['tiniguiban-proper', 'psu-main', 'ace-medical'],
    notes: 'Serves Tiniguiban Junction, ACE Medical Center, and PSU Main Campus.',
  },
  {
    id: 'san-jose-toda',
    name: 'San Jose Terminal TODA',
    terminalLandmarkId: 'san-jose-new-market',
    servesLandmarkIds: ['san-jose-new-market', 'microtel-ppc', 'tagburos-proper'],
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
    servesLandmarkIds: ['bancao-bancao', 'pristine-beach', 'badjao-seafront'],
    notes: 'Serves Bancao-Bancao, Pristine Beach, and Badjao Seafront.',
  },
  {
    id: 'city-proper-toda',
    name: 'PPC City Proper Trike',
    terminalLandmarkId: 'rizal-ave-mendoza',
    servesLandmarkIds: [
      'rizal-ave-mendoza',
      'malvar-sm',
      'nccc-mall',
      'unitop-ppc',
      'old-market',
      'baywalk',
      'pps-seaport',
      'plaza-cuartel',
      'immaculate-cathedral',
      'provincial-capitol',
      'pns-highschool',
      'polytechnic-ppc',
      'kalui-restaurant',
      'kinabuchs',
      'onp-hospital',
      'junction-1',
    ],
    notes: 'City proper tricycles along Rizal Ave, Malvar St, Baywalk, Seaport, and SM.',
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

/**
 * Returns main-road access guidance for any PPC landmark (on main road, short walk, or TODA trike).
 */
export function getLandmarkMainRoadAccess(lm: Landmark): MainRoadAccessInfo {
  if (lm.mainRoadAccess) return lm.mainRoadAccess;

  const roadByBarangay: Record<string, string> = {
    Poblacion: 'Rizal Avenue / Malvar Street',
    Manggahan: 'Rizal Avenue',
    Maningning: 'Lacao Street / Rizal Avenue',
    'San Miguel': 'Rizal Avenue / Malvar Street',
    'San Pedro': 'Puerto Princesa North Road (National Hwy)',
    'San Manuel': 'Puerto Princesa North Road (National Hwy)',
    'San Jose': 'Puerto Princesa North Road (National Hwy)',
    Tiniguiban: 'Puerto Princesa South Road (National Hwy)',
    'Santa Monica': 'Puerto Princesa South Road (Santa Monica Rd)',
    Sicsican: 'Puerto Princesa South Road (National Hwy)',
    Tagburos: 'Puerto Princesa North Road (National Hwy)',
    'Bancao-Bancao': 'Manalo Extension / Bancao-Bancao Road',
  };

  return {
    type: 'on_main_road',
    mainRoadName: roadByBarangay[lm.barangay] ?? 'National Highway',
  };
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
