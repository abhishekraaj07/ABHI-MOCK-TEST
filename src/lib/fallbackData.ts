/**
 * Fallback / Demo Data
 * 
 * This data is shown ONLY when the API server is unreachable.
 * These are synthetic placeholder entries and do NOT represent real users or scores.
 * @mock
 */

import { Exam, ExamDetail, SubjectDetail, TestSummary } from '../types';
import dbDataRaw from './dbData.json';

const dbData = dbDataRaw as {
  tests: any[];
  practiceCategories: any[];
  questions: any[];
  testsWithQuestions: any[];
};

export const FALLBACK_EXAMS: Exam[] = [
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

export const FALLBACK_TESTS = dbData.tests || [];
export const FALLBACK_PRACTICE_CATEGORIES = dbData.practiceCategories || [];
export const FALLBACK_QUESTIONS = dbData.questions || [];
export const FALLBACK_TESTS_WITH_QUESTIONS = dbData.testsWithQuestions || [];

export const FALLBACK_STATS = {
  totalExams: FALLBACK_EXAMS.length,
  totalTests: FALLBACK_TESTS.length || 31,
  totalQuestions: FALLBACK_QUESTIONS.length || 140,
  availabilityRate: '99.98%',
};

/**
 * Fallback leaderboard entries shown when API server is unreachable.
 * @mock
 * @fallback
 */
export const FALLBACK_LEADERBOARD = [
  { rank: 1, name: 'Ananya Sharma', score: 94.5, accuracy: 96, percentile: 99.8, avatar: 'AS' },
  { rank: 2, name: 'Rohan Verma', score: 91.0, accuracy: 93, percentile: 99.2, avatar: 'RV' },
  { rank: 3, name: 'Priya Patel', score: 88.75, accuracy: 91, percentile: 98.7, avatar: 'PP' },
  { rank: 4, name: 'Amit Kumar', score: 86.25, accuracy: 89, percentile: 97.9, avatar: 'AK' },
  { rank: 5, name: 'Sneha Roy', score: 84.5, accuracy: 88, percentile: 96.5, avatar: 'SR' },
  { rank: 6, name: 'You', score: 78.5, accuracy: 84, percentile: 92.1, avatar: 'ME', isUser: true },
];

/**
 * Fallback analytics overview metrics.
 * @mock
 * @fallback
 */
export const FALLBACK_ANALYTICS_OVERVIEW = {
  testsAttempted: 14,
  avgScore: 72.4,
  avgAccuracy: 84.6,
  totalTimeHours: 18.5,
  percentile: 88.3,
};

/**
 * Fallback weak areas list for candidate analytics.
 * @mock
 * @fallback
 */
export const FALLBACK_ANALYTICS_WEAK_AREAS = [
  { subject: 'Quantitative Aptitude', topic: 'Data Interpretation', accuracy: 52 },
  { subject: 'Reasoning Ability', topic: 'Floor & Flat Puzzles', accuracy: 58 },
  { subject: 'English Language', topic: 'Sentence Rearrangement', accuracy: 64 },
];

/**
 * Fallback dashboard performance trend points.
 * @mock
 * @fallback
 */
export const FALLBACK_DASHBOARD_TREND = [
  { index: 1, date: 'Prev', title: 'Diagnostic Drill', score: 72, accuracy: 80, percentage: 72 },
  { index: 2, date: 'Recent', title: 'Speed Test', score: 78.5, accuracy: 84.5, percentage: 78.5 },
];

/**
 * Fallback weak subjects analysis on the dashboard.
 * @mock
 * @fallback
 */
export const FALLBACK_DASHBOARD_WEAK_SUBJECTS = [
  { subject: 'Quantitative Aptitude', accuracy: 56.4, totalQuestions: 25 },
  { subject: 'Reasoning Ability', accuracy: 62.0, totalQuestions: 30 },
];

/**
 * Fallback AI recommendations on the candidate dashboard.
 * @mock
 * @fallback
 */
export const FALLBACK_DASHBOARD_RECOMMENDATIONS = [
  {
    title: 'Focus Drill: Quantitative Aptitude',
    reason: 'Your accuracy is currently 56.4% across 25 attempted questions.',
    action: 'Practice Topics',
    link: '/practice',
  },
  {
    title: 'Attempt Full-Length Mock Test',
    reason: 'Consistent timed pacing improves retention and sectional cutoffs.',
    action: 'Browse Mock Tests',
    link: '/mock-tests',
  },
];

/**
 * Fallback recent test attempts for new/empty candidate histories.
 * @mock
 * @fallback
 */
export const FALLBACK_RECENT_TESTS = [
  {
    attemptId: 'att_de94ec9c-7468-42bd-8206-20edf41c9295_recent',
    testId: 'de94ec9c-7468-42bd-8206-20edf41c9295',
    title: 'SBI PO Prelims Full Mock 1',
    examName: 'SBI PO',
    score: 78.5,
    totalMarks: 100,
    percentage: 78.5,
    accuracy: 84.5,
    status: 'COMPLETED',
    submittedAt: new Date().toISOString(),
  },
];

/**
 * Fallback Gemini AI personas for offline/demo chat assistance.
 * @mock
 * @fallback
 */
export const FALLBACK_GEMINI_PERSONAS = [
  { id: 'exam-mentor', name: 'Exam Mentor', description: 'Holistic strategy, timetables & section management' },
  { id: 'quant-reasoning', name: 'Quant & Reasoning Master', description: 'Step-by-step proofs + 20-second shortcut tricks' },
  { id: 'quick-doubts', name: 'Lightning Doubts', description: 'Rapid formula verification & quick answers' },
  { id: 'question-explainer', name: 'Question Dissector', description: 'Option trap analysis & deep-dive solutions' },
];

/**
 * Fallback supported Gemini AI models list.
 * @mock
 * @fallback
 */
export const FALLBACK_GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];

/**
 * Fallback admin overview statistics.
 * @mock
 * @fallback
 */
export const FALLBACK_ADMIN_STATS = {
  totalUsers: 148,
  totalAttempts: 1420,
  averagePlatformScore: 72.8,
  activeCandidates: 34,
  recentSignups: 12,
};

/**
 * Fallback admin user roster.
 * @mock
 * @fallback
 */
export const FALLBACK_ADMIN_USERS = [
  { id: 'u-1', name: 'Abhishek Kumar', email: 'abhishek@mocktest.com', role: 'ADMIN', createdAt: new Date().toISOString() },
];

// ==========================================
// EXAM DETAIL BUILDER (testsGrouped contract)
// ==========================================
export function getFallbackExamDetail(slugOrId: string): ExamDetail {
  const baseExam =
    FALLBACK_EXAMS.find((e) => e.slug === slugOrId || e.id === slugOrId) ||
    FALLBACK_EXAMS[0];

  const matchingTests = FALLBACK_TESTS.filter(
    (t: any) =>
      t.examSlug === baseExam.slug ||
      t.examId === baseExam.id ||
      (t.examName && t.examName.toLowerCase() === baseExam.name.toLowerCase())
  );

  const testsGrouped: {
    'Full Length': TestSummary[];
    'Sectional': TestSummary[];
    'Practice': TestSummary[];
    'Previous Year': TestSummary[];
  } = {
    'Full Length': [],
    'Sectional': [],
    'Practice': [],
    'Previous Year': [],
  };

  matchingTests.forEach((t: any) => {
    let typeKey: keyof typeof testsGrouped = 'Full Length';
    if (t.testType === 'Sectional' || t.testType === 'Subject Test') {
      typeKey = 'Sectional';
    } else if (t.testType === 'Practice') {
      typeKey = 'Practice';
    } else if (t.testType === 'Previous Year' || t.testType === 'PYQ') {
      typeKey = 'Previous Year';
    } else if (t.testType in testsGrouped) {
      typeKey = t.testType as keyof typeof testsGrouped;
    }
    testsGrouped[typeKey].push({
      id: t.id,
      title: t.title,
      description: t.description,
      examId: t.examId || baseExam.id,
      examName: t.examName || baseExam.name,
      examSlug: t.examSlug || baseExam.slug,
      subjectId: t.subjectId || null,
      subjectName: t.subjectName || 'Full Syllabus',
      testType: t.testType || 'Full Length',
      duration: t.duration || 60,
      totalMarks: t.totalMarks || 100,
      negativeMarks: t.negativeMarks ?? 0.25,
      difficulty: t.difficulty || 'Moderate',
      isPremium: Boolean(t.isPremium),
      questionCount: t.questionCount || 20,
      attemptCount: t.attemptCount || 0,
    });
  });

  const subjects: SubjectDetail[] = (baseExam.subjects || []).map((subName: string, idx: number) => {
    const qCount = (FALLBACK_QUESTIONS || []).filter((q: any) => {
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

  return {
    id: baseExam.id,
    name: baseExam.name,
    slug: baseExam.slug,
    category: baseExam.category,
    difficulty: baseExam.difficulty,
    description: baseExam.description,
    questionCount: baseExam.questionCount || 20,
    subjects,
    testsGrouped,
  };
}

// ==========================================
// TEST FILTERING HELPER
// ==========================================
export function filterFallbackTests(query: Record<string, string>): any[] {
  let list = [...FALLBACK_TESTS];

  const tab = query.tab;
  if (tab === 'Full Tests') {
    list = list.filter((t) => t.testType === 'Full Length');
  } else if (tab === 'Sectional') {
    list = list.filter((t) => t.testType === 'Sectional' || t.testType === 'Subject Test');
  } else if (tab === 'Free') {
    list = list.filter((t) => !t.isPremium);
  } else if (tab === 'Premium') {
    list = list.filter((t) => t.isPremium);
  } else if (tab === 'Practice') {
    list = list.filter((t) => t.testType === 'Practice');
  }

  const search = query.search?.toLowerCase().trim();
  if (search) {
    list = list.filter(
      (t) =>
        t.title?.toLowerCase().includes(search) ||
        t.description?.toLowerCase().includes(search) ||
        t.examName?.toLowerCase().includes(search)
    );
  }

  const exam = query.exam;
  if (exam && exam !== 'All') {
    list = list.filter((t) => t.examId === exam || t.examSlug === exam || t.examName === exam);
  }

  const difficulty = query.difficulty;
  if (difficulty && difficulty !== 'All') {
    list = list.filter((t) => t.difficulty?.toLowerCase() === difficulty.toLowerCase());
  }

  return list;
}

// ==========================================
// DAILY SPRINT QUIZ GENERATOR
// ==========================================
export function getFallbackDailyChallenge(): any {
  const today = new Date().toISOString().slice(0, 10);
  const title = `Daily Sprint Challenge — ${new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })}`;

  // Deterministically select 5 questions based on today's date
  const dateHash = today.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const shuffled = [...FALLBACK_QUESTIONS].sort(
    (a, b) =>
      ((a.id.charCodeAt(0) * dateHash) % 100) -
      ((b.id.charCodeAt(0) * dateHash) % 100)
  );

  const selectedQuestions = shuffled.slice(0, 5).map((q, idx) => ({
    id: q.id,
    order: idx + 1,
    questionText: q.questionText,
    difficulty: q.difficulty || 'Moderate',
    subjectName: q.subjectName || q.subject?.name || 'General',
    topicName: q.topicName || q.topic?.name || 'General',
    options: (q.options || []).map((opt: any) => ({
      id: opt.id,
      optionKey: opt.optionKey,
      optionText: opt.optionText,
    })),
    // Correct answers kept internal unless already attempted
    correctOptionKey: q.options?.find((o: any) => o.isCorrect)?.optionKey || 'A',
    explanation: q.explanation || 'Detailed solution will appear after submission.',
    shortcut: q.shortcut || null,
  }));

  // Check stored attempt
  let userAttempt = null;
  try {
    const raw = localStorage.getItem(`abhi_daily_attempt_${today}`);
    if (raw) {
      userAttempt = JSON.parse(raw);
    }
  } catch {}

  return {
    challenge: {
      id: `daily-${today}`,
      date: today,
      title,
      description: 'A 5-question high-yield rapid drill covering mixed sections to maintain your daily streak.',
      durationMinutes: 5,
      totalQuestions: 5,
      totalParticipants: 428 + (dateHash % 80),
    },
    questions: selectedQuestions,
    userAttempt,
  };
}

export function submitFallbackDailyChallenge(payload: {
  answers: Record<string, string>;
  timeTaken: number;
}): any {
  const today = new Date().toISOString().slice(0, 10);
  const challenge = getFallbackDailyChallenge();
  const rawAnswers: any = payload.answers || (payload as any).answerList || {};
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

  const solutions = challenge.questions.map((q: any) => {
    const userAnswer = answers[q.id] || null;
    const correctKey = q.correctOptionKey || 'A';
    let isCorrect = false;

    if (!userAnswer) {
      skippedCount++;
    } else if (userAnswer === correctKey) {
      isCorrect = true;
      correctCount++;
    } else {
      incorrectCount++;
    }

    return {
      questionId: q.id,
      questionText: q.questionText,
      options: q.options,
      userAnswer,
      correctAnswer: correctKey,
      isCorrect,
      explanation: q.explanation,
      shortcut: q.shortcut,
      subjectName: q.subjectName,
      topicName: q.topicName,
    };
  });

  const rawScore = correctCount * 1 - incorrectCount * 0.25;
  const score = Math.round(rawScore * 100) / 100;
  const accuracy = (correctCount + incorrectCount) > 0
    ? Math.round((correctCount / (correctCount + incorrectCount)) * 100)
    : 0;

  // Streak logic
  let currentStreak = 1;
  try {
    const streakKey = 'abhi_daily_streak_count';
    const lastDateKey = 'abhi_daily_last_date';
    const lastDate = localStorage.getItem(lastDateKey);
    const prevStreak = parseInt(localStorage.getItem(streakKey) || '0', 10);

    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (lastDate === yesterday) {
      currentStreak = prevStreak + 1;
    } else if (lastDate === today) {
      currentStreak = Math.max(1, prevStreak);
    } else {
      currentStreak = 1;
    }

    localStorage.setItem(streakKey, currentStreak.toString());
    localStorage.setItem(lastDateKey, today);
  } catch {}

  const resultAttempt = {
    id: `attempt-${Date.now()}`,
    score,
    accuracy,
    timeTaken: payload.timeTaken || 120,
    streak: currentStreak,
    completedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(`abhi_daily_attempt_${today}`, JSON.stringify(resultAttempt));
  } catch {}

  return {
    success: true,
    score,
    correctCount,
    incorrectCount,
    skippedCount,
    accuracy,
    timeTaken: payload.timeTaken,
    streak: currentStreak,
    rank: Math.floor(Math.random() * 25) + 3,
    totalParticipants: 450,
    solutions,
  };
}

// ==========================================
// TEST ENGINE ATTEMPTS & RESPONSES
export function startFallbackTestAttempt(testId: string): any {
  const testFull = FALLBACK_TESTS_WITH_QUESTIONS.find((t) => t.id === testId) ||
    FALLBACK_TESTS_WITH_QUESTIONS[0];

  const attemptId = `att_${testFull.id}_${Date.now()}`;

  const activeQuestions = (testFull.questions || []).map((q: any, idx: number) => ({
    questionId: q.id || q.questionId || `q-${idx + 1}`,
    id: q.id || q.questionId || `q-${idx + 1}`,
    order: q.order || idx + 1,
    questionText: q.questionText,
    questionType: q.questionType || 'MCQ',
    difficulty: q.difficulty || 'Moderate',
    marks: q.marks || 1,
    negativeMarks: q.negativeMarks || 0.25,
    subjectName: q.subjectName || 'General',
    topicName: q.topicName || 'General',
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

  const fullAttempt = {
    id: attemptId,
    testId: testFull.id,
    testTitle: testFull.title,
    examName: testFull.examName || 'Competitive Exam',
    subjectName: testFull.subjectName || 'Full Syllabus',
    durationMinutes: testFull.duration || 60,
    totalDurationSeconds: (testFull.duration || 60) * 60,
    remainingSeconds: (testFull.duration || 60) * 60,
    elapsedSeconds: 0,
    status: 'IN_PROGRESS',
    startedAt: new Date().toISOString(),
    negativeMarks: testFull.negativeMarks || 0.25,
    totalMarks: testFull.totalMarks || 100,
    isPracticeMode: testFull.testType === 'Practice',
    allowsInstantSolution: testFull.testType === 'Practice' || testFull.testType === 'Sectional',
    responses: {},
    questions: activeQuestions,
  };

  try {
    const existing = JSON.parse(localStorage.getItem('abhi_local_attempts') || '{}');
    existing[attemptId] = fullAttempt;
    localStorage.setItem('abhi_local_attempts', JSON.stringify(existing));
  } catch {}

  return {
    success: true,
    attemptId,
    attempt: fullAttempt,
    test: {
      id: testFull.id,
      title: testFull.title,
      duration: testFull.duration,
      totalMarks: testFull.totalMarks,
      negativeMarks: testFull.negativeMarks,
      difficulty: testFull.difficulty,
    },
    questions: activeQuestions,
  };
}

export function saveFallbackAttemptAnswer(
  attemptId: string,
  questionId: string,
  selectedOption: string | null,
  status = 'ANSWERED',
  timeSpentSeconds = 0
): any {
  try {
    const existing = JSON.parse(localStorage.getItem('abhi_local_attempts') || '{}');
    const attempt = existing[attemptId];
    if (attempt) {
      if (!attempt.responses) attempt.responses = {};
      attempt.responses[questionId] = {
        questionId,
        selectedOption,
        status,
        timeSpent: (attempt.responses[questionId]?.timeSpent || 0) + timeSpentSeconds,
        updatedAt: new Date().toISOString(),
      };
      existing[attemptId] = attempt;
      localStorage.setItem('abhi_local_attempts', JSON.stringify(existing));
    }
  } catch {}
  return { success: true };
}

export function submitFallbackTestAttempt(attemptId: string, _timeSpent = 0): any {
  let attempt: any = null;
  try {
    const existing = JSON.parse(localStorage.getItem('abhi_local_attempts') || '{}');
    attempt = existing[attemptId];
  } catch {}

  let parsedTestId = attempt?.testId;
  if (!parsedTestId && attemptId && attemptId.startsWith('att_')) {
    const parts = attemptId.split('_');
    if (parts.length >= 3 && parts[1] !== 'edge') {
      parsedTestId = parts.slice(1, parts.length - 1).join('_');
    }
  }

  const testFull =
    FALLBACK_TESTS_WITH_QUESTIONS.find((t) => t.id === parsedTestId || t.slug === parsedTestId) ||
    FALLBACK_TESTS_WITH_QUESTIONS.find((t) => t.id === attempt?.testId) ||
    FALLBACK_TESTS_WITH_QUESTIONS[0];

  const questionsList = (attempt?.questions || testFull.questions || []).map((q: any, idx: number) => ({
    ...q,
    questionId: q.questionId || q.id || `q-${idx + 1}`,
  }));

  const responses = attempt?.responses || {};
  let totalScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const sectionBreakdown: Record<string, any> = {};

  const reviewQuestions = questionsList.map((q: any, idx: number) => {
    const subName = q.subjectName || 'General';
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

    const userResp = responses[q.questionId] || responses[q.id];
    const correctOptionObj = q.options?.find((o: any) => o.isCorrect) || q.options?.[0];
    const correctOpt = correctOptionObj?.optionKey || 'A';
    const userSelected = userResp?.selectedOption || null;

    let qStatus: 'CORRECT' | 'WRONG' | 'UNANSWERED' = 'UNANSWERED';
    let isCorrect: boolean | null = null;

    if (!userSelected) {
      unattemptedCount++;
      sectionBreakdown[subName].unanswered++;
    } else if (userSelected === correctOpt) {
      correctCount++;
      qStatus = 'CORRECT';
      isCorrect = true;
      const m = q.marks || 1;
      totalScore += m;
      sectionBreakdown[subName].correct++;
      sectionBreakdown[subName].score += m;
    } else {
      incorrectCount++;
      qStatus = 'WRONG';
      isCorrect = false;
      const nm = q.negativeMarks || 0.25;
      totalScore -= nm;
      sectionBreakdown[subName].wrong++;
      sectionBreakdown[subName].score -= nm;
    }

    const tSpent = userResp?.timeSpent || 15;
    sectionBreakdown[subName].timeSpent += tSpent;

    return {
      questionId: q.questionId,
      index: idx + 1,
      questionText: q.questionText,
      subjectName: subName,
      topicName: q.topicName || 'General',
      difficulty: q.difficulty || 'Moderate',
      marks: q.marks || 1,
      negativeMarks: q.negativeMarks || 0.25,
      selectedOption: userSelected,
      correctOptionKey: correctOpt,
      correctOptionText: correctOptionObj?.optionText || '',
      isCorrect,
      status: qStatus,
      explanation: q.explanation || 'Review concepts thoroughly for better conceptual clarity.',
      timeSpent: tSpent,
      isMarked: Boolean(userResp?.isMarked),
      isBookmarked: false,
      options: q.options || [],
    };
  });

  const attemptedTotal = correctCount + incorrectCount;
  const accuracy = attemptedTotal > 0 ? Math.round((correctCount / attemptedTotal) * 100) : 0;
  const finalScore = Math.max(0, Math.round(totalScore * 100) / 100);
  const totalMarks = testFull.totalMarks || 100;
  const percentage = Math.round((finalScore / totalMarks) * 100);
  const percentile = Math.min(99.4, Math.max(45, Math.round((percentage * 1.05) * 10) / 10));

  // Compute accuracy for sections
  Object.values(sectionBreakdown).forEach((sec: any) => {
    const secAttempted = sec.correct + sec.wrong;
    sec.accuracy = secAttempted > 0 ? Math.round((sec.correct / secAttempted) * 100) : 0;
    sec.score = Math.round(sec.score * 100) / 100;
  });

  const wrongCount = incorrectCount;
  const unansweredCount = unattemptedCount;

  const fullResult = {
    result: {
      attemptId,
      testId: testFull.id,
      testTitle: testFull.title,
      examName: testFull.examName || 'Competitive Exam',
      examSlug: testFull.examSlug || 'sbi-po',
      subjectName: testFull.subjectName || 'Full Syllabus',
      durationMinutes: testFull.duration || 60,
      totalMarks,
      negativeMarks: testFull.negativeMarks || 0.25,
      startedAt: attempt?.startedAt || new Date(Date.now() - 3600000).toISOString(),
      submittedAt: new Date().toISOString(),
      timeTaken: Math.min(testFull.duration * 60, 1800),
      score: finalScore,
      percentage,
      accuracy,
      correctCount,
      wrongCount,
      unansweredCount,
      totalQuestions: questionsList.length,
      rank: Math.floor(Math.random() * 30) + 10,
      percentile,
      totalTakers: 1420,
      highestScore: Math.round(totalMarks * 0.94),
      avgScore: Math.round(totalMarks * 0.58),
    },
    subjectAnalysis: Object.values(sectionBreakdown),
    questions: reviewQuestions,
  };

  try {
    const results = JSON.parse(localStorage.getItem('abhi_local_results') || '{}');
    results[attemptId] = fullResult;
    localStorage.setItem('abhi_local_results', JSON.stringify(results));

    // Save to test history
    const existingHistory = JSON.parse(localStorage.getItem('abhi_test_history') || '[]');
    const historyItem = {
      id: attemptId,
      testId: testFull.id,
      testTitle: testFull.title,
      examName: testFull.examName || 'Competitive Exam',
      subjectName: testFull.subjectName || 'Full Syllabus',
      status: 'COMPLETED',
      score: finalScore,
      totalMarks,
      percentage,
      accuracy,
      startedAt: attempt?.startedAt || new Date(Date.now() - 3600000).toISOString(),
      submittedAt: new Date().toISOString(),
      durationMinutes: testFull.duration || 60,
      timeTaken: Math.min(testFull.duration * 60, 1800),
    };
    const updatedHistory = [historyItem, ...existingHistory.filter((h: any) => h.id !== attemptId)];
    localStorage.setItem('abhi_test_history', JSON.stringify(updatedHistory));

    // Save wrong questions to mistake notebook
    const wrongQuestions = reviewQuestions
      .filter((q: any) => q.status === 'WRONG')
      .map((q: any) => ({
        questionId: q.questionId,
        questionText: q.questionText,
        difficulty: q.difficulty || 'Moderate',
        marks: q.marks || 1,
        negativeMarks: q.negativeMarks || 0.25,
        explanation: q.explanation || 'Detailed solution will appear after test completion.',
        shortcut: null,
        subjectName: q.subjectName,
        topicName: q.topicName,
        examName: testFull.examName || 'Competitive Exam',
        correctOptionKey: q.correctOptionKey,
        correctOptionText: q.correctOptionText,
        lastChosenOption: q.selectedOption,
        missCount: 1,
        lastAttemptDate: new Date().toISOString(),
        lastTestTitle: testFull.title,
        options: q.options || [],
      }));
    if (wrongQuestions.length > 0) {
      const existingWrongs = JSON.parse(localStorage.getItem('abhi_wrong_questions') || '[]');
      const newWrongs = [...wrongQuestions, ...existingWrongs.filter((w: any) => !wrongQuestions.some((nw: any) => nw.questionId === w.questionId))];
      localStorage.setItem('abhi_wrong_questions', JSON.stringify(newWrongs));
    }
  } catch {}

  return fullResult;
}

export function getFallbackTestResult(attemptId: string): any {
  try {
    const results = JSON.parse(localStorage.getItem('abhi_local_results') || '{}');
    if (results[attemptId]) {
      const r = results[attemptId];
      if (r.result && r.result.result) {
        return {
          result: r.result.result,
          subjectAnalysis: r.subjectAnalysis || r.result.subjectAnalysis || [],
          questions: r.questions || r.result.questions || [],
        };
      }
      return r;
    }
  } catch {}

  // Generate a realistic full result
  return submitFallbackTestAttempt(attemptId);
}
