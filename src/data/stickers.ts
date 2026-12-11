export interface StickerDefinition {
  id: string;
  name: string;
  unlockRule: string;
  spokenDescription: string;
  accentColor: string;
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
  },
  {
    id: 'happy-star',
    name: 'Super Star',
    unlockRule: 'Welcome gift for your sticker book!',
    spokenDescription: 'Super Star sticker! Keep shining bright.',
    accentColor: '#2563EB',
  },
  {
    id: 'calm-cloud',
    name: 'Calm Breath Cloud',
    unlockRule: 'Complete a 10-Second Calm Reset (or starter gift!)',
    spokenDescription: 'Calm Breath Cloud! Remember to breathe in, hold, and breathe out.',
    accentColor: '#0D9488',
  },
  {
    id: 'number-rocket',
    name: 'Math Rocket',
    unlockRule: 'Solve 1 Missing-Number math equation',
    spokenDescription: 'Math Rocket! Earned by solving missing-number equations.',
    accentColor: '#2563EB',
  },
  {
    id: 'balance-owl',
    name: 'Balance Scale Owl',
    unlockRule: 'Solve 1 Equal Sign Balance puzzle',
    spokenDescription: 'Balance Scale Owl! Earned by balancing both sides of the equal sign.',
    accentColor: '#059669',
  },
  {
    id: 'pond-frog',
    name: 'Leaping Frog',
    unlockRule: 'Practice Tap-to-Blend reading words',
    spokenDescription: 'Leaping Frog! Earned by blending consonant sounds.',
    accentColor: '#16A34A',
  },
  {
    id: 'magic-pencil',
    name: 'Sentence Pencil',
    unlockRule: 'Build an expanded sentence in Reading',
    spokenDescription: 'Sentence Pencil! Earned for writing a super complete sentence.',
    accentColor: '#D97706',
  },
  {
    id: 'story-bookworm',
    name: 'Story Explorer',
    unlockRule: 'Answer Story Chat questions',
    spokenDescription: 'Story Explorer! Earned by reading a decodable story.',
    accentColor: '#7C3AED',
  },
  {
    id: 'sunny-heart',
    name: 'Kind Heart Sun',
    unlockRule: 'Check off 2 Daily Habits today',
    spokenDescription: 'Kind Heart Sun! Earned for respectful and calm daily habits.',
    accentColor: '#E11D48',
  },
  {
    id: 'streak-flame',
    name: '3-Day Spark Trophy',
    unlockRule: 'Reach a 3-day mission streak',
    spokenDescription: '3-Day Spark Trophy! Earned for three awesome days in a row.',
    accentColor: '#EA580C',
  },
  {
    id: 'rainbow-crown',
    name: 'Rainbow Crown',
    unlockRule: 'Earn 20 total stars across missions',
    spokenDescription: 'Rainbow Crown! Earned for collecting twenty shining stars.',
    accentColor: '#0284C7',
  },
  {
    id: 'seashell-gem',
    name: 'Treasure Shell',
    unlockRule: 'Earn 30 total stars across missions',
    spokenDescription: 'Treasure Shell! Earned for collecting thirty super stars.',
    accentColor: '#0D9488',
  },
];
