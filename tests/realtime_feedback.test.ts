import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAnswerFeedback, shouldRevealAnswerFeedback } from '../server/routes/attempts';
import { onRequest as edgeOnRequest } from '../functions/api/[[path]]';

describe('Real-Time Right/Wrong Answer Feedback & Explanation Engine', () => {
  it('reveals feedback only after explicit submission in Practice mode', () => {
    assert.equal(shouldRevealAnswerFeedback('Practice', true), true);
    assert.equal(shouldRevealAnswerFeedback('Practice', false), false);
    assert.equal(shouldRevealAnswerFeedback('Full Length', true), false);
    assert.equal(shouldRevealAnswerFeedback('Previous Year', true), false);
  });

  const mockOptions = [
    { id: 'opt-1', optionKey: 'A', optionText: 'Linear Search O(n)', isCorrect: false },
    { id: 'opt-2', optionKey: 'B', optionText: 'Binary Search O(log n)', isCorrect: true },
    { id: 'opt-3', optionKey: 'C', optionText: 'Bubble Sort O(n^2)', isCorrect: false },
    { id: 'opt-4', optionKey: 'D', optionText: 'Hash Table Lookup O(1)', isCorrect: false },
  ];

  const explanation = 'Binary search continuously divides the search interval in half.';
  const shortcut = 'Divide and conquer always produces O(log n) time complexity.';

  it('correct option selected: returns isCorrect = true, correct key, and full explanation', () => {
    const feedback = evaluateAnswerFeedback('B', mockOptions, explanation, shortcut);
    assert.ok(feedback !== null);
    assert.strictEqual(feedback.isCorrect, true);
    assert.strictEqual(feedback.correctOptionKey, 'B');
    assert.strictEqual(feedback.correctOptionText, 'Binary Search O(log n)');
    assert.strictEqual(feedback.explanation, explanation);
    assert.strictEqual(feedback.shortcut, shortcut);
  });

  it('wrong option selected: returns isCorrect = false and reveals correct option key', () => {
    const feedback = evaluateAnswerFeedback('A', mockOptions, explanation, shortcut);
    assert.ok(feedback !== null);
    assert.strictEqual(feedback.isCorrect, false);
    assert.strictEqual(feedback.correctOptionKey, 'B');
    assert.strictEqual(feedback.correctOptionText, 'Binary Search O(log n)');
    assert.strictEqual(feedback.explanation, explanation);
  });

  it('no option selected: returns null', () => {
    const feedback = evaluateAnswerFeedback(null, mockOptions, explanation, shortcut);
    assert.strictEqual(feedback, null);
  });

  it('gracefully handles missing optional explanation and shortcut', () => {
    const feedback = evaluateAnswerFeedback('B', mockOptions, null, null);
    assert.ok(feedback !== null);
    assert.strictEqual(feedback.isCorrect, true);
    assert.strictEqual(feedback.explanation, null);
    assert.strictEqual(feedback.shortcut, null);
  });
});

describe('Cloudflare Pages Edge API: Explicit Practice Answer Feedback', () => {
  async function postAttemptAnswer(attemptId: string, payload: Record<string, unknown>) {
    const request = new Request(`https://mock-test-abhi.pages.dev/api/attempts/${attemptId}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const response = await edgeOnRequest({ request, env: {} });
    const body = await response.json();
    return { status: response.status, body };
  }

  it('reveals feedback on explicit Submit Answer in Practice mode', async () => {
    const { status, body } = await postAttemptAnswer('att_test-bca-full-01_1000', {
      questionId: 'bca-dbms-q026',
      selectedOption: 'B',
      isMarked: false,
      timeSpent: 12,
      submitAnswer: true,
    });

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.ok(body.feedback !== null && typeof body.feedback === 'object');
    assert.equal(body.feedback.isCorrect, true);
    assert.equal(body.feedback.correctOptionKey, 'B');
    assert.ok(Boolean(body.feedback.explanation));
  });

  it('keeps feedback null during Practice auto-save when submitAnswer is omitted', async () => {
    const { status, body } = await postAttemptAnswer('att_test-bca-full-01_1000', {
      questionId: 'bca-dbms-q026',
      selectedOption: 'A',
      isMarked: false,
      timeSpent: 5,
    });

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.feedback, null);
  });

  it('never leaks feedback in timed Full Length exams even if submitAnswer is true', async () => {
    const { status, body } = await postAttemptAnswer('att_57990618-0b0b-47a6-a932-9fb0ff262fc5_1000', {
      questionId: 'eda228c6-648a-42f4-b5ea-da04d529b9b4',
      selectedOption: 'A',
      submitAnswer: true,
    });

    assert.equal(status, 200);
    assert.equal(body.success, true);
    assert.equal(body.feedback, null);
  });

  it('rejects explicit Practice submission for unknown questions or invalid options', async () => {
    const invalidOption = await postAttemptAnswer('att_test-bca-full-01_1000', {
      questionId: 'bca-dbms-q026',
      selectedOption: 'Z',
      submitAnswer: true,
    });
    assert.equal(invalidOption.status, 400);

    const unknownQuestion = await postAttemptAnswer('att_test-bca-full-01_1000', {
      questionId: 'non-existent-question-id',
      selectedOption: 'A',
      submitAnswer: true,
    });
    assert.equal(unknownQuestion.status, 400);
  });
});
