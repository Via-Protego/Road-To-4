import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'Gemini API key is not configured yet. Please select or add your GEMINI_API_KEY in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusFromErr = (err as { status?: number; statusCode?: number })?.statusCode
    ?? (err as { status?: number })?.status;

  if (statusFromErr === 503 || raw.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'Please configure your Gemini API key in Settings > Secrets to use AI features.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || statusFromErr === 403) {
    return {
      status: 403,
      message: 'Your Gemini API key was rejected or lacks permission for this model. Check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || statusFromErr === 429) {
    return {
      status: 429,
      message: 'AI usage limit reached or a billing-enabled key is required for this feature. Check Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'The AI coach took a quick pause. Please tap again in a moment!',
  };
}

// ============================================================================
// 1. GENTLE 1ST-GRADE MATH STRATEGY HINT COACH
// ============================================================================

export interface MathHintRequest {
  mode: 'missing' | 'balance';
  equationText: string;
}

export async function generateMathHint(req: MathHintRequest): Promise<{ hint: string; strategyTip: string }> {
  const ai = createGeminiClient();

  const systemInstruction = [
    'You are a warm, joyful, encouraging 1st-grade math tutor for a 7-year-old.',
    'Give a super clear, short hint (maximum 2 short sentences, simple 1st-grade words).',
    'NEVER give away the final answer number directly.',
    'Encourage one concrete 1st-grade strategy: Count On, Make 10, Fact Family, Use Addition to Subtract, or Check Both Sides of the Equal Sign.',
    'Never ask for or include personal identifying information.',
  ].join(' ');

  const prompt =
    req.mode === 'missing'
      ? `The student is solving this missing-number equation within 20: "${req.equationText}". Give a gentle step-by-step thinking clue without telling them the missing number.`
      : `The student is checking this equal-sign balance scale: "${req.equationText}". Remind them to solve the left side and the right side separately and compare, without telling them whether it is true or false.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          hint: {
            type: Type.STRING,
            description: 'A warm 1-2 sentence 1st-grade hint that does not spoil the final answer.',
          },
          strategyTip: {
            type: Type.STRING,
            description: 'Short strategy name like Count On, Make 10, Fact Family, or Check Both Sides.',
          },
        },
        required: ['hint', 'strategyTip'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as { hint?: string; strategyTip?: string };
  if (!parsed.hint) {
    throw new Error('Empty hint response from Gemini.');
  }
  return {
    hint: parsed.hint.trim(),
    strategyTip: (parsed.strategyTip || 'Try a Math Strategy').trim(),
  };
}

// ============================================================================
// 2. FRESH CUSTOM MATH & BALANCE PUZZLES (WITH SERVER-SIDE MATH VERIFICATION)
// ============================================================================

export interface VerifiedMissingProblem {
  id: string;
  leftA: number | null;
  op: '+' | '-';
  leftB: number | null;
  rightResult: number | null;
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

export interface VerifiedBalancePuzzle {
  id: string;
  leftA: number;
  leftOp: '+' | '-';
  leftB: number;
  rightA: number;
  rightOp: '+' | '-';
  rightB: number;
  isBalanced: boolean;
  fixAnswer?: number;
  fixChoices?: number[];
  spokenEquation: string;
}

function buildUniqueChoices(answer: number, minVal = 0, maxVal = 20): number[] {
  const set = new Set<number>([answer]);
  const offsets = [-2, -1, 1, 2, 3, -3];
  for (const off of offsets) {
    if (set.size >= 4) break;
    const cand = answer + off;
    if (cand >= minVal && cand <= maxVal) {
      set.add(cand);
    }
  }
  while (set.size < 4) {
    const fallback = Math.min(maxVal, Math.max(minVal, set.size));
    set.add(fallback);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export async function generateFreshMissingProblems(): Promise<VerifiedMissingProblem[]> {
  const ai = createGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents:
      'Generate 6 varied 1st-grade missing-number addition and subtraction equations within 20 (all numbers between 2 and 19, sums <= 20, no negative numbers). Mix unknown positions: unknown second addend (a + __ = c), unknown first addend (__ + b = c), unknown subtrahend (c - __ = a), and unknown on the left of equals (__ = c - b). Provide a gentle 1-sentence hint for each.',
    config: {
      systemInstruction:
        'You are a 1st-grade math curriculum designer. Return strictly valid JSON with accurate whole numbers between 1 and 20.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            pattern: {
              type: Type.STRING,
              description: 'One of: add_second_unknown, add_first_unknown, sub_second_unknown, left_unknown_sub',
            },
            partA: { type: Type.INTEGER },
            partB: { type: Type.INTEGER },
            hint: { type: Type.STRING },
          },
          required: ['pattern', 'partA', 'partB', 'hint'],
        },
      },
    },
  });

  const rawItems = JSON.parse((response.text ?? '[]').trim()) as Array<{
    pattern: string;
    partA: number;
    partB: number;
    hint: string;
  }>;

  const verified: VerifiedMissingProblem[] = [];
  const ts = Date.now();

  for (let i = 0; i < rawItems.length && verified.length < 5; i += 1) {
    const item = rawItems[i];
    const pA = Math.round(Number(item.partA));
    const pB = Math.round(Number(item.partB));
    if (!Number.isFinite(pA) || !Number.isFinite(pB) || pA < 2 || pB < 2 || pA + pB > 20) {
      continue;
    }
    const whole = pA + pB;
    const hint = (item.hint || 'Count hops on the number line or use the blocks!').slice(0, 140);

    if (item.pattern === 'add_first_unknown') {
      verified.push({
        id: `ai-mn-${ts}-${i}`,
        leftA: null,
        op: '+',
        leftB: pB,
        rightResult: whole,
        answer: pA,
        whole,
        partA: pA,
        partB: pB,
        unknownPart: 'partA',
        choices: buildUniqueChoices(pA, 1, 18),
        spokenPrompt: `What number plus ${pB} equals ${whole}?`,
        hint,
      });
    } else if (item.pattern === 'sub_second_unknown') {
      verified.push({
        id: `ai-mn-${ts}-${i}`,
        leftA: whole,
        op: '-',
        leftB: null,
        rightResult: pA,
        answer: pB,
        whole,
        partA: pA,
        partB: pB,
        unknownPart: 'partB',
        choices: buildUniqueChoices(pB, 1, 18),
        spokenPrompt: `${whole} minus what number equals ${pA}?`,
        hint,
      });
    } else if (item.pattern === 'left_unknown_sub') {
      verified.push({
        id: `ai-mn-${ts}-${i}`,
        leftA: whole,
        op: '-',
        leftB: pA,
        rightResult: null,
        resultOnLeft: true,
        answer: pB,
        whole,
        partA: pA,
        partB: pB,
        unknownPart: 'partB',
        choices: buildUniqueChoices(pB, 1, 18),
        spokenPrompt: `What number equals ${whole} minus ${pA}?`,
        hint,
      });
    } else {
      verified.push({
        id: `ai-mn-${ts}-${i}`,
        leftA: pA,
        op: '+',
        leftB: null,
        rightResult: whole,
        answer: pB,
        whole,
        partA: pA,
        partB: pB,
        unknownPart: 'partB',
        choices: buildUniqueChoices(pB, 1, 18),
        spokenPrompt: `${pA} plus what number equals ${whole}?`,
        hint,
      });
    }
  }

  if (verified.length === 0) {
    throw new Error('Could not verify generated math equations.');
  }
  return verified;
}

export async function generateFreshBalancePuzzles(): Promise<VerifiedBalancePuzzle[]> {
  const ai = createGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents:
      'Generate 6 varied 1st-grade equal-sign balance puzzles comparing two expressions within 20 (example: 9 + 5 = 10 + 4 or 14 - 6 = 4 + 3). Include 3 true (balanced) and 3 false (off by 1 or 2 so fixing rightB makes them equal). Keep every operand between 1 and 18 and both totals between 4 and 19.',
    config: {
      systemInstruction:
        'You are a 1st-grade math curriculum designer. Return strictly valid JSON with small whole numbers.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            leftA: { type: Type.INTEGER },
            leftOp: { type: Type.STRING, description: '+ or -' },
            leftB: { type: Type.INTEGER },
            rightA: { type: Type.INTEGER },
            rightOp: { type: Type.STRING, description: '+ or -' },
            rightB: { type: Type.INTEGER },
          },
          required: ['leftA', 'leftOp', 'leftB', 'rightA', 'rightOp', 'rightB'],
        },
      },
    },
  });

  const rawItems = JSON.parse((response.text ?? '[]').trim()) as Array<{
    leftA: number;
    leftOp: string;
    leftB: number;
    rightA: number;
    rightOp: string;
    rightB: number;
  }>;

  const verified: VerifiedBalancePuzzle[] = [];
  const ts = Date.now();

  for (let i = 0; i < rawItems.length && verified.length < 5; i += 1) {
    const it = rawItems[i];
    const leftOp: '+' | '-' = it.leftOp === '-' ? '-' : '+';
    const rightOp: '+' | '-' = it.rightOp === '-' ? '-' : '+';
    const leftA = Math.round(Number(it.leftA));
    const leftB = Math.round(Number(it.leftB));
    const rightA = Math.round(Number(it.rightA));
    const rightB = Math.round(Number(it.rightB));

    if (
      [leftA, leftB, rightA, rightB].some((n) => !Number.isFinite(n) || n < 0 || n > 19)
    ) {
      continue;
    }

    const leftTotal = leftOp === '+' ? leftA + leftB : leftA - leftB;
    const rightTotal = rightOp === '+' ? rightA + rightB : rightA - rightB;
    if (leftTotal < 2 || leftTotal > 20 || rightTotal < 1 || rightTotal > 20) continue;

    const isBalanced = leftTotal === rightTotal;
    const spokenLeft = `${leftA} ${leftOp === '+' ? 'plus' : 'minus'} ${leftB}`;
    const spokenRight = `${rightA} ${rightOp === '+' ? 'plus' : 'minus'} ${rightB}`;

    if (isBalanced) {
      verified.push({
        id: `ai-bal-${ts}-${i}`,
        leftA,
        leftOp,
        leftB,
        rightA,
        rightOp,
        rightB,
        isBalanced: true,
        spokenEquation: `${spokenLeft} equals ${spokenRight}. Are both sides equal?`,
      });
    } else {
      // Compute exact replacement rightB so rightA (rightOp) fixAnswer === leftTotal
      const fixAnswer = rightOp === '+' ? leftTotal - rightA : rightA - leftTotal;
      if (fixAnswer < 0 || fixAnswer > 18 || fixAnswer === rightB) continue;
      verified.push({
        id: `ai-bal-${ts}-${i}`,
        leftA,
        leftOp,
        leftB,
        rightA,
        rightOp,
        rightB,
        isBalanced: false,
        fixAnswer,
        fixChoices: buildUniqueChoices(fixAnswer, 0, 18),
        spokenEquation: `${spokenLeft} equals ${spokenRight}. Are both sides equal?`,
      });
    }
  }

  if (verified.length === 0) {
    throw new Error('Could not verify generated balance puzzles.');
  }
  return verified;
}

// ============================================================================
// 3. AI FEEDBACK ON EXPANDED SENTENCES
// ============================================================================

export async function generateSentenceFeedback(input: {
  sentence: string;
  starterWord: string;
  passedGrammarCheck: boolean;
}): Promise<{ praise: string; stretchIdea: string }> {
  const ai = createGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Starter word: "${input.starterWord}". Child's sentence: "${input.sentence}". Automatic rubric check passed: ${input.passedGrammarCheck}. Give specific warm praise about the words they chose, plus one playful 1-sentence stretch idea suitable for a 7-year-old 1st-grader.`,
    config: {
      systemInstruction:
        'You are a cheerful 1st-grade writing coach for a 7-year-old. Keep feedback super positive, concrete, and short (max 1-2 short sentences per field). Never include personal names or complex grammar jargon.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          praise: {
            type: Type.STRING,
            description: 'Warm, specific praise celebrating what worked well in the sentence.',
          },
          stretchIdea: {
            type: Type.STRING,
            description: 'One gentle, playful idea to stretch or imagine the sentence further.',
          },
        },
        required: ['praise', 'stretchIdea'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    praise?: string;
    stretchIdea?: string;
  };
  if (!parsed.praise) {
    throw new Error('Empty sentence feedback response.');
  }
  return {
    praise: parsed.praise.trim(),
    stretchIdea: (parsed.stretchIdea || 'Try reading your awesome sentence out loud with expression!').trim(),
  };
}

// ============================================================================
// 4. AI DECODABLE STORY GENERATOR + CUSTOM STORYBOOK ILLUSTRATION
// ============================================================================

export type StoryThemeKey = 'forest' | 'space' | 'puppy' | 'ocean';

const THEME_DESCRIPTIONS: Record<StoryThemeKey, { label: string; setting: string; fallbackImage: string }> = {
  forest: {
    label: 'Sunny Forest',
    setting: 'a sunlit forest clearing with friendly woodland animals, soft moss, and tall pine trees',
    fallbackImage: '/src/assets/images/hero_road_to_4s_1797020248021.jpg',
  },
  space: {
    label: 'Space Explorer',
    setting: 'a cheerful colorful toy rocket landing on a friendly glowing moon with smiling stars',
    fallbackImage: '/src/assets/images/story_camp_strap_1797020248930.jpg',
  },
  puppy: {
    label: 'Friendly Puppy',
    setting: 'a playful spotted puppy chasing bubbles and butterflies in a sunny green backyard garden',
    fallbackImage: '/src/assets/images/story_frog_pond_1797020248046.jpg',
  },
  ocean: {
    label: 'Ocean Adventure',
    setting: 'a gentle sparkling turquoise ocean cove with colorful shells, a blue rowboat, and friendly sea turtles',
    fallbackImage: '/src/assets/images/story_shell_shore_1797020248156.jpg',
  },
};

export interface GeneratedStoryResult {
  story: {
    id: string;
    title: string;
    imagePath: string;
    imageAlt: string;
    focusWords: string[];
    sentences: string[];
    questions: Array<{
      id: string;
      type: 'Literal Detail' | 'Why / How Inference' | 'Character Feelings';
      question: string;
      choices: string[];
      correctIndex: number;
      feedback: string;
    }>;
    isAiGenerated: boolean;
  };
  illustrationWarning?: string;
}

export async function generateDecodableStory(input: {
  theme: StoryThemeKey;
  spellingWords: string[];
  includeIllustration: boolean;
}): Promise<GeneratedStoryResult> {
  const ai = createGeminiClient();
  const themeMeta = THEME_DESCRIPTIONS[input.theme] || THEME_DESCRIPTIONS.forest;
  const cleanWords = input.spellingWords
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
    .filter((w) => w.length >= 2)
    .slice(0, 10);
  const wordList = cleanWords.length > 0 ? cleanWords : ['grin', 'spin', 'frog', 'split', 'strap', 'scrub'];

  const storyResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Write a joyful 1st-grade decodable story (6 to 7 short sentences) set in ${themeMeta.setting}. Naturally weave in at least 4 of these weekly phonics words: ${wordList.join(', ')}. Use friendly animals or generic explorers (no real human personal names). Then write exactly 3 multiple-choice comprehension questions: (1) Literal Detail, (2) Why / How Inference, (3) Character Feelings—each with 3 short choices, the 0-based correctIndex, and warm 1-sentence feedback. Also write a 1-sentence illustrationScene describing the picture to paint with zero text.`,
    config: {
      systemInstruction:
        'You are a 1st-grade literacy teacher writing joyful, easy-to-decode stories for a 7-year-old emerging reader. Keep sentences clear and rhythmic. Zero personal identifying information. Return strictly valid JSON.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          focusWordsUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
          sentences: { type: Type.ARRAY, items: { type: Type.STRING } },
          illustrationScene: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: {
                  type: Type.STRING,
                  description: 'Literal Detail, Why / How Inference, or Character Feelings',
                },
                question: { type: Type.STRING },
                choices: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                feedback: { type: Type.STRING },
              },
              required: ['type', 'question', 'choices', 'correctIndex', 'feedback'],
            },
          },
        },
        required: ['title', 'focusWordsUsed', 'sentences', 'illustrationScene', 'questions'],
      },
    },
  });

  const parsed = JSON.parse((storyResponse.text ?? '{}').trim()) as {
    title?: string;
    focusWordsUsed?: string[];
    sentences?: string[];
    illustrationScene?: string;
    questions?: Array<{
      type: string;
      question: string;
      choices: string[];
      correctIndex: number;
      feedback: string;
    }>;
  };

  if (!parsed.title || !Array.isArray(parsed.sentences) || parsed.sentences.length < 4) {
    throw new Error('Could not create a complete story.');
  }

  const ts = Date.now();
  const questionTypes: Array<'Literal Detail' | 'Why / How Inference' | 'Character Feelings'> = [
    'Literal Detail',
    'Why / How Inference',
    'Character Feelings',
  ];

  const normalizedQuestions = (parsed.questions || []).slice(0, 3).map((q, idx) => {
    const safeChoices = Array.isArray(q.choices) && q.choices.length >= 2 ? q.choices.slice(0, 3) : ['Yes', 'No', 'Maybe'];
    const safeIdx = Math.max(0, Math.min(safeChoices.length - 1, Math.round(Number(q.correctIndex) || 0)));
    return {
      id: `ai-sq-${ts}-${idx}`,
      type: questionTypes[idx] || 'Literal Detail',
      question: q.question,
      choices: safeChoices,
      correctIndex: safeIdx,
      feedback: q.feedback || 'Great reading detective work!',
    };
  });

  let imagePath = themeMeta.fallbackImage;
  let illustrationWarning: string | undefined;

  if (input.includeIllustration) {
    try {
      const artPrompt = `Charming children's picture-book gouache and watercolor illustration of ${
        parsed.illustrationScene || themeMeta.setting
      }. Warm sunlit daylight, tactile watercolor paper texture, cheerful 1st-grade storybook art style, completely clean with zero text, letters, or words.`;

      const imgResponse = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: artPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: '4:3',
          },
        },
      });

      let foundImage: string | null = null;
      for (const part of imgResponse.candidates?.[0]?.content?.parts ?? []) {
        if (part.thought) continue;
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          foundImage = `data:${mime};base64,${part.inlineData.data}`;
          break;
        }
      }
      if (foundImage) {
        imagePath = foundImage;
      } else {
        illustrationWarning = 'Story created! Using a classic storybook picture for this page.';
      }
    } catch (imgErr) {
      const formatted = formatGeminiError(imgErr);
      illustrationWarning = `Story created! Custom illustration needs a billing-enabled API key (${formatted.message})`;
    }
  }

  const usedWords = (parsed.focusWordsUsed || wordList)
    .map((w) => w.toLowerCase().replace(/[^a-z]/g, ''))
    .filter(Boolean);

  return {
    story: {
      id: `ai-story-${ts}`,
      title: parsed.title.trim(),
      imagePath,
      imageAlt: parsed.illustrationScene || `${themeMeta.label} storybook illustration`,
      focusWords: usedWords.length > 0 ? usedWords : wordList.slice(0, 5),
      sentences: parsed.sentences.slice(0, 8),
      questions: normalizedQuestions,
      isAiGenerated: true,
    },
    illustrationWarning,
  };
}

// ============================================================================
// 5. PARENT WORKSHEET PHOTO TO WEEKLY WORD LIST (ZERO-PII)
// ============================================================================

export async function scanWorksheetPhoto(input: {
  imageBase64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}): Promise<{ words: string[] }> {
  const ai = createGeminiClient();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: input.mimeType,
            data: input.imageBase64,
          },
        },
        {
          text: 'Extract ONLY the 1st-grade spelling, phonics, or vocabulary practice words from this homework worksheet photo. Strictly IGNORE and EXCLUDE any student names, teacher names, school names, dates, instructions, or sentence headers. Return lowercase single words only (up to 20 words).',
        },
      ],
    },
    config: {
      systemInstruction:
        'You extract spelling practice words from elementary worksheets. Never return personal names, school names, or dates. Return strictly JSON.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          words: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Clean lowercase 1st-grade spelling words only.',
          },
        },
        required: ['words'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as { words?: string[] };
  const cleaned = Array.from(
    new Set(
      (parsed.words || [])
        .map((w) => String(w).trim().toLowerCase().replace(/[^a-z]/g, ''))
        .filter((w) => w.length >= 2 && w.length <= 16)
    )
  ).slice(0, 20);

  return { words: cleaned };
}
