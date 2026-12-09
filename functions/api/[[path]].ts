import dbDataRaw from '../../src/lib/dbData.json';
import {
  type AnswerFeedback,
  evaluateAnswerFeedback,
  shouldRevealAnswerFeedback,
} from '../../src/lib/answerFeedback';

const dbData = dbDataRaw as {
  tests: any[];
  practiceCategories: any[];
  questions: any[];
  testsWithQuestions: any[];
};

const EXAMS = [
  {
    id: 'rrb-ntpc-ug-2026',
    name: 'RRB NTPC (UG) 2026',
    slug: 'rrb-ntpc-ug',
    category: 'Railways',
    difficulty: 'Moderate',
    description: 'Railway Recruitment Boards CEN No. 07/2026 Non-Technical Popular Categories (Under Graduate) official exam pattern with 100-question CBT-1 master simulations, 1/3rd negative marking, and sectional speed drills.',
    subjects: [
      'General Awareness & Railways GK',
      'Mathematics (Arithmetic & Advanced)',
      'General Intelligence & Reasoning',
    ],
    testCount: 5,
    questionCount: 100,
  },
  {
    id: 'bca-5th-sem-ccsu',
    name: 'BCA 5th Semester (CCSU)',
    slug: 'bca-5th-sem',
    category: 'University Degree',
    difficulty: 'Moderate',
    description: 'Chaudhary Charan Singh University (CCSU) BCA 5th Semester comprehensive examination coverage with solved PYQs, subject drills, and semester practice tests.',
    subjects: [
      'DBMS (BCA-501)',
      'Java & Webpage Design (BCA-502)',
      'Computer Networks (BCA-503)',
      'Numerical Methods (BCA-504)',
    ],
    testCount: 10,
    questionCount: 400,
  },
  {
    id: 'sbi-po-default',
    name: 'SBI PO',
    slug: 'sbi-po',
    category: 'Banking',
    difficulty: 'Hard',
    description: 'State Bank of India Probationary Officer Prelims & Mains recruitment examination. High competition with sectional and overall cutoffs.',
    subjects: ['Quantitative Aptitude', 'Reasoning Ability', 'English Language', 'General Awareness'],
    testCount: 10,
    questionCount: 20,
  },
  {
    id: 'ibps-po-default',
    name: 'IBPS PO',
    slug: 'ibps-po',
    category: 'Banking',
    difficulty: 'Hard',
    description: 'Institute of Banking Personnel Selection Common Recruitment Process for Probationary Officers across 11 public sector banks.',
    subjects: ['Quantitative Aptitude', 'Reasoning Ability', 'English Language', 'General Awareness'],
    testCount: 3,
    questionCount: 20,
  },
  {
    id: 'ssc-cgl-default',
    name: 'SSC CGL',
    slug: 'ssc-cgl',
    category: 'SSC',
    difficulty: 'Moderate',
    description: 'Staff Selection Commission Combined Graduate Level Examination for Group B & C central government posts.',
    subjects: ['Quantitative Aptitude', 'General Intelligence & Reasoning', 'English', 'General Awareness'],
    testCount: 10,
    questionCount: 20,
  },
  {
    id: 'rbi-grade-b-default',
    name: 'RBI Grade B',
    slug: 'rbi-grade-b',
    category: 'Regulatory',
    difficulty: 'Hard',
    description: 'Reserve Bank of India Grade B Officers Phase 1 recruitment examination with comprehensive economic and general awareness.',
    subjects: ['Quantitative Aptitude', 'Reasoning Ability', 'English Language', 'General Awareness'],
    testCount: 1,
    questionCount: 20,
  },
  {
    id: 'rrb-po-default',
    name: 'RRB PO',
    slug: 'rrb-po',
    category: 'Banking',
    difficulty: 'Moderate',
    description: 'Regional Rural Banks Officer Scale-I Common Recruitment examination conducted by IBPS.',
    subjects: ['Quantitative Aptitude', 'Reasoning Ability', 'English Language', 'General Awareness'],
    testCount: 1,
    questionCount: 20,
  },
  {
    id: 'sbi-clerk-default',
    name: 'SBI Clerk',
    slug: 'sbi-clerk',
    category: 'Banking',
    difficulty: 'Moderate',
    description: 'SBI Junior Associates (Customer Support & Sales) clerical cadre nationwide recruitment test.',
    subjects: ['Quantitative Aptitude', 'Reasoning Ability', 'English Language', 'General Awareness'],
    testCount: 1,
    questionCount: 20,
  },
];

// ---------------------------------------------------------------------------
// CORS: never wildcard. The Origin header is echoed back ONLY when its host
// matches this deployment's own host (same-origin app); cross-origin callers
// get no Access-Control-Allow-Origin at all.
// ---------------------------------------------------------------------------
function corsOriginFor(request: Request): string | null {
  const origin = request.headers.get('Origin');
  if (!origin) return null;
  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    return originUrl.host === requestUrl.host ? origin : null;
  } catch {
    return null;
  }
}

function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return { Vary: 'Origin' };
  return {
    Vary: 'Origin',
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

function json(
  data: any,
  status = 200,
  origin: string | null = null,
  extraHeaders: Record<string, string> = {}
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(origin),
      ...extraHeaders,
    },
  });
}

function errorBody(code: string, message: string) {
  return { success: false, error: { code, message } };
}

// ---------------------------------------------------------------------------
// Edge sessions. The edge is stateless and issues exactly one kind of session:
// the guest cookie set by POST /api/auth/guest-session, whose value format is
// `guest_edge_<digits>` (the guest id itself). /api/auth/me accepts ONLY that
// exact cookie name + value format — any other `token=` cookie is ignored and
// yields an unauthenticated response. A guest session NEVER grants ADMIN.
// (Supabase sessions are client-held via supabase-js and are NOT verified or
// accepted at the edge.)
// ---------------------------------------------------------------------------
function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get('Cookie') || '';
  const cookies: Record<string, string> = {};
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (name && !(name in cookies)) cookies[name] = value;
  }
  return cookies;
}

const GUEST_COOKIE_VALUE = /^guest_edge_\d+$/;

function getGuestSession(request: Request): { id: string } | null {
  const token = parseCookies(request)['token'];
  if (token && GUEST_COOKIE_VALUE.test(token)) {
    return { id: token };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Data lookups: unknown ids resolve to NOTHING (callers return 404). They must
// never silently fall back to the first test / first exam / first questions.
// ---------------------------------------------------------------------------
function findTest(testIdOrSlug: string) {
  return (
    dbData.testsWithQuestions?.find((t: any) => t.id === testIdOrSlug || t.slug === testIdOrSlug) ||
    dbData.tests?.find((t: any) => t.id === testIdOrSlug || t.slug === testIdOrSlug) ||
    undefined
  );
}

function getQuestionsForTest(test: any): any[] {
  if (!test) return [];
  const testWithQ = dbData.testsWithQuestions?.find((t: any) => t.id === test.id);
  if (testWithQ && Array.isArray(testWithQ.questions) && testWithQ.questions.length > 0) {
    return testWithQ.questions;
  }
  const matching = (dbData.questions || []).filter(
    (q: any) => q.subjectId === test.subjectId || q.testId === test.id
  );
  return matching.slice(0, test.questionCount || matching.length);
}

/**
 * Resolves an attempt id (`att_<testId>_<timestamp>`, or a bare test id) to a
 * real test id from dbData. Returns null when the attempt does not reference
 * any known test — callers must 404 instead of serving another test's paper.
 */
function parseTestIdFromAttempt(attemptId: string): string | null {
  const resolve = (candidate: string): string | null => {
    const found =
      dbData.testsWithQuestions?.find((t: any) => t.id === candidate || t.slug === candidate) ||
      dbData.tests?.find((t: any) => t.id === candidate || t.slug === candidate);
    return found ? found.id : null;
  };

  if (attemptId.startsWith('att_')) {
    const parts = attemptId.split('_');
    if (parts.length >= 3 && parts[1] !== 'edge') {
      const parsed = parts.slice(1, parts.length - 1).join('_');
      const resolved = resolve(parsed);
      if (resolved) return resolved;
    }
    return resolve(attemptId.slice('att_'.length));
  }
  return resolve(attemptId);
}

// ---------------------------------------------------------------------------
// Daily challenge rotation (L5): ONE shared helper for the GET and submit
// paths. Deterministic per day, but keyed by an FNV-1a hash of the FULL
// question id + date string, so questions no longer cluster into a handful of
// charCodeAt(0) buckets.
// ---------------------------------------------------------------------------
function fnv1aHash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function getDailyChallengeQuestions(dateStr: string): any[] {
  return [...(dbData.questions || [])]
    .sort((a: any, b: any) => fnv1aHash(`${a.id}|${dateStr}`) - fnv1aHash(`${b.id}|${dateStr}`))
    .slice(0, 5);
}

// Gemini model allow-list, mirroring server/routes/gemini.ts SUPPORTED_MODELS.
const GEMINI_SUPPORTED_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.1-pro-preview',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
];

// Simple in-memory per-IP rate limit for the Gemini proxy (20 requests/min).
// Module scope is per-isolate on Workers, which is the honest best a stateless
// edge function can do without KV/D1.
const geminiRateLimit = new Map<string, { count: number; windowStart: number }>();
function checkGeminiRateLimit(ip: string): boolean {
  const WINDOW_MS = 60_000;
  const LIMIT = 20;
  const now = Date.now();
  const entry = geminiRateLimit.get(ip);
  if (!entry || now - entry.windowStart >= WINDOW_MS) {
    geminiRateLimit.set(ip, { count: 1, windowStart: now });
    return true;
  }
  if (entry.count >= LIMIT) return false;
  entry.count += 1;
  return true;
}

function generatePedagogicalFallback(prompt: string, _persona: string = 'exam-mentor'): string {
  const p = (prompt || '').toLowerCase();

  if (p.includes('syllogism') || p.includes('statement') || p.includes('conclusion')) {
    return `### Syllogism Diagnostic & Venn Method

**Standard Rules:**
1. **"All A are B" + "All B are C"** ⇒ "All A are C" is definitely true.
2. **"Some A are B"** ⇒ Reversible: "Some B are A".
3. **"No A is B"** ⇒ Fully disjoint sets. No intersection allowed.
4. **"Only a few A are B"** ⇒ "Some A are B" AND "Some A are NOT B" (both are simultaneously true).

**Exam Shortcut:**
- Draw minimum overlapping diagrams for definite conclusions.
- For "possibility" questions ("can be / is a possibility"), check if any non-contradictory diagram exists. If yes, the possibility is VALID.`;
  }

  if (p.includes('percentage') || p.includes('profit') || p.includes('loss') || p.includes('discount')) {
    return `### Quant High-Yield Shortcuts: Percentage & Profit-Loss

**1. Price-Consumption Invariance:**
- If price increases by $r\\%$, consumption must decrease by:
  $$\\Delta C = \\left(\\frac{r}{100 + r}\\right) \\times 100\\%$$
- Example: 25% price increase $\\implies \\frac{25}{125} \\times 100\\% = 20\\%$ reduction.

**2. Successive Changes:**
- Effective change $= a + b + \\frac{a \\times b}{100}\\%$
- For discount $d_1$ and $d_2$: Effective Discount $= d_1 + d_2 - \\frac{d_1 \\times d_2}{100}\\%$.

**3. Margin Trap:**
- Profit on Cost Price $\\neq$ Profit on Selling Price. Always base your ratio on $CP = 100$ unless explicitly asked for SP.`;
  }

  if (p.includes('cutoff') || p.includes('strategy') || p.includes('score') || p.includes('timetable') || p.includes('tips')) {
    return `### Exam Strategy & Sectional Cutoff Optimization

**1. Time Allocation Blueprint (60-minute Prelims):**
- **Reasoning Ability (20 mins):** Attempt standalone questions first (Inequalities, Syllogisms, Direction, Coding-Decoding) in 6-7 mins. Dedicate remaining 13 mins to 2-3 standard puzzles. Target: 28-32 marks.
- **Quantitative Aptitude (20 mins):** Simplification/Approximation (5 Qs in 2.5 mins), Quadratic Equations (5 Qs in 2.5 mins), Number Series (5 Qs in 3 mins), DI (5 Qs in 6 mins). Arithmetic last. Target: 24-28 marks.
- **English Language (20 mins):** Error spotting, Cloze test, Fillers (10 mins). RC passage (10 mins). Target: 22-26 marks.

**2. The 30-Second Skip Rule:**
- Never spend more than 45 seconds on any single question without an active pathway to the solution. Mark for review and move on immediately.`;
  }

  if (p.includes('puzzle') || p.includes('seating') || p.includes('arrangement')) {
    return `### Seating Arrangement & Floor Puzzle Strategy

**1. Parallel Case Elimination Method:**
- Never solve a puzzle with a single diagram. Always draw **2 parallel cases** from clue #1.
- Eliminate case 2 as soon as a condition fails (usually around clue 4 or 5).

**2. Definitive Anchor Clues First:**
- Identify fixed positions (e.g. "A sits at an extreme end", "B lives on an even-numbered floor below floor 4").
- Chain relative clues to the established anchor to prevent redundant branches.`;
  }

  return `### ABHI AI Exam Mentor Guidance

**Core Diagnostic Principles:**
1. **Accuracy > Attempts:** Negative marking (-0.25) penalizes blind guessing. Every wrong answer robs you of 1.25 marks compared to a correct answer.
2. **Review Mistake Notebook Daily:** Revisit previously missed questions in your **Mistake Notebook** before starting any new full-length mock.
3. **Speed Drill Consistency:** Attempt the 5-question **Daily Sprint Challenge** every morning to maintain cognitive agility across mixed reasoning and math topics.

Feel free to paste any specific question or formula, and I will dissect the options, traps, and fastest shortcut!`;
}


const VALID_OPTION_KEYS = new Set(['A', 'B', 'C', 'D']);

/**
 * Records an answer response at the edge and reveals feedback only when
 * explicitly submitted inside a Practice-mode test.
 */
async function handleAttemptAnswer(request: Request, attemptId: string): Promise<Response> {
  const origin = corsOriginFor(request);
  let body: any = null;
  try {
    body = await request.json();
  } catch {
    return json(
      errorBody('VALIDATION_ERROR', 'Invalid JSON payload.'),
      400,
      origin
    );
  }

  const questionId = typeof body?.questionId === 'string' ? body.questionId.trim() : '';
  if (!questionId) {
    return json(
      errorBody('VALIDATION_ERROR', 'Question ID is required.'),
      400,
      origin
    );
  }

  const rawSelected = body?.selectedOption;
  const selectedOption = rawSelected === undefined ? null : rawSelected;
  if (selectedOption !== null && (typeof selectedOption !== 'string' || !VALID_OPTION_KEYS.has(selectedOption))) {
    return json(
      errorBody('VALIDATION_ERROR', 'Invalid option key.'),
      400,
      origin
    );
  }

  const testId = parseTestIdFromAttempt(attemptId);
  if (!testId) {
    return json(
      errorBody('NOT_FOUND', 'Attempt does not reference a known test.'),
      404,
      origin
    );
  }
  const test = findTest(testId);
  const questions = getQuestionsForTest(test);
  const question = questions.find(
    (q: any, idx: number) => (q.id || q.questionId || `q-${idx + 1}`) === questionId
  );

  if (!question) {
    return json(
      errorBody('INVALID_QUESTION', 'Question does not belong to this test.'),
      400,
      origin
    );
  }

  const submitAnswer = body?.submitAnswer === true;
  const isMarked = Boolean(body?.isMarked);
  let feedback: AnswerFeedback | null = null;
  if (shouldRevealAnswerFeedback(test?.testType || '', submitAnswer) && selectedOption) {
    feedback = evaluateAnswerFeedback(
      selectedOption,
      question.options || [],
      question.explanation,
      question.shortcut
    );
  }

  return json({
    success: true,
    message: 'Response recorded',
    answer: {
      questionId,
      selectedOption,
      isMarked,
    },
    feedback,
  }, 200, origin);
}

/**
 * POST /api/practice/answer — the ONLY practice path that reveals an answer
 * key: the client explicitly submits one answer and gets feedback for that
 * question alone. Practice topic payloads never carry keys (see M5 fix).
 */
async function handlePracticeAnswer(request: Request): Promise<Response> {
  const origin = corsOriginFor(request);
  let body: any = null;
  try {
    body = await request.json();
  } catch {
    return json(errorBody('VALIDATION_ERROR', 'Invalid JSON payload.'), 400, origin);
  }

  const questionId = typeof body?.questionId === 'string' ? body.questionId.trim() : '';
  const selectedOptionKey =
    typeof body?.selectedOptionKey === 'string' ? body.selectedOptionKey.trim() : '';
  if (!questionId || !selectedOptionKey) {
    return json(
      errorBody('VALIDATION_ERROR', 'questionId and selectedOptionKey are required.'),
      400,
      origin
    );
  }

  const question = (dbData.questions || []).find((q: any) => q.id === questionId);
  if (!question) {
    return json(errorBody('NOT_FOUND', 'Question not found.'), 404, origin);
  }

  if (
    !VALID_OPTION_KEYS.has(selectedOptionKey) ||
    !(question.options || []).some((o: any) => o.optionKey === selectedOptionKey)
  ) {
    return json(errorBody('VALIDATION_ERROR', 'Invalid option key.'), 400, origin);
  }

  const evaluated = evaluateAnswerFeedback(
    selectedOptionKey,
    question.options || [],
    question.explanation,
    question.shortcut
  );
  if (!evaluated) {
    return json(errorBody('VALIDATION_ERROR', 'Invalid option key.'), 400, origin);
  }

  return json(
    {
      success: true,
      feedback: {
        isCorrect: evaluated.isCorrect,
        correctOptionKey: evaluated.correctOptionKey,
        explanation: evaluated.explanation,
        shortcut: evaluated.shortcut,
      },
    },
    200,
    origin
  );
}

export async function onRequest(context: any): Promise<Response> {
  const { request } = context;
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();
  const origin = corsOriginFor(request);
  const J = (data: any, status = 200, extraHeaders: Record<string, string> = {}) =>
    json(data, status, origin, extraHeaders);
  const fail = (status: number, code: string, message: string) =>
    J(errorBody(code, message), status);

  if (method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(origin) });
  }

  // C-2: the edge has NO admin surface. Admin belongs to the authenticated
  // Express backend; every /api/admin/* path is a plain 404 here so the
  // question bank (with answer keys) can never leak from this deployment.
  if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) {
    return fail(404, 'NOT_FOUND', 'Admin API is not available on this deployment');
  }

  // 1a. /api/auth/guest-session — the only session the edge issues.
  if (pathname === '/api/auth/guest-session' && method === 'POST') {
    const guestId = `guest_edge_${Date.now()}`;
    const guestUser = {
      id: guestId,
      name: 'Guest Aspirant',
      email: `guest_${Date.now()}@guest.abhimocktest.com`,
      role: 'USER',
      isGuest: true,
      createdAt: new Date().toISOString(),
    };
    return J({ success: true, user: guestUser }, 201, {
      'Set-Cookie': `token=${guestId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`,
    });
  }

  // 1b. /api/auth/me — trusts ONLY the exact guest cookie this edge issued
  // (name `token`, value `guest_edge_<digits>`). Anything else is simply
  // unauthenticated; a guest session can never yield role ADMIN.
  if (pathname === '/api/auth/me' && method === 'GET') {
    const session = getGuestSession(request);
    if (!session) {
      // Match the Express backend's semantics: no valid session → 401
      // (a forged or absent token cookie must never look authenticated).
      return J({ success: false, error: { code: 'UNAUTHENTICATED', message: 'Not authenticated' } }, 401);
    }
    return J({
      success: true,
      user: {
        id: session.id,
        name: 'Guest Aspirant',
        email: 'guest@abhimocktest.com',
        role: 'USER',
        isGuest: true,
      },
      stats: { completedTests: 0, bookmarkedQuestions: 0 },
    });
  }

  // 1c. /api/auth/logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    return J({ success: true }, 200, {
      'Set-Cookie': 'token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
    });
  }

  // 1d. /api/auth/login & /api/auth/register — the edge has no user database,
  // so email/password auth honestly reports itself unavailable here (it lives
  // on the Express backend) instead of pretending to authenticate anyone.
  if (
    (pathname === '/api/auth/login' || pathname === '/api/auth/register') &&
    method === 'POST'
  ) {
    return fail(
      501,
      'NOT_AVAILABLE_ON_EDGE',
      'Email/password authentication is not available on this deployment; it is served by the Express backend.'
    );
  }

  // 1e. /api/auth/firebase-sync — RETIRED. Firebase sign-in has been replaced
  // by Supabase (client-held sessions via supabase-js); the edge does not
  // verify Firebase tokens and does not accept Supabase Bearer tokens either.
  if (pathname === '/api/auth/firebase-sync' && method === 'POST') {
    return fail(
      501,
      'AUTH_MIGRATED',
      'Firebase sign-in has been replaced by Supabase; this endpoint is retired'
    );
  }

  // 1f. /api/exams
  if (pathname === '/api/exams') {
    return J({ exams: EXAMS });
  }

  // 1g. /api/exams/:id — unknown exam ids are a 404, never another exam.
  if (pathname.startsWith('/api/exams/')) {
    const slugOrId = pathname.replace('/api/exams/', '');
    const exam = EXAMS.find((e) => e.slug === slugOrId || e.id === slugOrId);
    if (!exam) {
      return fail(404, 'NOT_FOUND', 'Exam not found.');
    }

    const matchingTests = (dbData.tests || []).filter(
      (t: any) =>
        t.examSlug === exam.slug ||
        t.examId === exam.id ||
        (t.examName && t.examName.toLowerCase() === exam.name.toLowerCase())
    );

    const grouped: Record<string, any[]> = {
      'Full Length': [],
      'Sectional': [],
      'Practice': [],
      'Previous Year': [],
    };

    matchingTests.forEach((t: any) => {
      let typeKey = 'Full Length';
      if (t.testType === 'Sectional' || t.testType === 'Subject Test') {
        typeKey = 'Sectional';
      } else if (t.testType === 'Practice') {
        typeKey = 'Practice';
      } else if (t.testType === 'Previous Year' || t.testType === 'PYQ') {
        typeKey = 'Previous Year';
      } else if (t.testType in grouped) {
        typeKey = t.testType;
      }
      grouped[typeKey].push({
        id: t.id,
        title: t.title,
        description: t.description,
        testType: t.testType || 'Full Length',
        duration: t.duration || 60,
        totalMarks: t.totalMarks || 100,
        negativeMarks: t.negativeMarks ?? 0.25,
        difficulty: t.difficulty || 'Moderate',
        isPremium: Boolean(t.isPremium),
        subjectName: t.subjectName || 'Full Syllabus',
        questionCount: t.questionCount || 20,
        attemptCount: t.attemptCount || 0,
      });
    });

    const subjects = (exam.subjects || []).map((subName: string, idx: number) => {
      const qCount = (dbData.questions || []).filter((q: any) => {
        if (!q.subjectName && !q.subject?.name) return false;
        const s = (q.subjectName || q.subject?.name || '').toLowerCase();
        const target = subName.toLowerCase();
        return s.includes(target) || target.includes(s) ||
          (target.includes('dbms') && s.includes('dbms')) ||
          (target.includes('java') && s.includes('java')) ||
          (target.includes('network') && s.includes('network')) ||
          (target.includes('numerical') && s.includes('numerical'));
      }).length;
      return {
        id: `sub-${idx + 1}`,
        name: subName,
        questionCount: qCount > 0 ? qCount : 20,
        topics: ['Concept Drills', 'Previous Year Questions', 'Mock Practice'],
      };
    });

    return J({
      exam: {
        id: exam.id,
        name: exam.name,
        slug: exam.slug,
        category: exam.category,
        difficulty: exam.difficulty,
        description: exam.description,
        questionCount: exam.questionCount || 20,
        subjects,
        testsGrouped: grouped,
      },
    });
  }

  // 2. /api/tests
  if (pathname === '/api/tests') {
    let list = [...(dbData.tests || [])];
    const tab = url.searchParams.get('tab');
    if (tab === 'Full Tests') list = list.filter((t) => t.testType === 'Full Length');
    else if (tab === 'Sectional') list = list.filter((t) => t.testType === 'Sectional' || t.testType === 'Subject Test');
    else if (tab === 'Free') list = list.filter((t) => !t.isPremium);
    else if (tab === 'Premium') list = list.filter((t) => t.isPremium);
    else if (tab === 'Practice') list = list.filter((t) => t.testType === 'Practice');

    const search = url.searchParams.get('search')?.toLowerCase().trim();
    if (search) {
      list = list.filter(
        (t) =>
          t.title?.toLowerCase().includes(search) ||
          t.description?.toLowerCase().includes(search) ||
          t.examName?.toLowerCase().includes(search)
      );
    }

    const exam = url.searchParams.get('exam');
    if (exam && exam !== 'All') {
      list = list.filter((t) => t.examId === exam || t.examSlug === exam || t.examName === exam);
    }

    const difficulty = url.searchParams.get('difficulty');
    if (difficulty && difficulty !== 'All') {
      list = list.filter((t) => t.difficulty?.toLowerCase() === difficulty.toLowerCase());
    }

    return J({ tests: list });
  }

  // 2b. /api/tests/:id/start — unknown test ids are a 404, never another test.
  if (pathname.match(/^\/api\/tests\/[^/]+\/start$/) && method === 'POST') {
    const testId = pathname.split('/')[3];
    const test = findTest(testId);
    if (!test) {
      return fail(404, 'NOT_FOUND', 'Test not found.');
    }
    const attemptId = `att_${test.id}_${Date.now()}`;
    return J({
      success: true,
      attemptId,
      test: {
        id: test.id,
        title: test.title,
        duration: test.duration || 60,
        totalMarks: test.totalMarks || 100,
        negativeMarks: test.negativeMarks ?? 0.25,
        difficulty: test.difficulty || 'Moderate',
        questionCount: test.questionCount || 20,
      },
      message: 'Official attempt session initialized.'
    });
  }

  // 2c. /api/tests/:id
  if (pathname.startsWith('/api/tests/')) {
    const testId = pathname.replace('/api/tests/', '');
    const found = findTest(testId);
    if (!found) {
      return fail(404, 'NOT_FOUND', 'Test not found.');
    }
    const qCount = found.questionCount || 20;
    const dur = found.duration || 60;
    const tMarks = found.totalMarks || 100;
    return J({
      test: {
        id: found.id,
        title: found.title || 'Mock Examination',
        description: found.description || 'Full syllabus official standard test paper.',
        examId: found.examId || 'sbi-po',
        examName: found.examName || 'SBI PO',
        subjectName: found.subjectName || 'Full Syllabus',
        testType: found.testType || 'Full Length',
        duration: dur,
        totalMarks: tMarks,
        negativeMarks: found.negativeMarks ?? 0.25,
        difficulty: found.difficulty || 'Moderate',
        isPremium: Boolean(found.isPremium),
        questionCount: qCount,
        language: 'English',
        activeAttemptId: null,
        instructions: [
          `The examination comprises ${qCount} questions worth a total of ${tMarks} marks.`,
          `Total duration is strictly ${dur} minutes. The countdown timer displays the remaining time.`,
          `Each correct response is awarded ${(tMarks / (qCount || 1)).toFixed(2)} marks.`,
          `Negative marking of ${found.negativeMarks ?? 0.25} marks applies for incorrect answers. Unanswered questions attract 0 marks.`,
          `You can navigate between questions using the Question Palette on the right or Next / Previous buttons.`,
          `Use "Mark for Review" to flag questions for later review.`,
          `When the timer reaches zero, the test will automatically submit.`,
        ],
      },
    });
  }

  // 3. /api/practice
  if (pathname === '/api/practice') {
    return J({ categories: dbData.practiceCategories || [] });
  }

  // 3b. /api/practice/answer — explicit per-question feedback (M5 contract).
  if (pathname === '/api/practice/answer' && method === 'POST') {
    return handlePracticeAnswer(request);
  }

  if (pathname.startsWith('/api/practice/topics/')) {
    const topicId = pathname.replace('/api/practice/topics/', '');
    const matching = (dbData.questions || []).filter((q: any) => q.topicId === topicId);
    if (matching.length === 0) {
      return fail(404, 'NOT_FOUND', 'Practice topic not found.');
    }
    let topicName: string | undefined;
    for (const cat of dbData.practiceCategories || []) {
      const topic = (cat.topics || []).find((t: any) => t.id === topicId);
      if (topic) {
        topicName = topic.name;
        break;
      }
    }
    topicName = topicName || matching[0]?.topicName || matching[0]?.topic?.name || 'Practice Drill';
    return J({
      topic: { id: topicId, name: topicName },
      // M5: practice payloads NEVER carry answer keys — options are stripped
      // of isCorrect and explanation/shortcut are withheld until the student
      // explicitly submits an answer to /api/practice/answer.
      questions: matching.map((q: any, idx: number) => ({
        id: q.id,
        order: idx + 1,
        questionText: q.questionText,
        difficulty: q.difficulty,
        subjectName: q.subjectName || q.subject?.name || 'General',
        options: (q.options || []).map((opt: any) => ({
          id: opt.id,
          optionKey: opt.optionKey,
          optionText: opt.optionText,
        })),
      })),
    });
  }

  // 4. /api/daily-challenge
  if (pathname === '/api/daily-challenge') {
    const today = new Date().toISOString().slice(0, 10);
    const questions = getDailyChallengeQuestions(today);
    // Sanitize active questions: Never expose answers, explanation, or shortcuts prior to submission
    const selectedQuestions = questions.map((q: any, idx: number) => ({
      id: q.id,
      order: idx + 1,
      questionText: q.questionText,
      difficulty: q.difficulty || 'Moderate',
      subjectName: q.subject?.name || 'General',
      topicName: q.topic?.name || 'General',
      options: (q.options || []).map((opt: any) => ({
        id: opt.id,
        optionKey: opt.optionKey,
        optionText: opt.optionText,
      })),
    }));

    return J({
      challenge: {
        id: `daily-${today}`,
        date: today,
        title: `Daily Sprint Challenge — ${new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })}`,
        description: 'A 5-question high-yield rapid drill covering mixed sections to maintain your daily streak.',
        durationMinutes: 5,
        totalQuestions: 5,
        // Stateless edge: participation is not tracked here, so this is null
        // rather than an invented headcount.
        totalParticipants: null,
      },
      questions: selectedQuestions,
      userAttempt: null,
    });
  }

  if (pathname === '/api/daily-challenge/submit' && method === 'POST') {
    let body: any = null;
    try {
      body = await request.json();
    } catch {
      return fail(400, 'VALIDATION_ERROR', 'Invalid JSON payload.');
    }

    const rawAnswers = body.answers || body.answerList || {};
    const answers: Record<string, string> = {};
    if (Array.isArray(rawAnswers)) {
      rawAnswers.forEach((ans: any) => {
        const qId = ans?.questionId || ans?.id;
        const opt = ans?.selectedOption ?? ans?.selectedAnswer ?? ans?.optionKey;
        if (qId && typeof opt === 'string') {
          answers[qId] = opt;
        }
      });
    } else if (rawAnswers && typeof rawAnswers === 'object') {
      Object.assign(answers, rawAnswers);
    }

    let correctCount = 0;
    let incorrectCount = 0;
    let skippedCount = 0;

    const today = new Date().toISOString().slice(0, 10);
    const questions = getDailyChallengeQuestions(today);

    const solutions = questions.map((q: any) => {
      const userAnswer = answers[q.id] || null;
      const correctKey = q.options?.find((o: any) => o.isCorrect)?.optionKey || 'A';
      const isCorrect = userAnswer === correctKey;

      if (!userAnswer) skippedCount++;
      else if (isCorrect) correctCount++;
      else incorrectCount++;

      return {
        questionId: q.id,
        questionText: q.questionText,
        options: q.options,
        userAnswer,
        correctAnswer: correctKey,
        isCorrect,
        explanation: q.explanation,
        shortcut: q.shortcut,
        subjectName: q.subjectName || q.subject?.name || 'General',
        topicName: q.topicName || q.topic?.name || 'General',
      };
    });

    const score = Math.round((correctCount * 1 - incorrectCount * 0.25) * 100) / 100;
    const accuracy = (correctCount + incorrectCount) > 0
      ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
      : 0;

    return J({
      success: true,
      score,
      correctCount,
      incorrectCount,
      skippedCount,
      accuracy,
      timeTaken: typeof body.timeTaken === 'number' ? body.timeTaken : 0,
      // Not tracked on a stateless edge — null, never invented.
      streak: null,
      rank: null,
      totalParticipants: null,
      solutions,
    });
  }

  // 5. /api/leaderboard — M2: the edge keeps no attempt store, so there is no
  // honest leaderboard to serve. Empty, never populated with invented people.
  if (pathname === '/api/leaderboard') {
    return J({ leaderboard: [] });
  }

  // 6. /api/analytics — M2: honest zeroed aggregates in the same shape the
  // Express backend returns for a user with no completed attempts.
  if (pathname === '/api/analytics/wrong-questions') {
    return J({ wrongQuestions: [] });
  }

  if (pathname.startsWith('/api/analytics')) {
    return J({
      overview: {
        testsAttempted: 0,
        avgScore: 0,
        avgAccuracy: 0,
        totalTimeHours: 0,
        percentile: null,
      },
      totalAttempts: 0,
      averageScore: 0,
      bestScore: 0,
      averageAccuracy: 0,
      averageTimePerQuestion: 0,
      scoreTrend: [],
      accuracyTrend: [],
      subjectPerformance: [],
      topicPerformance: [],
      weakAreas: [],
      strongAreas: [],
      insights: [
        'No completed tests yet. Attempt your first mock test to generate deep analytical insights.',
      ],
    });
  }

  // 7. /api/dashboard — M2: honest zeroed structure, same shape as before.
  if (pathname === '/api/dashboard') {
    return J({
      summary: {
        testsAttempted: 0,
        avgScore: 0,
        bestScore: 0,
        avgAccuracy: 0,
        streak: 0,
      },
      trendData: [],
      weakSubjects: [],
      recommendations: [],
      recentTests: [],
      activeAttempt: null,
    });
  }

  // 8. /api/bookmarks — M3: nothing is persisted at the edge. Reads are an
  // honest empty list; writes say so with 501 instead of fake success (the
  // client keeps bookmarks locally on this deployment).
  if (pathname === '/api/bookmarks' && method === 'GET') {
    return J({ bookmarks: [] });
  }

  if (pathname === '/api/bookmarks' && method === 'POST') {
    return fail(
      501,
      'NOT_PERSISTED_ON_EDGE',
      'Bookmarks are not persisted on this stateless deployment; they are kept locally by the client.'
    );
  }

  if (pathname.startsWith('/api/bookmarks/') && method === 'DELETE') {
    return fail(
      501,
      'NOT_PERSISTED_ON_EDGE',
      'Bookmarks are not persisted on this stateless deployment; they are kept locally by the client.'
    );
  }

  // 9. /api/reports — M3: same write-and-discard fix as bookmarks.
  if (pathname === '/api/reports' && method === 'POST') {
    return fail(
      501,
      'NOT_PERSISTED_ON_EDGE',
      'Reports are not persisted on this stateless deployment; report submission is served by the Express backend.'
    );
  }

  // 10. /api/attempts archive — the edge stores no attempts, so the honest
  // archive is empty (results travel in the submit response instead).
  if (pathname === '/api/attempts' && method === 'GET') {
    return J({ attempts: [] });
  }

  // 10b. /api/attempts/:id/answer
  const answerMatch = pathname.match(/^\/api\/attempts\/([^/]+)\/answer$/);
  if (answerMatch && method === 'POST') {
    return handleAttemptAnswer(request, answerMatch[1]);
  }

  // 10c. /api/attempts/:id/submit — C-1: the edge stores nothing, so the
  // result is scored HERE, from the answers actually present in this request
  // payload, against the real answer keys in dbData, using the same itemized
  // rules as server/scoring.ts (per-question marks, negative marking from the
  // question/test record). Cohort statistics (rank / percentile / total
  // takers / highest / average) cannot exist on a stateless edge and are
  // returned as null — never invented.
  if (pathname.match(/^\/api\/attempts\/[^/]+\/submit$/) && method === 'POST') {
    const attemptId = pathname.split('/')[3];

    let body: any = null;
    try {
      body = await request.json();
    } catch {
      return fail(400, 'VALIDATION_ERROR', 'Invalid JSON payload.');
    }
    if (body?.answers !== undefined && !Array.isArray(body.answers)) {
      return fail(400, 'VALIDATION_ERROR', 'answers must be an array.');
    }

    const testId = parseTestIdFromAttempt(attemptId);
    const test = testId ? findTest(testId) : undefined;
    if (!test) {
      return fail(404, 'NOT_FOUND', 'Attempt does not reference a known test.');
    }
    const rawQuestions = getQuestionsForTest(test);

    const submittedAnswers: Array<{ questionId: string; selectedOption: string | null; timeSpent?: number; isMarked?: boolean }> =
      body.answers || [];
    const timeTaken = typeof body.timeTaken === 'number' && Number.isFinite(body.timeTaken) ? body.timeTaken : 0;

    const answerMap = new Map<string, { selectedOption: string | null; timeSpent: number; isMarked: boolean }>();
    submittedAnswers.forEach((ans) => {
      if (!ans || typeof ans.questionId !== 'string') return;
      answerMap.set(ans.questionId, {
        selectedOption: typeof ans.selectedOption === 'string' ? ans.selectedOption : null,
        timeSpent: ans.timeSpent || 0,
        isMarked: Boolean(ans.isMarked),
      });
    });

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    let totalScore = 0;

    const sectionBreakdown: Record<string, any> = {};

    const evaluatedQuestions = rawQuestions.map((q: any, idx: number) => {
      const qId = q.id || q.questionId || `q-${idx + 1}`;
      const userAns = answerMap.get(qId);
      const selectedOpt = userAns?.selectedOption || null;

      const correctOptObj = q.options?.find((o: any) => o.isCorrect) || q.options?.[0];
      const correctKey = correctOptObj?.optionKey || 'A';
      const correctText = correctOptObj?.optionText || '';

      const subName = q.subjectName || q.subject?.name || test?.subjectName || 'General';
      if (!sectionBreakdown[subName]) {
        sectionBreakdown[subName] = {
          subjectName: subName,
          totalQuestions: 0,
          correct: 0,
          wrong: 0,
          unanswered: 0,
          score: 0,
          timeSpent: 0,
          accuracy: 0,
        };
      }
      sectionBreakdown[subName].totalQuestions++;

      const m = q.marks || 1;
      const nm = q.negativeMarks ?? (test?.negativeMarks ?? 0.25);
      const qTimeSpent = userAns?.timeSpent || 0;
      sectionBreakdown[subName].timeSpent += qTimeSpent;

      let status: 'CORRECT' | 'WRONG' | 'UNANSWERED' = 'UNANSWERED';
      let isCorrect: boolean | null = null;

      if (!selectedOpt) {
        unansweredCount++;
        sectionBreakdown[subName].unanswered++;
      } else if (selectedOpt === correctKey) {
        correctCount++;
        status = 'CORRECT';
        isCorrect = true;
        totalScore += m;
        sectionBreakdown[subName].correct++;
        sectionBreakdown[subName].score += m;
      } else {
        wrongCount++;
        status = 'WRONG';
        isCorrect = false;
        totalScore -= nm;
        sectionBreakdown[subName].wrong++;
        sectionBreakdown[subName].score -= nm;
      }

      return {
        questionId: qId,
        index: idx + 1,
        questionText: q.questionText,
        subjectName: subName,
        topicName: q.topicName || q.topic?.name || 'General',
        difficulty: q.difficulty || 'Moderate',
        marks: m,
        negativeMarks: nm,
        selectedOption: selectedOpt,
        correctOptionKey: correctKey,
        correctOptionText: correctText,
        isCorrect,
        status,
        explanation: q.explanation || 'Review concepts thoroughly for conceptual clarity.',
        shortcut: q.shortcut || null,
        timeSpent: qTimeSpent,
        isMarked: Boolean(userAns?.isMarked),
        isBookmarked: false,
        options: q.options || [],
      };
    });

    const attemptedTotal = correctCount + wrongCount;
    const accuracy = attemptedTotal > 0 ? parseFloat(((correctCount / attemptedTotal) * 100).toFixed(2)) : 0;
    const finalScore = Math.round(totalScore * 100) / 100;
    const totalMarks = test?.totalMarks || rawQuestions.length;
    const percentage = totalMarks > 0 ? parseFloat(((finalScore / totalMarks) * 100).toFixed(2)) : 0;

    Object.values(sectionBreakdown).forEach((sec: any) => {
      const secAttempted = sec.correct + sec.wrong;
      sec.accuracy = secAttempted > 0 ? Math.round((sec.correct / secAttempted) * 100) : 0;
      sec.score = Math.round(sec.score * 100) / 100;
    });

    const fullResult = {
      result: {
        attemptId,
        testId: test?.id || testId,
        testTitle: test?.title || 'Mock Examination',
        examName: test?.examName || 'Competitive Exam',
        examSlug: test?.examSlug || 'sbi-po',
        subjectName: test?.subjectName || 'Full Syllabus',
        durationMinutes: test?.duration || 60,
        totalMarks,
        negativeMarks: test?.negativeMarks ?? 0.25,
        startedAt: new Date(Date.now() - (timeTaken * 1000)).toISOString(),
        submittedAt: new Date().toISOString(),
        timeTaken,
        score: finalScore,
        percentage,
        accuracy,
        correctCount,
        wrongCount,
        unansweredCount,
        totalQuestions: rawQuestions.length,
        rank: null,
        percentile: null,
        totalTakers: null,
        highestScore: null,
        avgScore: null,
      },
      subjectAnalysis: Object.values(sectionBreakdown),
      questions: evaluatedQuestions,
    };

    return J({
      success: true,
      attemptId,
      status: 'COMPLETED',
      ...fullResult,
    });
  }

  // 10d. /api/attempts/:id — the edge is stateless and cannot restore a
  // server-side attempt, so this always shapes a FRESH attempt for the test
  // the id references (no fake "resumed" progress, no saved answers). An id
  // that references no known test is a 404, never another test's paper.
  if (pathname.startsWith('/api/attempts/')) {
    const attemptId = pathname.replace('/api/attempts/', '');
    const testId = parseTestIdFromAttempt(attemptId);
    const test = testId ? findTest(testId) : undefined;
    if (!test) {
      return fail(404, 'NOT_FOUND', 'Attempt not found.');
    }
    const rawQuestions = getQuestionsForTest(test);

    const qList = rawQuestions.map((q: any, idx: number) => ({
      questionId: q.id || q.questionId || `q-${idx + 1}`,
      order: q.order || idx + 1,
      questionText: q.questionText,
      questionType: q.questionType || 'MCQ',
      difficulty: q.difficulty || 'Moderate',
      marks: q.marks || 1,
      negativeMarks: q.negativeMarks ?? (test?.negativeMarks ?? 0.25),
      subjectName: q.subjectName || q.subject?.name || test?.subjectName || 'General',
      topicName: q.topicName || q.topic?.name || 'General',
      isBookmarked: false,
      options: (q.options || []).map((o: any) => ({
        id: o.id,
        optionKey: o.optionKey,
        optionText: o.optionText,
      })),
      selectedOption: null,
      isMarked: false,
      timeSpent: 0,
    }));

    const dur = test?.duration || 60;
    return J({
      success: true,
      attempt: {
        id: attemptId,
        testId: test?.id || testId,
        testTitle: test?.title || 'Mock Examination',
        examName: test?.examName || 'Competitive Exam',
        subjectName: test?.subjectName || 'Full Syllabus',
        durationMinutes: dur,
        totalDurationSeconds: dur * 60,
        remainingSeconds: dur * 60,
        elapsedSeconds: 0,
        status: 'IN_PROGRESS',
        startedAt: new Date().toISOString(),
        negativeMarks: test?.negativeMarks ?? 0.25,
        totalMarks: test?.totalMarks || 100,
        isPracticeMode: test?.testType === 'Practice',
        allowsInstantSolution: test?.testType === 'Practice' || test?.testType === 'Sectional',
      },
      questions: qList,
    });
  }

  // 11. /api/results/:id — C-1: the edge never stored this attempt, so there
  // is no result to show. 404 honestly instead of fabricating one (results
  // are returned synchronously by the submit endpoint above).
  if (pathname.startsWith('/api/results/')) {
    return fail(
      404,
      'NOT_FOUND',
      'Result not found: this stateless deployment does not store attempts, so results are only available from the submit response.'
    );
  }

  // 12. /api/gemini/personas & /api/gemini/chat
  if (pathname === '/api/gemini/personas') {
    return J({
      personas: [
        { id: 'exam-mentor', name: 'Exam Mentor', description: 'Holistic strategy, timetables & section management' },
        { id: 'quant-reasoning', name: 'Quant & Reasoning Master', description: 'Step-by-step proofs + 20-second shortcut tricks' },
        { id: 'quick-doubts', name: 'Lightning Doubts', description: 'Rapid formula verification & quick answers' },
        { id: 'question-explainer', name: 'Question Dissector', description: 'Option trap analysis & deep-dive solutions' },
      ],
      models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'],
    });
  }

  if (pathname === '/api/gemini/chat' && method === 'POST') {
    // H-10(c): the proxy spends the owner's paid API key, so it requires the
    // edge guest session, is rate-limited per IP, validates model + message
    // sizes, and sends the key via header — never as a ?key= URL parameter.
    const session = getGuestSession(request);
    if (!session) {
      return fail(
        401,
        'UNAUTHENTICATED',
        'A guest session is required to use the AI mentor on this deployment.'
      );
    }

    const clientIp =
      request.headers.get('CF-Connecting-IP') ||
      (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
      'unknown';
    if (!checkGeminiRateLimit(clientIp)) {
      return fail(429, 'RATE_LIMITED', 'Too many AI mentor requests. Please wait a minute and try again.');
    }

    let body: any = null;
    try {
      body = await request.json();
    } catch {
      return fail(400, 'VALIDATION_ERROR', 'Invalid JSON payload.');
    }

    const messages = body?.messages;
    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return fail(400, 'INVALID_INPUT', 'Messages array is required.');
    }
    if (messages.length > 20) {
      return fail(400, 'PAYLOAD_TOO_LARGE', 'Conversation history is too long. Please start a fresh topic.');
    }
    for (const msg of messages) {
      if (!msg?.content || typeof msg.content !== 'string' || msg.content.length > 2500) {
        return fail(400, 'PAYLOAD_TOO_LARGE', 'Message content exceeds maximum allowed length of 2500 characters.');
      }
    }

    const model = body.model || 'gemini-2.5-flash';
    if (!GEMINI_SUPPORTED_MODELS.includes(model)) {
      return fail(400, 'VALIDATION_ERROR', `Unsupported model: ${model}`);
    }
    const persona = body.persona || 'exam-mentor';
    const lastUserMsg = messages[messages.length - 1]?.content || 'Exam preparation strategy';

    const apiKey = (context.env as any)?.GEMINI_API_KEY;
    if (!apiKey) {
      return fail(
        501,
        'NOT_AVAILABLE_ON_EDGE',
        'GEMINI_API_KEY is not configured on this deployment.'
      );
    }

    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            contents: messages.map((m: any) => ({
              role: m.role === 'model' ? 'model' : 'user',
              parts: [{ text: m.content }],
            })),
          }),
        }
      );
      if (geminiRes.ok) {
        const geminiData: any = await geminiRes.json();
        const replyText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (replyText) {
          return J({
            success: true,
            reply: replyText,
            modelUsed: model,
          });
        }
      }
    } catch (err) {
      console.warn('Edge Gemini API call error:', err);
    }

    const fallbackReply = generatePedagogicalFallback(lastUserMsg, persona);
    return J({
      success: true,
      reply: fallbackReply,
      modelUsed: `${model}-mentor-engine`,
    });
  }

  // 12b. /api/gemini/models
  if (pathname === '/api/gemini/models') {
    return J({
      models: [
        {
          id: 'gemini-3.5-flash',
          name: 'Gemini 3.5 Flash (Recommended)',
          speed: 'Fast & Balanced',
          description: 'Best for general exam mentoring, syllabus queries, and comprehensive question explanations.',
          badge: 'General Tasks',
        },
        {
          id: 'gemini-3.1-pro-preview',
          name: 'Gemini 3.1 Pro Preview',
          speed: 'Deep Reasoning',
          description: 'Best for particularly complex tasks: advanced Data Interpretation, multi-variable logic puzzles, and mathematical proofs.',
          badge: 'Complex Tasks',
        },
        {
          id: 'gemini-3.1-flash-lite',
          name: 'Gemini 3.1 Flash Lite',
          speed: 'Ultra Fast',
          description: 'Best for tasks that should happen fast: quick formula lookups, vocabulary, grammar rules, and quick verification.',
          badge: 'Lightning Fast',
        },
        {
          id: 'gemini-2.5-flash',
          name: 'Gemini 2.5 Flash',
          speed: 'Balanced Fast',
          description: 'Standard fast multimodal model.',
          badge: 'Stable',
        },
      ],
      personas: [
        { id: 'exam-mentor', name: 'Exam Mentor & Strategist', icon: 'Sparkles' },
        { id: 'quant-reasoning', name: 'Quant & Reasoning Expert', icon: 'Brain' },
        { id: 'quick-doubts', name: 'Lightning Doubt Solver', icon: 'Zap' },
        { id: 'question-explainer', name: 'Question Dissector', icon: 'Target' },
      ],
    });
  }

  // 13. Fallback 404 for unhandled API endpoints (standard error shape).
  return fail(404, 'NOT_FOUND', 'Endpoint not implemented at edge; falling back to client router.');
}
