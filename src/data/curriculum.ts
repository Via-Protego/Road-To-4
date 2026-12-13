export type RubricLevel = 2 | 3 | 4;

export type AppTab = 'home' | 'math' | 'reading' | 'habits' | 'stickers';

export interface SkillItem {
  id: string;
  title: string;
  category: 'strength' | 'mission';
  defaultLevel: RubricLevel;
  summary: string;
  targetTab?: AppTab;
  targetActivity?: string;
}

export const INITIAL_SKILLS: SkillItem[] = [
  // Mastered Strengths (Level 4 Gold Badges)
  {
    id: 'two-syllable',
    title: 'Two-Syllable Decoding',
    category: 'strength',
    defaultLevel: 4,
    summary: 'Breaks big words into clear chunks and reads smoothly.',
  },
  {
    id: 'vowels',
    title: 'Long vs. Short Vowels',
    category: 'strength',
    defaultLevel: 4,
    summary: 'Spots silent-e and tells long and short vowel sounds apart.',
  },
  {
    id: 'verbs',
    title: 'Past, Present & Future Verbs',
    category: 'strength',
    defaultLevel: 4,
    summary: 'Uses action words that match when things happen.',
  },
  {
    id: 'sentences',
    title: 'Complete Sentences',
    category: 'strength',
    defaultLevel: 4,
    summary: 'Writes clear thoughts with a who and an action.',
  },
  {
    id: 'cap-punct',
    title: 'Capitalization & Punctuation',
    category: 'strength',
    defaultLevel: 4,
    summary: 'Starts strong with a capital letter and ends with ., !, or ?.',
  },
  {
    id: 'spelling',
    title: 'Conventional Spelling',
    category: 'strength',
    defaultLevel: 4,
    summary: 'Spells everyday 1st-grade words accurately.',
  },

  // Priority Level-Up Missions
  {
    id: 'math-unknowns',
    title: 'Unknowns in Addition & Subtraction',
    category: 'mission',
    defaultLevel: 2,
    summary: 'Find the missing number in any spot within 20 using blocks and number lines.',
    targetTab: 'math',
    targetActivity: 'missing',
  },
  {
    id: 'math-balance',
    title: 'Equal Sign Balance',
    category: 'mission',
    defaultLevel: 2,
    summary: 'Check if both sides of the equal sign have the exact same value, and fix uneven scales.',
    targetTab: 'math',
    targetActivity: 'balance',
  },
  {
    id: 'reading-blends',
    title: 'Consonant Blends & Sentence Expansion',
    category: 'mission',
    defaultLevel: 3,
    summary: 'Blend tricky consonant clusters smoothly and stretch sentences with detail words.',
    targetTab: 'reading',
    targetActivity: 'blends',
  },
  {
    id: 'daily-habits',
    title: 'Daily Habits & Prayer Check-In',
    category: 'mission',
    defaultLevel: 2,
    summary: 'Build calm self-control, morning readiness, respectful choices, and evening prayer.',
    targetTab: 'habits',
    targetActivity: 'checkin',
  },
];

// ============================================================================
// MATH MISSION DATA
// ============================================================================

export type StrategyBadge =
  | 'Use Addition to Subtract'
  | 'Count On'
  | 'Make 10'
  | 'Fact Family';

export const STRATEGY_BADGES: { label: StrategyBadge; tip: string }[] = [
  { label: 'Use Addition to Subtract', tip: 'Think: what plus the part equals the whole?' },
  { label: 'Count On', tip: 'Start at the known number and hop up to the total.' },
  { label: 'Make 10', tip: 'Jump to 10 first, then add the leftover ones!' },
  { label: 'Fact Family', tip: 'Use the 3 related numbers in an addition/subtraction triangle.' },
];

export interface MissingNumberProblem {
  id: string;
  /** Display parts: null represents the missing blank */
  leftA: number | null;
  op: '+' | '-';
  leftB: number | null;
  rightResult: number | null;
  /** If true, renders as "__ = 15 - 7" (unknown on left of =) */
  resultOnLeft?: boolean;
  answer: number;
  whole: number;
  partA: number;
  partB: number;
  unknownPart: 'partA' | 'partB' | 'whole';
  choices: number[];
  spokenPrompt: string;
  hint: string;
}

export const MISSING_NUMBER_PROBLEMS: MissingNumberProblem[] = [
  {
    id: 'mn-1',
    leftA: 11,
    op: '+',
    leftB: null,
    rightResult: 15,
    answer: 4,
    whole: 15,
    partA: 11,
    partB: 4,
    unknownPart: 'partB',
    choices: [3, 4, 5, 6],
    spokenPrompt: '11 plus what number equals 15?',
    hint: 'Start at 11 on the number line and count hops up to 15.',
  },
  {
    id: 'mn-2',
    leftA: null,
    op: '+',
    leftB: 7,
    rightResult: 16,
    answer: 9,
    whole: 16,
    partA: 9,
    partB: 7,
    unknownPart: 'partA',
    choices: [7, 8, 9, 10],
    spokenPrompt: 'What number plus 7 equals 16?',
    hint: 'Make 10 from 7 by adding 3, then add 6 more to reach 16!',
  },
  {
    id: 'mn-3',
    leftA: 15,
    op: '-',
    leftB: null,
    rightResult: 8,
    answer: 7,
    whole: 15,
    partA: 8,
    partB: 7,
    unknownPart: 'partB',
    choices: [6, 7, 8, 9],
    spokenPrompt: '15 minus what number equals 8?',
    hint: 'Use addition to subtract: 8 plus how many hops reaches 15?',
  },
  {
    id: 'mn-4',
    leftA: 14,
    op: '-',
    leftB: null,
    rightResult: 6,
    answer: 8,
    whole: 14,
    partA: 6,
    partB: 8,
    unknownPart: 'partB',
    choices: [6, 7, 8, 9],
    spokenPrompt: '14 minus what number equals 6?',
    hint: 'Start at 6: add 4 to make 10, then add 4 more to get 14!',
  },
  {
    id: 'mn-5',
    leftA: 15,
    op: '-',
    leftB: 7,
    rightResult: null,
    resultOnLeft: true,
    answer: 8,
    whole: 15,
    partA: 7,
    partB: 8,
    unknownPart: 'partB',
    choices: [6, 7, 8, 9],
    spokenPrompt: 'What number equals 15 minus 7?',
    hint: 'Think of the fact family for 7, 8, and 15! 7 plus 8 is 15.',
  },
  {
    id: 'mn-6',
    leftA: 8,
    op: '+',
    leftB: null,
    rightResult: 14,
    answer: 6,
    whole: 14,
    partA: 8,
    partB: 6,
    unknownPart: 'partB',
    choices: [5, 6, 7, 8],
    spokenPrompt: '8 plus what number equals 14?',
    hint: '8 plus 2 makes 10, then 4 more makes 14. 2 plus 4 is 6!',
  },
  {
    id: 'mn-7',
    leftA: null,
    op: '+',
    leftB: 6,
    rightResult: 13,
    answer: 7,
    whole: 13,
    partA: 7,
    partB: 6,
    unknownPart: 'partA',
    choices: [5, 6, 7, 8],
    spokenPrompt: 'What number plus 6 equals 13?',
    hint: 'Start at 6 and hop up to 13 on the number line.',
  },
  {
    id: 'mn-8',
    leftA: 17,
    op: '-',
    leftB: null,
    rightResult: 9,
    answer: 8,
    whole: 17,
    partA: 9,
    partB: 8,
    unknownPart: 'partB',
    choices: [7, 8, 9, 10],
    spokenPrompt: '17 minus what number equals 9?',
    hint: '9 plus 1 makes 10, then 7 more makes 17!',
  },
  {
    id: 'mn-9',
    leftA: 9,
    op: '+',
    leftB: 5,
    rightResult: null,
    resultOnLeft: true,
    answer: 14,
    whole: 14,
    partA: 9,
    partB: 5,
    unknownPart: 'whole',
    choices: [12, 13, 14, 15],
    spokenPrompt: 'What number equals 9 plus 5?',
    hint: 'Give 1 from the 5 to the 9 to make 10, plus 4 left over!',
  },
  {
    id: 'mn-10',
    leftA: 13,
    op: '-',
    leftB: null,
    rightResult: 5,
    answer: 8,
    whole: 13,
    partA: 5,
    partB: 8,
    unknownPart: 'partB',
    choices: [6, 7, 8, 9],
    spokenPrompt: '13 minus what number equals 5?',
    hint: 'Count on from 5 to 10 (that is 5), plus 3 more to 13!',
  },
];

export interface BalancePuzzle {
  id: string;
  leftA: number;
  leftOp: '+' | '-';
  leftB: number;
  rightA: number;
  rightOp: '+' | '-';
  rightB: number;
  isBalanced: boolean;
  /** When false, replacing rightB with fixAnswer balances the equation */
  fixAnswer?: number;
  fixChoices?: number[];
  spokenEquation: string;
}

export const BALANCE_PUZZLES: BalancePuzzle[] = [
  {
    id: 'bal-1',
    leftA: 11,
    leftOp: '+',
    leftB: 4,
    rightA: 15,
    rightOp: '+',
    rightB: 0,
    isBalanced: true,
    spokenEquation: '11 plus 4 equals 15 plus 0. Are both sides equal?',
  },
  {
    id: 'bal-2',
    leftA: 15,
    leftOp: '-',
    leftB: 7,
    rightA: 4,
    rightOp: '+',
    rightB: 4,
    isBalanced: true,
    spokenEquation: '15 minus 7 equals 4 plus 4. Are both sides equal?',
  },
  {
    id: 'bal-3',
    leftA: 9,
    leftOp: '+',
    leftB: 5,
    rightA: 10,
    rightOp: '+',
    rightB: 3,
    isBalanced: false,
    fixAnswer: 4,
    fixChoices: [2, 4, 5, 6],
    spokenEquation: '9 plus 5 equals 10 plus 3. Are both sides equal?',
  },
  {
    id: 'bal-4',
    leftA: 12,
    leftOp: '-',
    leftB: 5,
    rightA: 3,
    rightOp: '+',
    rightB: 4,
    isBalanced: true,
    spokenEquation: '12 minus 5 equals 3 plus 4. Are both sides equal?',
  },
  {
    id: 'bal-5',
    leftA: 8,
    leftOp: '+',
    leftB: 6,
    rightA: 9,
    rightOp: '+',
    rightB: 4,
    isBalanced: false,
    fixAnswer: 5,
    fixChoices: [3, 5, 6, 7],
    spokenEquation: '8 plus 6 equals 9 plus 4. Are both sides equal?',
  },
  {
    id: 'bal-6',
    leftA: 16,
    leftOp: '-',
    leftB: 8,
    rightA: 5,
    rightOp: '+',
    rightB: 3,
    isBalanced: true,
    spokenEquation: '16 minus 8 equals 5 plus 3. Are both sides equal?',
  },
  {
    id: 'bal-7',
    leftA: 7,
    leftOp: '+',
    leftB: 6,
    rightA: 10,
    rightOp: '+',
    rightB: 4,
    isBalanced: false,
    fixAnswer: 3,
    fixChoices: [2, 3, 5, 6],
    spokenEquation: '7 plus 6 equals 10 plus 4. Are both sides equal?',
  },
  {
    id: 'bal-8',
    leftA: 14,
    leftOp: '-',
    leftB: 6,
    rightA: 9,
    rightOp: '-',
    rightB: 2,
    isBalanced: false,
    fixAnswer: 1,
    fixChoices: [1, 3, 4, 5],
    spokenEquation: '14 minus 6 equals 9 minus 2. Are both sides equal?',
  },
];

// ============================================================================
// READING & SPELLING MISSION DATA
// ============================================================================

export const DEFAULT_SPELLING_WORDS: string[] = [
  'grin',
  'spin',
  'frog',
  'split',
  'strap',
  'scrub',
  'ship',
  'chin',
  'them',
  'when',
  'cake',
  'bike',
];

export interface PhonemeTile {
  display: string;
  spoken?: string;
  kind: 'blend' | 'digraph' | 'vowel' | 'silent-e' | 'consonant';
}

const THREE_LETTER_BLENDS = ['scr', 'str', 'spl', 'spr', 'shr', 'thr'];
const TWO_LETTER_BLENDS = [
  'gr', 'sp', 'fr', 'br', 'cr', 'dr', 'tr', 'pl', 'cl', 'bl', 'fl', 'gl', 'sl',
  'sk', 'sm', 'sn', 'st', 'sw', 'pr', 'tw',
];
const DIGRAPHS = ['sh', 'ch', 'th', 'wh', 'ck', 'ng', 'ph'];
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u']);

/**
 * Automatically segments any 1st-grade word into phonics tiles (blends, digraphs, silent-e, vowels).
 */
export function parseWordToTiles(rawWord: string): {
  word: string;
  categoryLabel: string;
  tiles: PhonemeTile[];
} {
  const word = rawWord.trim().toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return { word: '', categoryLabel: 'Word', tiles: [] };

  const tiles: PhonemeTile[] = [];
  let hasBlend = false;
  let hasDigraph = false;
  let hasSilentE = false;

  // Detect CVCe / CCVCe silent-e ending
  const isSilentE =
    word.length >= 4 &&
    word.endsWith('e') &&
    !VOWELS.has(word[word.length - 2]) &&
    VOWELS.has(word[word.length - 3]);

  const stopIndex = isSilentE ? word.length - 3 : word.length;
  let i = 0;

  while (i < stopIndex) {
    const rem3 = word.slice(i, i + 3);
    const rem2 = word.slice(i, i + 2);

    if (i === 0 && THREE_LETTER_BLENDS.includes(rem3) && i + 3 <= stopIndex) {
      tiles.push({ display: rem3, kind: 'blend' });
      hasBlend = true;
      i += 3;
    } else if (DIGRAPHS.includes(rem2) && i + 2 <= stopIndex) {
      tiles.push({ display: rem2, kind: 'digraph' });
      hasDigraph = true;
      i += 2;
    } else if (TWO_LETTER_BLENDS.includes(rem2) && i + 2 <= stopIndex) {
      tiles.push({ display: rem2, kind: 'blend' });
      hasBlend = true;
      i += 2;
    } else {
      const ch = word[i];
      tiles.push({ display: ch, kind: VOWELS.has(ch) ? 'vowel' : 'consonant' });
      i += 1;
    }
  }

  if (isSilentE) {
    hasSilentE = true;
    const longVowel = word[word.length - 3];
    const middleConsonant = word[word.length - 2];
    const longSpokenMap: Record<string, string> = {
      a: 'ay',
      e: 'ee',
      i: 'eye',
      o: 'oh',
      u: 'you',
    };
    tiles.push({
      display: longVowel,
      spoken: longSpokenMap[longVowel] || longVowel,
      kind: 'vowel',
    });
    tiles.push({ display: middleConsonant, kind: 'consonant' });
    tiles.push({ display: 'e', spoken: 'silent e makes the vowel say its name', kind: 'silent-e' });
  }

  let categoryLabel = 'Phonics Word';
  if (hasSilentE && hasBlend) categoryLabel = 'Blend + Silent-e';
  else if (hasSilentE && hasDigraph) categoryLabel = 'Digraph + Silent-e';
  else if (hasSilentE) categoryLabel = 'Silent-e Long Vowel';
  else if (hasBlend) categoryLabel = 'Consonant Blend';
  else if (hasDigraph) categoryLabel = 'Digraph Sound';

  return { word, categoryLabel, tiles };
}

export interface SentenceChip {
  id: string;
  text: string;
  role: 'starter' | 'subject' | 'verb' | 'conjunction' | 'adjective' | 'preposition' | 'detail';
}

export interface SentenceChallenge {
  id: string;
  starterWord: string;
  prompt: string;
  chips: SentenceChip[];
  /** Acceptable ordered chip text patterns or structural check hints */
  exampleSentence: string;
}

export const SENTENCE_CHALLENGES: SentenceChallenge[] = [
  {
    id: 'sent-1',
    starterWord: 'frog',
    prompt: 'Build an expanded sentence about the frog using a describing word and "because"!',
    exampleSentence: 'The green frog jumped on the log because it was sunny.',
    chips: [
      { id: 'c1', text: 'the', role: 'subject' },
      { id: 'c2', text: 'green', role: 'adjective' },
      { id: 'c3', text: 'frog', role: 'starter' },
      { id: 'c4', text: 'jumped', role: 'verb' },
      { id: 'c5', text: 'on', role: 'preposition' },
      { id: 'c6', text: 'the log', role: 'detail' },
      { id: 'c7', text: 'because', role: 'conjunction' },
      { id: 'c8', text: 'it was sunny', role: 'detail' },
    ],
  },
  {
    id: 'sent-2',
    starterWord: 'grin',
    prompt: 'Stretch a sentence with "grin" using a describing word and "but"!',
    exampleSentence: 'The pup had a big grin but its paws were wet.',
    chips: [
      { id: 'c1', text: 'the pup', role: 'subject' },
      { id: 'c2', text: 'had', role: 'verb' },
      { id: 'c3', text: 'a big', role: 'adjective' },
      { id: 'c4', text: 'grin', role: 'starter' },
      { id: 'c5', text: 'but', role: 'conjunction' },
      { id: 'c6', text: 'its paws', role: 'detail' },
      { id: 'c7', text: 'were wet', role: 'detail' },
    ],
  },
  {
    id: 'sent-3',
    starterWord: 'strap',
    prompt: 'Build a detailed sentence with "strap" using a place word ("in") and "or"!',
    exampleSentence: 'Pack the bright yellow strap in the bag or by the tent.',
    chips: [
      { id: 'c1', text: 'pack', role: 'verb' },
      { id: 'c2', text: 'the bright', role: 'adjective' },
      { id: 'c3', text: 'strap', role: 'starter' },
      { id: 'c4', text: 'in', role: 'preposition' },
      { id: 'c5', text: 'the bag', role: 'detail' },
      { id: 'c6', text: 'or', role: 'conjunction' },
      { id: 'c7', text: 'by', role: 'preposition' },
      { id: 'c8', text: 'the tent', role: 'detail' },
    ],
  },
  {
    id: 'sent-4',
    starterWord: 'scrub',
    prompt: 'Write a great sentence with "scrub" using "near" and "because"!',
    exampleSentence: 'We scrub the shiny blue pail near the pond because it has mud.',
    chips: [
      { id: 'c1', text: 'we', role: 'subject' },
      { id: 'c2', text: 'scrub', role: 'starter' },
      { id: 'c3', text: 'the shiny', role: 'adjective' },
      { id: 'c4', text: 'pail', role: 'detail' },
      { id: 'c5', text: 'near', role: 'preposition' },
      { id: 'c6', text: 'the pond', role: 'detail' },
      { id: 'c7', text: 'because', role: 'conjunction' },
      { id: 'c8', text: 'it has mud', role: 'detail' },
    ],
  },
];

export interface StoryQuestion {
  id: string;
  type: 'Literal Detail' | 'Why / How Inference' | 'Character Feelings';
  question: string;
  choices: string[];
  correctIndex: number;
  feedback: string;
}

export interface DecodableStory {
  id: string;
  title: string;
  imagePath: string;
  imageAlt: string;
  focusWords: string[];
  sentences: string[];
  questions: StoryQuestion[];
  isAiGenerated?: boolean;
}

export const DECODABLE_STORIES: DecodableStory[] = [
  {
    id: 'story-frog',
    title: 'The Glad Frog at the Pond',
    imagePath: '/src/assets/images/story_frog_pond_1797020248046.jpg',
    imageAlt: 'A smiling green frog leaping from a lily pad by a sunny pond',
    focusWords: ['frog', 'grin', 'spin', 'split', 'scrub'],
    sentences: [
      'A small green frog sat on a flat pad by the pond.',
      'He had a big grin when the warm sun came up.',
      'The frog did a quick spin and leaped with a loud splash!',
      'A round stem split right in two, so he swam to the smooth rocks.',
      'He used cool pond drops to scrub his muddy webbed toes.',
      'Then he saw a little bug buzz past the tall reeds.',
      'The frog smiled wide because the sunny pond was the best spot to play.',
    ],
    questions: [
      {
        id: 'sq-1-1',
        type: 'Literal Detail',
        question: 'What did the frog use to scrub his muddy toes?',
        choices: ['Cool pond drops', 'A fuzzy leaf', 'Warm sand'],
        correctIndex: 0,
        feedback: 'Spot on! The story says he used cool pond drops to scrub his muddy webbed toes.',
      },
      {
        id: 'sq-1-2',
        type: 'Why / How Inference',
        question: 'Why did the frog swim over to the smooth rocks?',
        choices: [
          'Because it started to snow',
          'Because the stem on his lily pad split in two',
          'Because he wanted to take a nap indoors',
        ],
        correctIndex: 1,
        feedback: 'Awesome thinking! When the stem split in two, he needed a sturdy spot, so he swam to the rocks.',
      },
      {
        id: 'sq-1-3',
        type: 'Character Feelings',
        question: 'How did the frog feel at the sunny pond?',
        choices: ['Joyful and playful', 'Sleepy and bored', 'Grumpy and upset'],
        correctIndex: 0,
        feedback: 'You read his feelings like a Level 4 reader! His big grin, spin, and wide smile show he felt joyful.',
      },
    ],
  },
  {
    id: 'story-camp',
    title: 'The Yellow Pack Strap',
    imagePath: '/src/assets/images/story_camp_strap_1797020248930.jpg',
    imageAlt: 'A backyard tent with a bright yellow backpack, picnic basket, and butterflies',
    focusWords: ['strap', 'split', 'grin', 'when', 'them'],
    sentences: [
      'Two friends set up a bright tent on the soft grass.',
      'They packed crisp snacks in a yellow bag with a thick strap.',
      'When they lifted the heavy bag, the clasp came loose!',
      'They did not rush or frown, because they took a calm breath first.',
      'Together they clipped the strap tight and checked both sides.',
      'Then they split a sweet red apple inside the cozy shade of the tent.',
      'Three bright butterflies danced past them with a cheerful flutter.',
    ],
    questions: [
      {
        id: 'sq-2-1',
        type: 'Literal Detail',
        question: 'What snack did the two friends split inside the tent?',
        choices: ['A sweet red apple', 'Warm toast', 'A cup of grapes'],
        correctIndex: 0,
        feedback: 'Great detail spotting! They split a sweet red apple inside the tent.',
      },
      {
        id: 'sq-2-2',
        type: 'Why / How Inference',
        question: 'How were the friends able to fix the loose strap without getting upset?',
        choices: [
          'They hid the bag behind a bush',
          'They took a calm breath first and worked together',
          'They waited until the next morning',
        ],
        correctIndex: 1,
        feedback: 'Yes! Pausing for a calm breath helped them think clearly and clip the strap together.',
      },
      {
        id: 'sq-2-3',
        type: 'Character Feelings',
        question: 'How did the friends feel after fixing the strap and sharing their snack?',
        choices: ['Proud and happy', 'Scared of butterflies', 'Frustrated and tired'],
        correctIndex: 0,
        feedback: 'Wonderful inference! Working together calmly left them feeling proud and happy.',
      },
    ],
  },
  {
    id: 'story-shore',
    title: 'Shells by the Blue Ship Cove',
    imagePath: '/src/assets/images/story_shell_shore_1797020248156.jpg',
    imageAlt: 'A sunny sandy beach cove with striped shells, a blue bucket, and a friendly seagull',
    focusWords: ['ship', 'chin', 'scrub', 'spin', 'whale'],
    sentences: [
      'A white gull sat on smooth wood near the sandy shore.',
      'Far out on the turquoise waves, a tiny sailboat looked like a ship.',
      'Down in the sand sat striped shells with swirls that seemed to spin.',
      'A young explorer held a pink shell right up to her chin to listen.',
      'She used clear seawater to scrub the grit off each pretty shell.',
      'When she placed them in her blue pail, the gull gave a friendly chirp.',
      'She smiled and waved, wondering if a friendly whale lived far out at sea.',
    ],
    questions: [
      {
        id: 'sq-3-1',
        type: 'Literal Detail',
        question: 'Where did the young explorer put the clean striped shells?',
        choices: ['In her blue pail', 'On a wooden bench', 'Inside a red shoe'],
        correctIndex: 0,
        feedback: 'Nice reading! She placed the clean shells inside her blue pail.',
      },
      {
        id: 'sq-3-2',
        type: 'Why / How Inference',
        question: 'Why did she rinse the shells with clear seawater?',
        choices: [
          'To make the sand deeper',
          'To scrub the grit off so the shells looked shiny and clean',
          'To feed the seagull',
        ],
        correctIndex: 1,
        feedback: 'Clever inference! Scrubbing off the sandy grit made the shell patterns bright and clean.',
      },
      {
        id: 'sq-3-3',
        type: 'Character Feelings',
        question: 'How did the explorer feel as she listened to the shell and waved at the sea?',
        choices: ['Curious and delighted', 'Mad about the waves', 'Worried and lonely'],
        correctIndex: 0,
        feedback: 'You nailed it! Listening closely, smiling, and wondering about whales show she felt curious and delighted.',
      },
    ],
  },
];

// ============================================================================
// HABITS, STREAK MILESTONES & LORD'S PRAYER DATA
// ============================================================================

export interface DailyHabitItem {
  id: string;
  title: string;
  kidPrompt: string;
  encouragement: string;
  spokenText: string;
}

export const DAILY_HABITS: DailyHabitItem[] = [
  {
    id: 'morning-launch',
    title: 'On-Time Morning Launch',
    kidPrompt: 'Got dressed, ate breakfast, and packed up smoothly without rushing.',
    encouragement: 'What a bright, peaceful start to the day!',
    spokenText: 'On-Time Morning Launch. Got dressed, ate breakfast, and packed up smoothly without rushing.',
  },
  {
    id: 'calm-self-control',
    title: 'Calm Self-Control During Tricky Tasks',
    kidPrompt: 'Used a 10-second breath or tried a new strategy when something felt hard.',
    encouragement: 'Your calm brain is growing stronger every day!',
    spokenText: 'Calm Self-Control During Tricky Tasks. Used a 10-second breath or tried a new strategy when something felt hard.',
  },
  {
    id: 'respectful-choices',
    title: 'Respectful Choices & Listening',
    kidPrompt: 'Listened with kind ears, spoke gently, and followed directions the first time.',
    encouragement: 'Kind words and listening ears shine like gold!',
    spokenText: 'Respectful Choices and Listening. Listened with kind ears, spoke gently, and followed directions the first time.',
  },
  {
    id: 'evening-prayer',
    title: 'Evening Prayer Practice',
    kidPrompt: 'Shared a thankful heart and practiced the Lord’s Prayer before bedtime.',
    encouragement: 'Peaceful thoughts and a grateful heart!',
    spokenText: 'Evening Prayer Practice. Shared a thankful heart and practiced the Lords Prayer before bedtime.',
  },
];

export interface StreakMilestone {
  days: number;
  title: string;
  subtitle: string;
  tier: 'bronze' | 'silver' | 'gold' | 'legend';
}

export const STREAK_MILESTONES: StreakMilestone[] = [
  {
    days: 3,
    title: '3-Day Spark',
    subtitle: 'Three days in a row of steady effort!',
    tier: 'bronze',
  },
  {
    days: 7,
    title: '7-Day Super Star',
    subtitle: 'One full week of Road to 4s habits!',
    tier: 'silver',
  },
  {
    days: 14,
    title: '14-Day Trailblazer',
    subtitle: 'Two unstoppable weeks of shining bright!',
    tier: 'gold',
  },
  {
    days: 30,
    title: '30-Day Level 4 Legend',
    subtitle: 'A whole month of exemplary dedication!',
    tier: 'legend',
  },
];

export interface PrayerLine {
  id: string;
  cue: string;
  line: string;
}

export const LORDS_PRAYER_LINES: PrayerLine[] = [
  { id: 'lp-1', cue: 'Line 1 · Who we pray to', line: 'Our Father, who art in heaven,' },
  { id: 'lp-2', cue: 'Line 2 · Honoring His name', line: 'hallowed be Thy name.' },
  { id: 'lp-3', cue: 'Line 3 · God’s kingdom', line: 'Thy kingdom come, Thy will be done,' },
  { id: 'lp-4', cue: 'Line 4 · On earth and in heaven', line: 'on earth as it is in heaven.' },
  { id: 'lp-5', cue: 'Line 5 · Asking for today’s needs', line: 'Give us this day our daily bread,' },
  { id: 'lp-6', cue: 'Line 6 · Forgiving with love', line: 'and forgive us our trespasses, as we forgive those who trespass against us.' },
  { id: 'lp-7', cue: 'Line 7 · Staying safe and strong', line: 'And lead us not into temptation, but deliver us from evil.' },
  { id: 'lp-8', cue: 'Line 8 · Praise forever', line: 'For Thine is the kingdom, and the power, and the glory, forever and ever. Amen.' },
];

export const DEFAULT_MATH_VIDEO_URL = 'https://www.youtube.com/watch?v=Mvm0y1Qr_JQ';

/**
 * Safely converts a YouTube watch/short/embed URL into a privacy-enhanced youtube-nocookie embed URL.
 * Returns null if the input is not a valid YouTube video URL.
 */
export function getSafeYouTubeEmbedUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let videoId = '';

    if (host === 'youtu.be') {
      videoId = parsed.pathname.slice(1).split('/')[0];
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || '';
      }
    }

    if (/^[A-Za-z0-9_-]{11}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
    }
    return null;
  } catch {
    return null;
  }
}
