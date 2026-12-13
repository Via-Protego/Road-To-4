export interface StickerDefinition {
  id: string;
  name: string;
  unlockRule: string;
  spokenDescription: string;
  accentColor: string;
  /** Star price to buy in the Sticker Reward Shop */
  starCost: number;
  /** True if exclusively unlocked by spending Stars in the Sticker Shop */
  shopExclusive?: boolean;
}

export interface StickerScene {
  id: string;
  name: string;
  imagePath: string;
  imageAlt: string;
}

export interface PlacedSticker {
  instanceId: string;
  stickerId: string;
  sceneId: string;
  /** Percentage coordinates (0–100) so stickers stay aligned across iPad portrait/landscape and phone screens */
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

export const STICKER_SCENES: StickerScene[] = [
  {
    id: 'meadow',
    name: 'Road to 4s Meadow',
    imagePath: '/src/assets/images/hero_road_to_4s_1797020248021.jpg',
    imageAlt: 'Sunlit stepping-stone meadow path leading toward a golden arch',
  },
  {
    id: 'pond',
    name: 'Sunny Frog Pond',
    imagePath: '/src/assets/images/story_frog_pond_1797020248046.jpg',
    imageAlt: 'Sparkling pond with lily pads and reeds',
  },
  {
    id: 'camp',
    name: 'Backyard Tent Camp',
    imagePath: '/src/assets/images/story_camp_strap_1797020248930.jpg',
    imageAlt: 'Cozy backyard tent surrounded by wildflowers and butterflies',
  },
  {
    id: 'cove',
    name: 'Blue Ship Cove',
    imagePath: '/src/assets/images/story_shell_shore_1797020248156.jpg',
    imageAlt: 'Sandy beach cove with turquoise waves and shells',
  },
];

export const STICKER_CATALOG: StickerDefinition[] = [
  {
    id: 'golden-four',
    name: 'Golden 4 Badge',
    unlockRule: 'Welcome gift for starting Road to 4s!',
    spokenDescription: 'Golden 4 Badge! A shiny badge for aiming high.',
    accentColor: '#F59E0B',
    starCost: 0,
  },
  {
    id: 'happy-star',
    name: 'Super Star',
    unlockRule: 'Welcome gift for your sticker book!',
    spokenDescription: 'Super Star sticker! Keep shining bright.',
    accentColor: '#2563EB',
    starCost: 0,
  },
  {
    id: 'calm-cloud',
    name: 'Calm Breath Cloud',
    unlockRule: 'Starter gift or complete a 10s Calm Reset',
    spokenDescription: 'Calm Breath Cloud! Remember to breathe in, hold, and breathe out.',
    accentColor: '#0D9488',
    starCost: 0,
  },
  {
    id: 'music-bird',
    name: 'Singing Bluebird',
    unlockRule: 'Sticker Shop reward · 3 Stars',
    spokenDescription: 'Singing Bluebird! A cheerful little bird for your sunny scene.',
    accentColor: '#0284C7',
    starCost: 3,
    shopExclusive: true,
  },
  {
    id: 'cozy-tent',
    name: 'Adventure Tent',
    unlockRule: 'Sticker Shop reward · 4 Stars',
    spokenDescription: 'Adventure Tent! Ready for a fun backyard campout.',
    accentColor: '#EA580C',
    starCost: 4,
    shopExclusive: true,
  },
  {
    id: 'happy-unicorn',
    name: 'Starry Unicorn',
    unlockRule: 'Sticker Shop reward · 5 Stars',
    spokenDescription: 'Starry Unicorn! Magical sparkles for a Level 4 thinker.',
    accentColor: '#A855F7',
    starCost: 5,
    shopExclusive: true,
  },
  {
    id: 'friendly-dino',
    name: 'Reading Dino',
    unlockRule: 'Sticker Shop reward · 6 Stars',
    spokenDescription: 'Reading Dino! This friendly dinosaur loves decodable stories.',
    accentColor: '#16A34A',
    starCost: 6,
    shopExclusive: true,
  },
  {
    id: 'number-rocket',
    name: 'Math Rocket',
    unlockRule: 'Solve 1 Missing-Number equation (or 4 Stars)',
    spokenDescription: 'Math Rocket! Earned by solving missing-number equations.',
    accentColor: '#2563EB',
    starCost: 4,
  },
  {
    id: 'balance-owl',
    name: 'Balance Scale Owl',
    unlockRule: 'Solve 1 Equal Sign Balance puzzle (or 4 Stars)',
    spokenDescription: 'Balance Scale Owl! Earned by balancing both sides of the equal sign.',
    accentColor: '#059669',
    starCost: 4,
  },
  {
    id: 'pond-frog',
    name: 'Leaping Frog',
    unlockRule: 'Practice Tap-to-Blend words (or 4 Stars)',
    spokenDescription: 'Leaping Frog! Earned by blending consonant sounds.',
    accentColor: '#16A34A',
    starCost: 4,
  },
  {
    id: 'magic-pencil',
    name: 'Sentence Pencil',
    unlockRule: 'Build an expanded sentence (or 5 Stars)',
    spokenDescription: 'Sentence Pencil! Earned for writing a super complete sentence.',
    accentColor: '#D97706',
    starCost: 5,
  },
  {
    id: 'story-bookworm',
    name: 'Story Explorer',
    unlockRule: 'Answer Story Chat questions (or 5 Stars)',
    spokenDescription: 'Story Explorer! Earned by reading a decodable story.',
    accentColor: '#7C3AED',
    starCost: 5,
  },
  {
    id: 'sunny-heart',
    name: 'Kind Heart Sun',
    unlockRule: 'Check off 2 Daily Habits (or 5 Stars)',
    spokenDescription: 'Kind Heart Sun! Earned for respectful and calm daily habits.',
    accentColor: '#E11D48',
    starCost: 5,
  },
  {
    id: 'streak-flame',
    name: '3-Day Spark Trophy',
    unlockRule: 'Reach a 3-day streak (or 6 Stars)',
    spokenDescription: '3-Day Spark Trophy! Earned for three awesome days in a row.',
    accentColor: '#EA580C',
    starCost: 6,
  },
  {
    id: 'rainbow-crown',
    name: 'Rainbow Crown',
    unlockRule: 'Earn 20 total stars (or 7 Stars)',
    spokenDescription: 'Rainbow Crown! Earned for collecting twenty shining stars.',
    accentColor: '#0284C7',
    starCost: 7,
  },
  {
    id: 'seashell-gem',
    name: 'Treasure Shell',
    unlockRule: 'Earn 30 total stars (or 8 Stars)',
    spokenDescription: 'Treasure Shell! Earned for collecting thirty super stars.',
    accentColor: '#0D9488',
    starCost: 8,
  },
];
