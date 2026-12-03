import type { EngineSpec } from '@/types/engine';

function make(spec: Partial<EngineSpec> & Pick<EngineSpec, 'id' | 'name' | 'category' | 'character' | 'baseFreq'>): EngineSpec {
  return {
    idleRpm: 800,
    maxRpm: 7000,
    revRate: 55,
    decelRate: 40,
    harmonics: 0.5,
    rumble: 0.5,
    roughness: 0.3,
    turbo: 0,
    crackle: 0.2,
    gears: 6,
    color: '#FF4D2E',
    glyph: 'v-engine',
    ...spec,
  } as EngineSpec;
}

export const ENGINES: EngineSpec[] = [
  // ============ SUPERCARS ============
  make({
    id: 'ferrari-v12',
    cylinders: 12, drive: 0.25, formant: 280, name: 'V12 Ferrari', category: 'Supercars',
    character: 'Cri strident et mélodieux, montée en régime explosive façon 812 Superfast.',
    idleRpm: 900, maxRpm: 8900, revRate: 70, decelRate: 50,
    baseFreq: 90, harmonics: 0.62, rumble: 0.42, roughness: 0.18, crackle: 0.45, gears: 7, color: '#E8442A',
  }),
  make({
    id: 'lambo-v12',
    cylinders: 12, drive: 0.3, formant: 290, name: 'V12 Lamborghini', category: 'Supercars',
    character: 'Huracan : hurlement métalique aigu, très agressif dès le bas régime.',
    idleRpm: 950, maxRpm: 8500, revRate: 68, decelRate: 52,
    baseFreq: 95, harmonics: 0.6, rumble: 0.45, roughness: 0.25, crackle: 0.5, gears: 7, color: '#E8B90C',
  }),
  make({
    id: 'lambo-v10',
    cylinders: 10, drive: 0.35, formant: 300, name: 'V10 Lamborghini', category: 'Supercars',
    character: 'Huracán STO : cri perçant avec crépitements violents à la décélération.',
    idleRpm: 900, maxRpm: 8500, revRate: 72, decelRate: 55,
    baseFreq: 105, harmonics: 0.55, rumble: 0.38, roughness: 0.2, crackle: 0.75, gears: 7, color: '#E8B90C',
  }),
  make({
    id: 'r8-v10',
    cylinders: 10, drive: 0.3, formant: 295, name: 'V10 Audi R8', category: 'Supercars',
    character: 'V10 atmo précis et métallique, montée linéaire avec un sommet strident.',
    idleRpm: 850, maxRpm: 8700, revRate: 70, decelRate: 50,
    baseFreq: 100, harmonics: 0.52, rumble: 0.4, roughness: 0.18, crackle: 0.4, gears: 7, color: '#4DA3FF',
  }),
  make({
    id: 'italian-v8',
    cylinders: 8, drive: 0.4, formant: 260, name: 'V8 italien', category: 'Supercars',
    character: 'F8 Tributo : Soupire aigu, croassement sec, turbo sifflant.',
    idleRpm: 900, maxRpm: 8000, revRate: 65, decelRate: 48,
    baseFreq: 85, harmonics: 0.58, rumble: 0.48, roughness: 0.25, turbo: 0.5, crackle: 0.45, gears: 7, color: '#E8442A',
  }),
  make({
    id: 'american-v8',
    cylinders: 8, drive: 0.55, formant: 160, name: 'V8 américain', category: 'Supercars',
    character: 'Corvette LT2 : grogne grave et mauvaise, grondement profond.',
    idleRpm: 750, maxRpm: 6600, revRate: 55, decelRate: 38,
    baseFreq: 60, harmonics: 0.7, rumble: 0.75, roughness: 0.45, crackle: 0.3, gears: 8, color: '#C0C6D0',
  }),
  make({
    id: 'german-v8',
    cylinders: 8, drive: 0.45, formant: 210, name: 'V8 allemand', category: 'Supercars',
    character: 'RS6 / C63 : grognement feutré et précis, turbo présent mais discret.',
    idleRpm: 750, maxRpm: 7200, revRate: 58, decelRate: 42,
    baseFreq: 68, harmonics: 0.62, rumble: 0.6, roughness: 0.3, turbo: 0.35, crackle: 0.35, gears: 8, color: '#8E97A8',
  }),
  make({
    id: 'v6-biturbo',
    cylinders: 6, drive: 0.5, formant: 200, name: 'V6 biturbo', category: 'Supercars',
    character: 'GT-R : sifflement de turbos massif, souffle sourd,-change-sec.',
    idleRpm: 800, maxRpm: 7000, revRate: 60, decelRate: 45,
    baseFreq: 78, harmonics: 0.6, rumble: 0.55, roughness: 0.35, turbo: 0.85, crackle: 0.4, gears: 6, color: '#B5323F',
  }),
  make({
    id: 'flat6-porsche',
    cylinders: 6, drive: 0.3, formant: 320, name: 'Flat-6 Porsche', category: 'Supercars',
    character: '911 GT3 : hurlement mécanique distinctif, très précis, cri final inimitable.',
    idleRpm: 850, maxRpm: 9000, revRate: 75, decelRate: 52,
    baseFreq: 108, harmonics: 0.5, rumble: 0.35, roughness: 0.15, crackle: 0.5, gears: 7, color: '#F0D43A',
  }),
  make({
    id: 'w16',
    cylinders: 16, drive: 0.35, formant: 150, name: 'W16 hypercar', category: 'Supercars',
    character: 'Chiron : colonne de son massive, grave et royale, turbos omniprésents.',
    idleRpm: 700, maxRpm: 7000, revRate: 50, decelRate: 35,
    baseFreq: 58, harmonics: 0.68, rumble: 0.85, roughness: 0.3, turbo: 0.7, crackle: 0.25, gears: 7, color: '#3A5FA0',
  }),

  // ============ MOTOS ============
  make({
    id: 'moto-125',
    cylinders: 1, drive: 0.2, formant: 450, name: '125 cc 2 temps', category: 'Motos',
    character: 'Petite deux-temps nerveuse : son métique, aigu, claironne à haut régime.',
    idleRpm: 1400, maxRpm: 11500, revRate: 85, decelRate: 70,
    baseFreq: 160, harmonics: 0.4, rumble: 0.1, roughness: 0.5, crackle: 0.35, gears: 6, color: '#59C26A', glyph: 'motorbike',
  }),
  make({
    id: 'moto-200',
    cylinders: 1, drive: 0.22, formant: 420, name: '200 cc', category: 'Motos',
    character: 'Mono vif : bourdonnement rugueux qui monte vite dans les tours.',
    idleRpm: 1350, maxRpm: 10500, revRate: 80, decelRate: 65,
    baseFreq: 145, harmonics: 0.45, rumble: 0.15, roughness: 0.5, crackle: 0.3, gears: 6, color: '#59C26A', glyph: 'motorbike',
  }),
  make({
    id: 'moto-250',
    cylinders: 1, drive: 0.25, formant: 400, name: '250 cc', category: 'Motos',
    character: 'Mono enduro : creux et mécanique, timbre rauque en montée.',
    idleRpm: 1300, maxRpm: 9500, revRate: 75, decelRate: 60,
    baseFreq: 130, harmonics: 0.5, rumble: 0.2, roughness: 0.5, crackle: 0.3, gears: 6, color: '#59C26A', glyph: 'motorbike',
  }),
  make({
    id: 'moto-300',
    cylinders: 1, drive: 0.28, formant: 380, name: '300 cc', category: 'Motos',
    character: 'Mono trail : couple grave pour un mono, chant clair en haut.',
    idleRpm: 1250, maxRpm: 9000, revRate: 72, decelRate: 58,
    baseFreq: 120, harmonics: 0.52, rumble: 0.25, roughness: 0.48, crackle: 0.3, gears: 6, color: '#59C26A', glyph: 'motorbike',
  }),
  make({
    id: 'moto-400',
    cylinders: 4, drive: 0.25, formant: 400, name: '400 cc', category: 'Motos',
    character: 'Quatre temps vif : timbre clair, réponse immédiate.',
    idleRpm: 1200, maxRpm: 12000, revRate: 78, decelRate: 62,
    baseFreq: 125, harmonics: 0.48, rumble: 0.22, roughness: 0.4, crackle: 0.28, gears: 6, color: '#59C26A', glyph: 'motorbike',
  }),
  make({
    id: 'moto-500',
    cylinders: 1, drive: 0.3, formant: 340, name: '500 cc', category: 'Motos',
    character: 'Mono routier : grave et rond, monte avec autorité.',
    idleRpm: 1100, maxRpm: 8500, revRate: 70, decelRate: 55,
    baseFreq: 105, harmonics: 0.55, rumble: 0.3, roughness: 0.42, crackle: 0.3, gears: 6, color: '#59C26A', glyph: 'motorbike',
  }),
  make({
    id: 'moto-600',
    cylinders: 4, drive: 0.3, formant: 430, name: '600 cc', category: 'Motos',
    character: 'Supersport : hurlement strident au-dessus de 10 000 tr/min.',
    idleRpm: 1300, maxRpm: 15500, revRate: 82, decelRate: 65,
    baseFreq: 140, harmonics: 0.45, rumble: 0.2, roughness: 0.35, crackle: 0.45, gears: 6, color: '#3FBFA0', glyph: 'motorbike',
  }),
  make({
    id: 'moto-750',
    cylinders: 4, drive: 0.35, formant: 390, name: '750 cc', category: 'Motos',
    character: 'Quatre cylindres charnu : timbre plein, cri prolongé.',
    idleRpm: 1150, maxRpm: 12500, revRate: 75, decelRate: 60,
    baseFreq: 118, harmonics: 0.5, rumble: 0.28, roughness: 0.35, crackle: 0.4, gears: 6, color: '#3FBFA0', glyph: 'motorbike',
  }),
  make({
    id: 'moto-900',
    cylinders: 3, drive: 0.45, formant: 300, name: '900 cc', category: 'Motos',
    character: 'Roadster : grogne grave et épaisse, très présent.',
    idleRpm: 1050, maxRpm: 10500, revRate: 72, decelRate: 55,
    baseFreq: 100, harmonics: 0.58, rumble: 0.4, roughness: 0.4, crackle: 0.35, gears: 6, color: '#3FBFA0', glyph: 'motorbike',
  }),
  make({
    id: 'moto-1000',
    cylinders: 4, drive: 0.4, formant: 360, name: '1000 cc', category: 'Motos',
    character: 'Hyperbike : grondement massif, cri démentiel dans les tours.',
    idleRpm: 1100, maxRpm: 14000, revRate: 78, decelRate: 60,
    baseFreq: 108, harmonics: 0.55, rumble: 0.38, roughness: 0.38, crackle: 0.5, gears: 6, color: '#3FBFA0', glyph: 'motorbike',
  }),
  make({
    id: 'moto-twin',
    cylinders: 2, drive: 0.5, formant: 280, name: 'Bicylindre', category: 'Motos',
    character: 'Twin routier : son irrégulier et caractériel, pot pourpre à haute vitesse.',
    idleRpm: 1100, maxRpm: 10000, revRate: 70, decelRate: 55,
    baseFreq: 95, harmonics: 0.6, rumble: 0.42, roughness: 0.6, crackle: 0.4, gears: 6, color: '#D07830', glyph: 'motorbike',
  }),
  make({
    id: 'moto-triple',
    cylinders: 3, drive: 0.4, formant: 330, name: 'Tricylindre', category: 'Motos',
    character: 'Triple : timbre hybride unique, mi-grave mi-strident, très mélodieux.',
    idleRpm: 1150, maxRpm: 12000, revRate: 74, decelRate: 58,
    baseFreq: 112, harmonics: 0.52, rumble: 0.32, roughness: 0.45, crackle: 0.4, gears: 6, color: '#D07830', glyph: 'motorbike',
  }),
  make({
    id: 'moto-i4',
    cylinders: 4, drive: 0.3, formant: 420, name: '4 cylindres en ligne', category: 'Motos',
    character: 'Sportive lanternes : hurlement continu et linéaire, ultra nerveux.',
    idleRpm: 1200, maxRpm: 14000, revRate: 80, decelRate: 62,
    baseFreq: 135, harmonics: 0.45, rumble: 0.22, roughness: 0.28, crackle: 0.4, gears: 6, color: '#4A90D9', glyph: 'inline',
  }),
  make({
    id: 'moto-vtwin',
    cylinders: 2, drive: 0.6, formant: 260, name: 'Bicylindre en V', category: 'Motos',
    character: 'Ducati : tympanne déséquilibrée, son désespéré, très agressif.',
    idleRpm: 1150, maxRpm: 11500, revRate: 76, decelRate: 60,
    baseFreq: 100, harmonics: 0.58, rumble: 0.4, roughness: 0.7, crackle: 0.5, gears: 6, color: '#C4342D', glyph: 'motorbike',
  }),

  // ============ MUSCLE CARS ============
  make({
    id: 'muscle-classic-v8',
    cylinders: 8, drive: 0.7, formant: 130, name: 'V8 américain classique', category: 'Muscle Cars',
    character: 'Big block 1970 : grondement sourd, volumineux, purement américain.',
    idleRpm: 650, maxRpm: 5500, revRate: 45, decelRate: 30,
    baseFreq: 52, harmonics: 0.75, rumble: 0.9, roughness: 0.55, crackle: 0.25, gears: 4, color: '#D07830',
  }),
  make({
    id: 'muscle-modern-v8',
    cylinders: 8, drive: 0.5, formant: 180, name: 'V8 moderne', category: 'Muscle Cars',
    character: 'Coyote 5.0 : grogne moderne et précise, monte franchement.',
    idleRpm: 750, maxRpm: 7000, revRate: 58, decelRate: 40,
    baseFreq: 65, harmonics: 0.65, rumble: 0.7, roughness: 0.4, crackle: 0.35, gears: 6, color: '#D07830',
  }),
  make({
    id: 'muscle-supercharged',
    cylinders: 8, drive: 0.6, formant: 150, name: 'V8 compresseur', category: 'Muscle Cars',
    character: 'Hellcat : hurlement de compresseur continu sur un océan de gros son.',
    idleRpm: 700, maxRpm: 6200, revRate: 52, decelRate: 35,
    baseFreq: 58, harmonics: 0.72, rumble: 0.9, roughness: 0.5, turbo: 0.6, crackle: 0.3, gears: 6, color: '#8B3A2E',
  }),
  make({
    id: 'muscle-v6-turbo',
    cylinders: 6, drive: 0.45, formant: 200, name: 'V6 turbo', category: 'Muscle Cars',
    character: 'Ecoboost : sifflement de turbo net sur un timbre moderne et tendu.',
    idleRpm: 800, maxRpm: 6800, revRate: 56, decelRate: 40,
    baseFreq: 75, harmonics: 0.6, rumble: 0.5, roughness: 0.35, turbo: 0.75, crackle: 0.3, gears: 6, color: '#4A90D9',
  }),
  make({
    id: 'muscle-v10',
    cylinders: 10, drive: 0.5, formant: 250, name: 'V10 américain', category: 'Muscle Cars',
    character: 'Viper : grille de V10 brutale, stridente, sans filtre.',
    idleRpm: 850, maxRpm: 8500, revRate: 66, decelRate: 48,
    baseFreq: 98, harmonics: 0.58, rumble: 0.45, roughness: 0.3, crackle: 0.4, gears: 6, color: '#C4342D',
  }),

  // ============ SPORT ET COMPÉTITION ============
  make({
    id: 'f1-modern',
    cylinders: 6, drive: 0.35, formant: 480, name: 'Formule 1', category: 'Sport et Compétition',
    character: 'V6 turbo hybride : hurlement strident à 11 000 tr/min, cris aigus.',
    idleRpm: 3500, maxRpm: 12000, revRate: 95, decelRate: 80,
    baseFreq: 190, harmonics: 0.45, rumble: 0.2, roughness: 0.25, turbo: 0.6, crackle: 0.3, gears: 8, color: '#E8442A', glyph: 'formula',
  }),
  make({
    id: 'f1-v10',
    cylinders: 10, drive: 0.3, formant: 560, name: 'F1 V10 classique', category: 'Sport et Compétition',
    character: 'V10 2004 : cri métallique légendaire, 19 000 tr/min stridents.',
    idleRpm: 4000, maxRpm: 19000, revRate: 100, decelRate: 85,
    baseFreq: 250, harmonics: 0.4, rumble: 0.15, roughness: 0.2, crackle: 0.25, gears: 7, color: '#E8442A', glyph: 'formula',
  }),
  make({
    id: 'gt3',
    cylinders: 6, drive: 0.4, formant: 330, name: 'GT3', category: 'Sport et Compétition',
    character: 'Flat-6 de course : hurlement de course, échappement libre brutal.',
    idleRpm: 1000, maxRpm: 9250, revRate: 78, decelRate: 60,
    baseFreq: 112, harmonics: 0.5, rumble: 0.35, roughness: 0.2, crackle: 0.65, gears: 6, color: '#F0D43A',
  }),
  make({
    id: 'rally',
    cylinders: 4, drive: 0.5, formant: 260, name: 'Rallye', category: 'Sport et Compétition',
    character: '4 cylindres turbo : anti-lag explosif, crépitements permanents.',
    idleRpm: 1100, maxRpm: 7500, revRate: 68, decelRate: 50,
    baseFreq: 82, harmonics: 0.58, rumble: 0.5, roughness: 0.4, turbo: 0.9, crackle: 0.95, gears: 5, color: '#3E7BC0',
  }),
  make({
    id: 'drift',
    cylinders: 6, drive: 0.5, formant: 220, name: 'Drift', category: 'Sport et Compétition',
    character: '2JZ : six cylindres en ligne turbo, montées brutales et relances nerveuses.',
    idleRpm: 900, maxRpm: 7600, revRate: 72, decelRate: 55,
    baseFreq: 80, harmonics: 0.6, rumble: 0.48, roughness: 0.35, turbo: 0.85, crackle: 0.7, gears: 5, color: '#9B4FD0',
  }),
  make({
    id: 'supercup',
    cylinders: 8, drive: 0.6, formant: 190, name: 'Supercars', category: 'Sport et Compétition',
    character: 'V8 de course australien : son massif, brutal, échappement side-exit.',
    idleRpm: 850, maxRpm: 7600, revRate: 62, decelRate: 45,
    baseFreq: 72, harmonics: 0.68, rumble: 0.72, roughness: 0.5, crackle: 0.55, gears: 6, color: '#C9A227',
  }),
  make({
    id: 'motogp',
    cylinders: 4, drive: 0.35, formant: 520, name: 'MotoGP', category: 'Sport et Compétition',
    character: 'Prototypy : hurlement démentiel à 18 000 tr/min, ultra agressif.',
    idleRpm: 3500, maxRpm: 18000, revRate: 98, decelRate: 82,
    baseFreq: 235, harmonics: 0.42, rumble: 0.18, roughness: 0.3, crackle: 0.5, gears: 6, color: '#D05A2E', glyph: 'motorbike',
  }),

  // ============ AUTRES ============
  make({
    id: 'wankel',
    cylinders: 2, drive: 0.25, formant: 380, name: 'Rotatif Wankel', category: 'Autres',
    character: 'RX-7 : timbre soyeux et unique, monte en flèche avec un cri de turbine.',
    idleRpm: 900, maxRpm: 9000, revRate: 80, decelRate: 58,
    baseFreq: 115, harmonics: 0.45, rumble: 0.3, roughness: 0.2, turbo: 0.55, crackle: 0.5, gears: 5, glyph: 'rotary', color: '#7AB8E0',
  }),
  make({
    id: 'two-stroke',
    cylinders: 1, drive: 0.3, formant: 500, name: '2 temps', category: 'Autres',
    character: 'Son de tronçonneuse hurlante : cri aigu et métique, très caractéristique.',
    idleRpm: 1500, maxRpm: 12500, revRate: 88, decelRate: 72,
    baseFreq: 170, harmonics: 0.4, rumble: 0.1, roughness: 0.55, crackle: 0.4, gears: 6, color: '#59C26A',
  }),
  make({
    id: 'four-stroke',
    cylinders: 4, drive: 0.35, formant: 240, name: '4 temps', category: 'Autres',
    character: 'Quatre temps polyvalent : son charnu, équilibré et honnête.',
    idleRpm: 900, maxRpm: 7500, revRate: 60, decelRate: 42,
    baseFreq: 80, harmonics: 0.55, rumble: 0.5, roughness: 0.35, crackle: 0.25, gears: 5, color: '#8E97A8',
  }),
  make({
    id: 'diesel-sport',
    cylinders: 6, drive: 0.6, formant: 120, name: 'Diesel sportif', category: 'Autres',
    character: 'Biturbo diesel : cliquetis caractéristique et couple massif, siffle en haut.',
    idleRpm: 650, maxRpm: 4800, revRate: 40, decelRate: 28,
    baseFreq: 48, harmonics: 0.72, rumble: 0.85, roughness: 0.7, turbo: 0.8, crackle: 0.15, gears: 8, color: '#6E7787',
  }),
  make({
    id: 'turbo',
    cylinders: 4, drive: 0.4, formant: 230, name: 'Turbo', category: 'Autres',
    character: 'Sifflement de turbo avec blow-off distinct à chaque relâchement.',
    idleRpm: 850, maxRpm: 7200, revRate: 62, decelRate: 45,
    baseFreq: 78, harmonics: 0.58, rumble: 0.48, roughness: 0.32, turbo: 1.0, crackle: 0.35, gears: 6, color: '#4A90D9',
  }),
  make({
    id: 'biturbo',
    cylinders: 6, drive: 0.45, formant: 220, name: 'Biturbo', category: 'Autres',
    character: 'Double turbo : double sifflement, poussée sonore continue.',
    idleRpm: 800, maxRpm: 7400, revRate: 64, decelRate: 46,
    baseFreq: 76, harmonics: 0.6, rumble: 0.52, roughness: 0.32, turbo: 0.95, crackle: 0.4, gears: 6, color: '#4A90D9',
  }),
  make({
    id: 'supercharger',
    cylinders: 8, drive: 0.55, formant: 180, name: 'Compresseur', category: 'Autres',
    character: 'Hurlement mécanique de compresseur, monte linéairement avec le régime.',
    idleRpm: 750, maxRpm: 6800, revRate: 58, decelRate: 40,
    baseFreq: 66, harmonics: 0.65, rumble: 0.7, roughness: 0.42, turbo: 0.7, crackle: 0.3, gears: 6, color: '#8B3A2E',
  }),
  make({
    id: 'electric',
    cylinders: 0, drive: 0.0, formant: 800, name: 'Moteur électrique sportif', category: 'Autres',
    color: '#34C77B', glyph: 'electric',
    character: 'Sifflement électronique montant, futuriste, avec contre-réaction aiguë.',
    idleRpm: 0, maxRpm: 15000, revRate: 110, decelRate: 70,
    baseFreq: 220, harmonics: 0.15, rumble: 0.05, roughness: 0.05, crackle: 0, gears: 1,
  }),
];

export const CATEGORIES: import('@/types/engine').EngineCategory[] = [
  'Supercars', 'Motos', 'Muscle Cars', 'Sport et Compétition', 'Autres',
];

export function getEngineById(id: string): EngineSpec | undefined {
  return ENGINES.find((e) => e.id === id);
}
