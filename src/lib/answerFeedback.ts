export interface AnswerFeedback {
  isCorrect: boolean;
  correctOptionKey: string;
  correctOptionText: string;
  explanation: string | null;
  shortcut: string | null;
}

export interface FeedbackOption {
  optionKey: string;
  optionText: string;
  isCorrect: boolean;
}

const INSTANT_FEEDBACK_TEST_TYPES = new Set(['Practice', 'Sectional']);

/**
 * Reveals instant right/wrong feedback only when the user explicitly submits an
 * answer inside a Practice or Sectional drill. Full Length / Previous Year exams
 * must never leak keys early.
 */
export function shouldRevealAnswerFeedback(testType: string, submitAnswer: boolean): boolean {
  return INSTANT_FEEDBACK_TEST_TYPES.has(testType) && submitAnswer;
}

/**
 * Returns true when clicking an option should immediately evaluate and reveal
 * right/wrong feedback + explanation without a secondary Submit Answer click.
 */
export function shouldAutoSubmitOnSelect(
  allowsInstantSolution: boolean,
  instantFeedbackEnabled: boolean
): boolean {
  return allowsInstantSolution && instantFeedbackEnabled;
}

/**
 * Pure Fisher-Yates shuffle returning a new array without mutating input.
 */
export function shuffleItems<T>(
  items: readonly T[],
  randomFn: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Extracts only incorrectly answered questions from a topic/practice session
 * for targeted "Retry Missed Only" active recall loops.
 */
export function collectWrongQuestions<
  T extends {
    id?: string;
    questionId?: string;
    options: Array<{ optionKey: string; isCorrect?: boolean }>;
  },
>(questions: readonly T[], selectedMap: ReadonlyMap<string, string>): T[] {
  return questions.filter((q) => {
    const qId = q.id || q.questionId || '';
    const picked = selectedMap.get(qId);
    if (!picked) return false;
    const correct = q.options.find((o) => o.isCorrect);
    return Boolean(correct && correct.optionKey !== picked);
  });
}

export interface WrongQuestionRecordInput {
  questionId: string;
  questionText: string;
  difficulty?: string;
  marks?: number;
  negativeMarks?: number;
  explanation?: string | null;
  shortcut?: string | null;
  subjectName?: string;
  topicName?: string;
  examName?: string;
  correctOptionKey: string;
  correctOptionText: string;
  lastChosenOption: string;
  lastTestTitle?: string;
  options: Array<{ optionKey: string; optionText: string; isCorrect?: boolean }>;
}

/**
 * Persists a missed question to localStorage (`abhi_wrong_questions`) safely,
 * deduplicating by questionId and capping stored items.
 */
export function saveWrongQuestionLocally(entry: WrongQuestionRecordInput): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const existing = JSON.parse(localStorage.getItem('abhi_wrong_questions') || '[]');
    const record = {
      ...entry,
      difficulty: entry.difficulty || 'Moderate',
      marks: entry.marks ?? 1,
      negativeMarks: entry.negativeMarks ?? 0.25,
      explanation: entry.explanation || 'Review concepts thoroughly.',
      shortcut: entry.shortcut || null,
      subjectName: entry.subjectName || 'General',
      topicName: entry.topicName || 'General',
      examName: entry.examName || 'Competitive Exam',
      missCount: 1,
      lastAttemptDate: new Date().toISOString(),
      lastTestTitle: entry.lastTestTitle || 'Practice Drill',
    };
    const updated = [record, ...existing.filter((w: any) => w.questionId !== entry.questionId)].slice(0, 200);
    localStorage.setItem('abhi_wrong_questions', JSON.stringify(updated));
  } catch {
    // Ignore storage quota or SSR access errors
  }
}

/**
 * Evaluates a selected option against question options and builds structured feedback.
 */
export function evaluateAnswerFeedback(
  selectedOption: string | null | undefined,
  options: FeedbackOption[],
  explanation?: string | null,
  shortcut?: string | null
): AnswerFeedback | null {
  if (!selectedOption) return null;
  const correctOpt = options.find((o) => o.isCorrect);
  return {
    isCorrect: correctOpt ? correctOpt.optionKey === selectedOption : false,
    correctOptionKey: correctOpt?.optionKey || '',
    correctOptionText: correctOpt?.optionText || '',
    explanation: explanation || null,
    shortcut: shortcut || null,
  };
}
