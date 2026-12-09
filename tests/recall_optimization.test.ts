import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  shouldRevealAnswerFeedback,
  shouldAutoSubmitOnSelect,
  shuffleItems,
  collectWrongQuestions,
} from '../src/lib/answerFeedback';
import { onRequest as edgeOnRequest } from '../functions/api/[[path]]';

describe('TDD: Real-Time Instant Solution, Recall & Option Balance Optimizations', () => {
  it('supports instant answer reveal on Practice and Sectional subject drills, never Full Length or Previous Year', () => {
    assert.equal(shouldRevealAnswerFeedback('Practice', true), true);
    assert.equal(shouldRevealAnswerFeedback('Sectional', true), true);
    assert.equal(shouldRevealAnswerFeedback('Sectional', false), false);
    assert.equal(shouldRevealAnswerFeedback('Full Length', true), false);
    assert.equal(shouldRevealAnswerFeedback('Previous Year', true), false);
  });

  it('auto-submits on option click ONLY when instant solution is supported and enabled', () => {
    assert.equal(shouldAutoSubmitOnSelect(true, true), true);
    assert.equal(shouldAutoSubmitOnSelect(true, false), false);
    assert.equal(shouldAutoSubmitOnSelect(false, true), false);
    assert.equal(shouldAutoSubmitOnSelect(false, false), false);
  });

  it('Edge API returns instant right/wrong feedback for Sectional BCA subject test (test-bca-dbms-100) when submitAnswer is true', async () => {
    const request = new Request('https://mock-test-abhi.pages.dev/api/attempts/att_test-bca-dbms-100_1000/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: 'bca-dbms-q002',
        selectedOption: 'A',
        isMarked: false,
        timeSpent: 4,
        submitAnswer: true,
      }),
    });
    const response = await edgeOnRequest({ request, env: {} });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.feedback !== null && typeof body.feedback === 'object');
    assert.equal(typeof body.feedback.isCorrect, 'boolean');
    assert.ok(Boolean(body.feedback.correctOptionKey));
    assert.ok(Boolean(body.feedback.explanation));
  });

  it('shuffleItems returns a permutation of the same items without mutating the input', () => {
    const input = ['A', 'B', 'C', 'D'];
    const copy = [...input];
    const out = shuffleItems(input, () => 0.1);
    assert.deepEqual(input, copy);
    assert.equal(out.length, input.length);
    assert.deepEqual([...out].sort(), [...input].sort());
  });

  it('collectWrongQuestions extracts only incorrectly answered questions for Retry Missed Only', () => {
    const qs = [
      { id: 'q1', options: [{ optionKey: 'A', isCorrect: true }, { optionKey: 'B', isCorrect: false }] },
      { id: 'q2', options: [{ optionKey: 'A', isCorrect: false }, { optionKey: 'B', isCorrect: true }] },
      { id: 'q3', options: [{ optionKey: 'A', isCorrect: true }, { optionKey: 'B', isCorrect: false }] },
    ];
    const selected = new Map<string, string>([
      ['q1', 'A'],
      ['q2', 'A'],
    ]);
    const missed = collectWrongQuestions(qs, selected);
    assert.deepEqual(missed.map((q) => q.id), ['q2']);
  });

  it('BCA 400 question bank in dbData.json has balanced A/B/C/D correct answers and subject Practice tests', () => {
    const dbPath = path.resolve(process.cwd(), 'src', 'lib', 'dbData.json');
    const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

    const bcaSubjects = ['sub-bca-501', 'sub-bca-502', 'sub-bca-503', 'sub-bca-504'];
    for (const subId of bcaSubjects) {
      const qs = db.questions.filter((q: any) => q.subjectId === subId);
      assert.equal(qs.length, 100, `Expected 100 questions for ${subId}`);
      const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
      for (const q of qs) {
        const correct = q.options.find((o: any) => o.isCorrect);
        assert.ok(correct, `Missing correct option in ${q.id}`);
        counts[correct.optionKey] = (counts[correct.optionKey] || 0) + 1;
      }
      for (const key of ['A', 'B', 'C', 'D']) {
        assert.ok(
          counts[key] >= 20 && counts[key] <= 30,
          `${subId} option ${key} count (${counts[key]}) is skewed; expected 20..30`
        );
      }
    }

    const q26 = db.questions.find((q: any) => q.id === 'bca-dbms-q026');
    assert.equal(q26?.options.find((o: any) => o.isCorrect)?.optionKey, 'B');

    const bcaPracticeTests = db.tests.filter(
      (t: any) => t.examId === 'bca-5th-sem-ccsu' && t.testType === 'Practice'
    );
    assert.ok(
      bcaPracticeTests.length >= 5,
      `Expected >= 5 BCA Practice tests (full + 4 subjects), found ${bcaPracticeTests.length}`
    );
  });
});
