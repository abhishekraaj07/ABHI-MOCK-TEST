import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from '../contexts/RouterContext';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  XCircle,
  ChevronRight,
  ChevronLeft,
  Flag,
  Shuffle,
  RotateCcw,
  Lightbulb,
} from 'lucide-react';
import { QuestionReportModal } from '../components/QuestionReportModal';
import { logger } from '../lib/logger';
import { collectWrongQuestions, saveWrongQuestionLocally, shuffleItems } from '../lib/answerFeedback';

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];

function prepareDrillQuestions(rawQuestions: any[], shouldShuffle: boolean) {
  const ordered = shouldShuffle ? shuffleItems(rawQuestions) : [...rawQuestions];
  return ordered.map((q) => {
    const rawOpts = Array.isArray(q.options) ? q.options : [];
    const arrangedOpts = shouldShuffle ? shuffleItems(rawOpts) : rawOpts;
    return {
      ...q,
      options: arrangedOpts.map((opt: any, i: number) => ({
        ...opt,
        optionKey: OPTION_LABELS[i] || opt.optionKey,
      })),
    };
  });
}

export const TopicPracticePage: React.FC<{ topicId: string }> = ({ topicId }) => {
  const [topicMeta, setTopicMeta] = useState<any>(null);
  const [rawQuestions, setRawQuestions] = useState<any[]>([]);
  const [drillQuestions, setDrillQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffleMode, setShuffleMode] = useState(true);
  const [showSummary, setShowSummary] = useState(false);

  const [selectedMap, setSelectedMap] = useState<Map<string, string>>(new Map());
  const [bookmarkedSet, setBookmarkedSet] = useState<Set<string>>(new Set());
  const [reportingQuestion, setReportingQuestion] = useState<any | null>(null);

  useEffect(() => {
    async function loadTopic() {
      try {
        const token = localStorage.getItem('abhi_token');
        const headers: Record<string, string> = {};
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch(`/api/practice/topics/${topicId}`, {
          headers,
          credentials: 'include',
        });

        if (res.ok) {
          const json = await res.json();
          setTopicMeta(json.topic);
          const qs = json.questions || [];
          setRawQuestions(qs);
          setDrillQuestions(prepareDrillQuestions(qs, true));
          const bSet = new Set<string>();
          qs.forEach((q: any) => {
            if (q.isBookmarked) bSet.add(q.id);
          });
          setBookmarkedSet(bSet);
        }
      } catch (e) {
        logger.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadTopic();
  }, [topicId]);

  const recordWrongLocally = useCallback(
    (question: any, chosenKey: string) => {
      const correctOpt = question.options.find((o: any) => o.isCorrect);
      saveWrongQuestionLocally({
        questionId: question.id,
        questionText: question.questionText,
        difficulty: question.difficulty,
        explanation: question.explanation,
        shortcut: question.shortcut,
        subjectName: question.subjectName || topicMeta?.subjectName || 'BCA 5th Sem',
        topicName: topicMeta?.name || 'Topic Drill',
        examName: 'BCA 5th Semester',
        correctOptionKey: correctOpt?.optionKey || 'A',
        correctOptionText: correctOpt?.optionText || '',
        lastChosenOption: chosenKey,
        lastTestTitle: topicMeta?.name || 'Topic Practice',
        options: question.options,
      });
    },
    [topicMeta]
  );

  const handleSelectOption = useCallback(
    (question: any, optionKey: string) => {
      if (selectedMap.has(question.id)) return;
      setSelectedMap((prev) => new Map(prev).set(question.id, optionKey));
      const pickedOpt = question.options.find((o: any) => o.optionKey === optionKey);
      if (pickedOpt && !pickedOpt.isCorrect) {
        recordWrongLocally(question, optionKey);
      }
    },
    [selectedMap, recordWrongLocally]
  );

  const handleToggleBookmark = async (qId: string) => {
    try {
      const token = localStorage.getItem('abhi_token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ questionId: qId }),
      });
      if (res.ok) {
        const json = await res.json();
        setBookmarkedSet((prev) => {
          const next = new Set(prev);
          if (json.bookmarked) next.add(qId);
          else next.delete(qId);
          return next;
        });
      }
    } catch (e) {
      logger.error(e);
    }
  };

  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    drillQuestions.forEach((q) => {
      const choice = selectedMap.get(q.id);
      if (!choice) return;
      const opt = q.options.find((o: any) => o.optionKey === choice);
      if (opt?.isCorrect) correct++;
      else wrong++;
    });
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    return { correct, wrong, attempted, accuracy };
  }, [drillQuestions, selectedMap]);

  const missedQuestions = useMemo(
    () => collectWrongQuestions(drillQuestions, selectedMap),
    [drillQuestions, selectedMap]
  );

  const startDeck = (questions: any[], shuffle: boolean) => {
    setDrillQuestions(prepareDrillQuestions(questions, shuffle));
    setSelectedMap(new Map());
    setCurrentIndex(0);
    setShowSummary(false);
  };

  const handleToggleShuffle = () => {
    const next = !shuffleMode;
    setShuffleMode(next);
    startDeck(rawQuestions, next);
  };

  // Keyboard speed-run: 1-4 or A-D picks option, Enter / ArrowRight advances
  useEffect(() => {
    if (loading || showSummary || reportingQuestion || drillQuestions.length === 0) return;
    const currentQ = drillQuestions[currentIndex];
    if (!currentQ) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const keyUpper = e.key.toUpperCase();
      const numIdx = ['1', '2', '3', '4', '5'].indexOf(e.key);
      const letterIdx = OPTION_LABELS.indexOf(keyUpper);
      const optIdx = numIdx >= 0 ? numIdx : letterIdx;

      if (optIdx >= 0 && currentQ.options[optIdx] && !selectedMap.has(currentQ.id)) {
        e.preventDefault();
        handleSelectOption(currentQ, currentQ.options[optIdx].optionKey);
      } else if (e.key === 'ArrowRight' || (e.key === 'Enter' && selectedMap.has(currentQ.id))) {
        e.preventDefault();
        if (currentIndex < drillQuestions.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          setShowSummary(true);
        }
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        e.preventDefault();
        setCurrentIndex((prev) => prev - 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loading, showSummary, reportingQuestion, drillQuestions, currentIndex, selectedMap, handleSelectOption]);

  if (loading) {
    return <div className="py-20 text-center text-sm opacity-60">Loading practice drills...</div>;
  }

  if (!topicMeta || drillQuestions.length === 0) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center space-y-4">
        <h2 className="font-serif text-2xl font-bold">No Questions Found</h2>
        <p className="text-xs opacity-70">This practice module does not have active questions yet.</p>
        <Link href="/practice" className="inline-block rounded bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white">
          Back to Practice Index
        </Link>
      </div>
    );
  }

  if (showSummary) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12 space-y-6">
        <div className="rounded border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 space-y-5">
          <div className="space-y-1 border-b border-[var(--line)] pb-4">
            <div className="text-xs font-mono text-[var(--accent)] font-semibold">
              {drillQuestions[0]?.subjectName} • {topicMeta.name}
            </div>
            <h1 className="font-serif text-2xl font-bold text-[var(--ink)]">
              Recall Drill Complete
            </h1>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center font-mono">
            <div className="rounded border border-[var(--line)] bg-[var(--paper)] p-3">
              <div className="text-[10px] uppercase opacity-60">Correct</div>
              <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{stats.correct}</div>
            </div>
            <div className="rounded border border-[var(--line)] bg-[var(--paper)] p-3">
              <div className="text-[10px] uppercase opacity-60">Missed</div>
              <div className="text-xl font-bold text-rose-600 dark:text-rose-400">{missedQuestions.length}</div>
            </div>
            <div className="rounded border border-[var(--line)] bg-[var(--paper)] p-3">
              <div className="text-[10px] uppercase opacity-60">Accuracy</div>
              <div className="text-xl font-bold text-[var(--accent)]">{stats.accuracy}%</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => startDeck(missedQuestions, true)}
                className="rounded bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)] flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} /> Retry Missed Only ({missedQuestions.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => startDeck(rawQuestions, shuffleMode)}
              className="rounded border border-[var(--line)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--paper)] cursor-pointer"
            >
              Restart Full Drill
            </button>
            <Link
              href="/practice"
              className="rounded border border-[var(--line)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--paper)]"
            >
              All Topics
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = drillQuestions[currentIndex];
  const userChoice = selectedMap.get(currentQ.id);
  const correctOpt = currentQ.options.find((o: any) => o.isCorrect);
  const hasAnswered = Boolean(userChoice);
  const isUserRight = Boolean(userChoice && correctOpt && userChoice === correctOpt.optionKey);

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 space-y-6">
      {/* Top Nav */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/practice"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
        >
          <ArrowLeft size={14} /> Back to practice modules
        </Link>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Right: {stats.correct}</span>
          <span className="text-rose-600 dark:text-rose-400 font-semibold">Wrong: {stats.wrong}</span>
          <span className="opacity-70">
            Q {currentIndex + 1}/{drillQuestions.length}
          </span>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--line)] pb-4">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[var(--accent)] font-semibold">
            {currentQ.subjectName} • {topicMeta.name}
          </div>
          <h1 className="font-serif text-2xl font-bold text-[var(--ink)]">
            Instant Recall Practice Drill
          </h1>
        </div>
        <button
          type="button"
          onClick={handleToggleShuffle}
          className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
            shuffleMode
              ? 'border-[var(--accent)] bg-[var(--paper)] text-[var(--accent)]'
              : 'border-[var(--line)] text-[var(--ink)] opacity-75'
          }`}
          title="Shuffle questions and options to test true recall"
        >
          <Shuffle size={13} /> {shuffleMode ? 'Shuffled: ON' : 'Shuffled: OFF'}
        </button>
      </div>

      {/* Question Card */}
      <div className="rounded border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between text-xs opacity-75">
          <span className="font-mono font-semibold text-[var(--accent)]">
            QUESTION #{currentIndex + 1} • Keys: 1–4 / Enter
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleToggleBookmark(currentQ.id)}
              className="flex items-center gap-1 text-[var(--accent)] hover:underline cursor-pointer"
            >
              {bookmarkedSet.has(currentQ.id) ? (
                <BookmarkCheck size={16} className="fill-current" />
              ) : (
                <Bookmark size={16} />
              )}
              <span className="text-[11px]">Save</span>
            </button>
            <button
              onClick={() => setReportingQuestion(currentQ)}
              className="flex items-center gap-1 text-amber-500 hover:underline cursor-pointer"
              title="Report question issue"
            >
              <Flag size={15} />
              <span className="text-[11px]">Report</span>
            </button>
          </div>
        </div>

        <p className="text-base sm:text-lg font-medium text-[var(--ink)] leading-relaxed font-sans">
          {currentQ.questionText}
        </p>

        {/* Options */}
        <div className="space-y-3 pt-2">
          {currentQ.options.map((opt: any) => {
            const isSelected = userChoice === opt.optionKey;
            const isCorrect = opt.isCorrect;

            let optStyle = 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--accent)]';
            if (hasAnswered) {
              if (isCorrect) {
                optStyle =
                  'border-[var(--signal-correct)] bg-emerald-50/60 dark:bg-emerald-950/20 font-bold';
              } else if (isSelected && !isCorrect) {
                optStyle =
                  'border-[var(--signal-wrong)] bg-red-50/60 dark:bg-red-950/20';
              }
            }

            return (
              <div
                key={opt.optionKey}
                onClick={() => handleSelectOption(currentQ, opt.optionKey)}
                className={`flex items-center justify-between rounded border p-4 cursor-pointer transition-all ${optStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--paper)] border border-[var(--line)] font-mono text-xs font-bold shrink-0">
                    {opt.optionKey}
                  </span>
                  <span className="text-sm">{opt.optionText}</span>
                </div>

                {hasAnswered && (
                  <div className="text-xs font-mono shrink-0 ml-2">
                    {isCorrect && (
                      <span className="text-[var(--signal-correct)] font-bold flex items-center gap-1">
                        <CheckCircle2 size={14} /> Correct
                      </span>
                    )}
                    {isSelected && !isCorrect && (
                      <span className="text-[var(--signal-wrong)] font-bold flex items-center gap-1">
                        <XCircle size={14} /> Wrong
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Immediate Right/Wrong + Explanation Reveal */}
        {hasAnswered && (
          <div
            className={`rounded border p-5 space-y-2 animate-in fade-in duration-150 ${
              isUserRight
                ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                : 'border-rose-300 dark:border-rose-800/70 bg-rose-50/40 dark:bg-rose-950/20'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
              <span className={isUserRight ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}>
                {isUserRight
                  ? 'Right Answer!'
                  : `Wrong Answer — Correct Option: ${correctOpt?.optionKey || ''}`}
              </span>
            </div>
            <div className="flex items-start gap-2 text-xs leading-relaxed font-sans pt-1">
              <Lightbulb size={15} className="mt-0.5 text-amber-500 shrink-0" />
              <p className="opacity-95">{currentQ.explanation}</p>
            </div>
          </div>
        )}

        {/* Next Question Navigation */}
        <div className="border-t border-[var(--line)] pt-4 flex justify-between items-center">
          <button
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((prev) => prev - 1)}
            className="rounded border border-[var(--line)] px-4 py-2 text-xs font-semibold text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft size={14} /> Previous
          </button>

          <button
            onClick={() => {
              if (currentIndex < drillQuestions.length - 1) {
                setCurrentIndex((prev) => prev + 1);
              } else {
                setShowSummary(true);
              }
            }}
            className="rounded bg-[var(--accent)] px-5 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)] transition-colors flex items-center gap-1 cursor-pointer"
          >
            {currentIndex === drillQuestions.length - 1 ? 'Finish & Review' : 'Next Question'}
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {reportingQuestion && (
        <QuestionReportModal
          isOpen={!!reportingQuestion}
          onClose={() => setReportingQuestion(null)}
          questionId={reportingQuestion.id}
          questionText={reportingQuestion.questionText}
        />
      )}
    </div>
  );
};

export default TopicPracticePage;
