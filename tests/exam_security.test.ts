import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { onRequest as edgeOnRequest } from '../functions/api/[[path]]';
import dbDataRaw from '../src/lib/dbData.json';

/**
 * Exam-security tests — rewritten (audit Tests F-01).
 *
 * The previous version of this file imported NO production code: it
 * re-implemented sanitisation / timer / idempotency / IDOR logic inline and
 * asserted against itself, so it could never fail. Every test below drives
 * the REAL Cloudflare Pages edge handler (`onRequest` from
 * `functions/api/[[path]].ts`) with real `Request` objects — the same
 * harness pattern as tests/realtime_feedback.test.ts — and derives its
 * ground truth (tests, questions, correct option keys, marks) from the
 * shipped question bank (`src/lib/dbData.json`) instead of hard-coded
 * answer keys (audit Tests F-04).
 *
 * Contracts asserted here (edge):
 *  - Timed-attempt payloads never contain isCorrect / explanation / shortcut.
 *  - Practice feedback is null until an explicit submit, then matches the
 *    real key in dbData.
 *  - GET /api/practice/topics/:id carries NO isCorrect / explanation, and
 *    POST /api/practice/answer { questionId, selectedOptionKey } returns
 *    { success, feedback: { isCorrect, correctOptionKey, explanation, shortcut } }.
 *  - /api/admin/* is locked down (404) and leaks no answer keys.
 *  - Submit scores the answers actually sent (no fabricated idx%2 results)
 *    and reports rank / percentile as null (no invented cohort stats).
 *  - Unknown test / exam / attempt ids return 404, not fabricated content.
 *  - /api/auth/me accepts only the edge-issued guest cookie format.
 *  - POST /api/auth/firebase-sync is retired: 501 with code AUTH_MIGRATED.
 */

const dbData = dbDataRaw as {
  tests: any[];
  practiceCategories: any[];
  questions: any[];
  testsWithQuestions: any[];
};

const BASE = 'https://mock-test-abhi.pages.dev';

async function edge(path: string, init: RequestInit = {}) {
  const request = new Request(`${BASE}${path}`, init);
  const response = await edgeOnRequest({ request, env: {} });
  const text = await response.text();
  let body: any = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  return { status: response.status, body, text, headers: response.headers };
}

function correctKeyOf(question: any): string {
  const correct = (question.options || []).find((o: any) => o.isCorrect);
  assert.ok(correct, `dbData question ${question.id} must have a correct option`);
  return correct.optionKey;
}

function wrongKeyOf(question: any): string {
  const wrong = (question.options || []).find((o: any) => !o.isCorrect);
  assert.ok(wrong, `dbData question ${question.id} must have a wrong option`);
  return wrong.optionKey;
}

function testMeta(testId: string): any {
  return (dbData.tests || []).find((t: any) => t.id === testId) || {};
}

/** Expected score for a set of answers, computed from dbData ground truth. */
function expectedScore(
  testWithQuestions: any,
  answers: Map<string, string>
): { score: number; correct: number; wrong: number; unanswered: number } {
  const meta = testMeta(testWithQuestions.id);
  let score = 0;
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  for (const q of testWithQuestions.questions) {
    const selected = answers.get(q.id);
    if (!selected) {
      unanswered++;
    } else if (selected === correctKeyOf(q)) {
      correct++;
      score += q.marks || 1;
    } else {
      wrong++;
      score -= q.negativeMarks ?? meta.negativeMarks ?? 0.25;
    }
  }
  return { score: Math.round(score * 100) / 100, correct, wrong, unanswered };
}

const timedTest = (dbData.testsWithQuestions || []).find(
  (t: any) => t.testType === 'Full Length' && Array.isArray(t.questions) && t.questions.length > 0
);
assert.ok(timedTest, 'dbData must contain a Full Length test with questions');

const practiceTest = (dbData.testsWithQuestions || []).find(
  (t: any) => t.testType === 'Practice' && Array.isArray(t.questions) && t.questions.length > 0
);
assert.ok(practiceTest, 'dbData must contain a Practice test with questions');

// Smallest test in the bank — keeps the submit-scoring tests fast and the
// hand-computed expectation easy to audit.
const smallestTest = [...(dbData.testsWithQuestions || [])]
  .filter((t: any) => Array.isArray(t.questions) && t.questions.length >= 3)
  .sort((a: any, b: any) => a.questions.length - b.questions.length)[0];
assert.ok(smallestTest, 'dbData must contain a test with at least 3 questions');

describe('Exam security — real edge handler (onRequest) driven tests', () => {
  it('timed (Full Length) attempt fetched from the edge contains no answer keys, explanations or shortcuts before submit', async () => {
    const started = await edge(`/api/tests/${timedTest.id}/start`, { method: 'POST' });
    assert.equal(started.status, 200);
    assert.equal(started.body.success, true);
    const attemptId: string = started.body.attemptId;
    assert.ok(attemptId, 'start must return an attemptId');

    const fetched = await edge(`/api/attempts/${attemptId}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.success, true);
    const questions: any[] = fetched.body.questions || [];
    assert.ok(questions.length > 0, 'attempt must return questions');
    for (const q of questions) {
      assert.equal('explanation' in q, false, `question ${q.questionId} leaked explanation`);
      assert.equal('shortcut' in q, false, `question ${q.questionId} leaked shortcut`);
      for (const opt of q.options || []) {
        assert.equal('isCorrect' in opt, false, `question ${q.questionId} leaked isCorrect`);
      }
    }
    assert.equal(fetched.text.includes('"isCorrect"'), false, 'raw payload must not contain isCorrect');
  });

  it('practice attempt withholds feedback on auto-save and reveals the real dbData key only on explicit submit', async () => {
    const question = practiceTest.questions[0];
    const attemptId = `att_${practiceTest.id}_1000`;
    const postAnswer = (selectedOption: string, submitAnswer?: boolean) =>
      edge(`/api/attempts/${attemptId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: question.id,
          selectedOption,
          isMarked: false,
          timeSpent: 5,
          ...(submitAnswer === undefined ? {} : { submitAnswer }),
        }),
      });

    // Auto-save (no submitAnswer): feedback must stay null even for the
    // correct option.
    const autosaved = await postAnswer(correctKeyOf(question));
    assert.equal(autosaved.status, 200);
    assert.equal(autosaved.body.feedback, null);

    // Explicit submit with a WRONG option: feedback must say so and reveal
    // the real correct key from dbData.
    const submittedWrong = await postAnswer(wrongKeyOf(question), true);
    assert.equal(submittedWrong.status, 200);
    assert.ok(submittedWrong.body.feedback, 'explicit submit must return feedback in Practice mode');
    assert.equal(submittedWrong.body.feedback.isCorrect, false);
    assert.equal(submittedWrong.body.feedback.correctOptionKey, correctKeyOf(question));

    // Explicit submit with the CORRECT option: feedback must confirm it.
    const submittedCorrect = await postAnswer(correctKeyOf(question), true);
    assert.equal(submittedCorrect.status, 200);
    assert.equal(submittedCorrect.body.feedback.isCorrect, true);
    assert.equal(submittedCorrect.body.feedback.correctOptionKey, correctKeyOf(question));
  });

  it('GET /api/practice/topics/:id strips isCorrect and explanation from every question', async () => {
    const sample = (dbData.questions || []).find(
      (q: any) => typeof q.topicId === 'string' && q.topicId.startsWith('top-')
    );
    assert.ok(sample, 'dbData must contain a question with a practice topicId');

    const res = await edge(`/api/practice/topics/${sample.topicId}`);
    assert.equal(res.status, 200);
    const questions: any[] = res.body.questions || [];
    assert.ok(questions.length > 0, 'practice topic must return questions');
    for (const q of questions) {
      assert.equal('explanation' in q, false, `practice question ${q.id} leaked explanation`);
      assert.equal('shortcut' in q, false, `practice question ${q.id} leaked shortcut`);
      for (const opt of q.options || []) {
        assert.equal('isCorrect' in opt, false, `practice question ${q.id} leaked isCorrect`);
      }
    }
    assert.equal(res.text.includes('"isCorrect"'), false, 'raw practice payload must not contain isCorrect');
  });

  it('POST /api/practice/answer grades the selected option against the real key stored in dbData', async () => {
    const question = (dbData.questions || []).find(
      (q: any) => typeof q.topicId === 'string' && q.topicId.startsWith('top-')
    );
    assert.ok(question, 'dbData must contain a practice question');
    const correctKey = correctKeyOf(question);

    const correctRes = await edge('/api/practice/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId: question.id, selectedOptionKey: correctKey }),
    });
    assert.equal(correctRes.status, 200);
    assert.equal(correctRes.body.success, true);
    assert.ok(correctRes.body.feedback, 'practice answer must return feedback');
    assert.equal(correctRes.body.feedback.isCorrect, true);
    assert.equal(correctRes.body.feedback.correctOptionKey, correctKey);
    if (question.explanation) {
      assert.equal(correctRes.body.feedback.explanation, question.explanation);
    }

    const wrongRes = await edge('/api/practice/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId: question.id, selectedOptionKey: wrongKeyOf(question) }),
    });
    assert.equal(wrongRes.status, 200);
    assert.equal(wrongRes.body.feedback.isCorrect, false);
    assert.equal(wrongRes.body.feedback.correctOptionKey, correctKey);
  });

  it('GET /api/admin/questions returns 404 and exposes no answer keys', async () => {
    const res = await edge('/api/admin/questions');
    assert.equal(res.status, 404, 'edge admin endpoints must be locked down (404)');
    assert.equal(res.text.includes('"isCorrect"'), false, 'admin response must not contain answer keys');
    assert.equal(res.body?.questions, undefined, 'admin response must not return the question bank');
  });

  it('edge submit scores an all-correct submission exactly as hand-computed from dbData, with rank/percentile null', async () => {
    const answers = new Map<string, string>(
      smallestTest.questions.map((q: any) => [q.id, correctKeyOf(q)])
    );
    const expected = expectedScore(smallestTest, answers);
    assert.equal(expected.correct, smallestTest.questions.length);

    const res = await edge(`/api/attempts/att_${smallestTest.id}_2000/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: [...answers].map(([questionId, selectedOption]) => ({ questionId, selectedOption })),
        timeTaken: 120,
      }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    const result = res.body.result || {};
    assert.equal(result.correctCount, expected.correct);
    assert.equal(result.wrongCount, 0);
    assert.equal(result.unansweredCount, 0);
    assert.equal(result.score, expected.score);
    // No fabricated cohort statistics: with no real cohort at the edge,
    // rank and percentile must be null, not invented numbers.
    assert.equal(result.rank, null, 'rank must be null (no fabricated rank)');
    assert.equal(result.percentile, null, 'percentile must be null (no fabricated percentile)');
  });

  it('edge submit scores a mixed submission (1 correct, 1 wrong, rest unanswered) exactly as hand-computed from dbData', async () => {
    const [q1, q2] = smallestTest.questions;
    const answers = new Map<string, string>([
      [q1.id, correctKeyOf(q1)],
      [q2.id, wrongKeyOf(q2)],
    ]);
    const expected = expectedScore(smallestTest, answers);
    assert.equal(expected.correct, 1);
    assert.equal(expected.wrong, 1);
    assert.equal(expected.unanswered, smallestTest.questions.length - 2);

    const res = await edge(`/api/attempts/att_${smallestTest.id}_3000/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: [...answers].map(([questionId, selectedOption]) => ({ questionId, selectedOption })),
        timeTaken: 60,
      }),
    });
    assert.equal(res.status, 200);
    const result = res.body.result || {};
    assert.equal(result.correctCount, expected.correct);
    assert.equal(result.wrongCount, expected.wrong);
    assert.equal(result.unansweredCount, expected.unanswered);
    assert.equal(result.score, expected.score);
    assert.equal(result.rank, null, 'rank must be null (no fabricated rank)');
    assert.equal(result.percentile, null, 'percentile must be null (no fabricated percentile)');
  });

  it('GET /api/auth/me rejects a forged token cookie (token=anything returns no user)', async () => {
    const res = await edge('/api/auth/me', { headers: { Cookie: 'token=anything' } });
    assert.equal(res.status, 401, 'a forged cookie must not authenticate');
    assert.ok(!res.body?.user, 'a forged cookie must not return a user');
  });

  it('GET /api/auth/me accepts the real guest cookie issued by POST /api/auth/guest-session', async () => {
    const guest = await edge('/api/auth/guest-session', { method: 'POST' });
    assert.equal(guest.status, 201);
    assert.equal(guest.body.success, true);
    assert.equal(guest.body.user?.isGuest, true);
    const setCookie = guest.headers.get('set-cookie') || '';
    const cookiePair = setCookie.split(';')[0];
    assert.ok(cookiePair.startsWith('token='), 'guest-session must set a token cookie');
    assert.ok(cookiePair.length > 'token='.length, 'guest cookie must carry a token value');

    const me = await edge('/api/auth/me', { headers: { Cookie: cookiePair } });
    assert.equal(me.status, 200);
    assert.ok(me.body?.user, 'the edge-issued guest cookie must return the guest user');
    assert.equal(me.body.user.isGuest, true);
  });

  it('unknown test, exam and attempt ids return 404 instead of fabricated fallback content', async () => {
    const unknownTest = await edge('/api/tests/definitely-unknown-test-id');
    assert.equal(unknownTest.status, 404, 'unknown test id must 404');

    const unknownExam = await edge('/api/exams/definitely-unknown-exam');
    assert.equal(unknownExam.status, 404, 'unknown exam id must 404');

    const unknownAttempt = await edge('/api/attempts/attempt-that-does-not-exist');
    assert.equal(unknownAttempt.status, 404, 'unknown attempt id must 404');
  });

  it('POST /api/auth/firebase-sync is retired: 501 with code AUTH_MIGRATED (Firebase replaced by Supabase)', async () => {
    const res = await edge('/api/auth/firebase-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'any-token', email: 'user@example.com' }),
    });
    assert.equal(res.status, 501, 'retired firebase-sync endpoint must return 501');
    assert.ok(
      res.text.includes('AUTH_MIGRATED'),
      'retired firebase-sync response must carry code AUTH_MIGRATED'
    );
  });
});
