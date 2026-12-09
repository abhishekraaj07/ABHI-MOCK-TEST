/**
 * Universal Resilient API Client & Fallback Router
 *
 * The client-side router exists ONLY for content that is genuinely available
 * offline: the bundled catalogue (exams / tests / practice categories and
 * questions from dbData) and the signed-in user's OWN locally stored records
 * (local attempts, local results, local attempt history).
 *
 * Dynamic, user-specific or privileged data — leaderboard, analytics,
 * dashboard stats, admin, Gemini chat, bookmarks and report writes — is NEVER
 * fabricated. When the real API fails for those paths, apiFetch / the fetch
 * interceptor surface the real error (the error response, or a thrown network
 * error) so pages can show an honest error or empty state.
 */

import {
  FALLBACK_EXAMS,
  FALLBACK_PRACTICE_CATEGORIES,
  FALLBACK_QUESTIONS,
  FALLBACK_TESTS,
  filterFallbackTests,
  getFallbackDailyChallenge,
  submitFallbackDailyChallenge,
  startFallbackTestAttempt,
  saveFallbackAttemptAnswer,
  submitFallbackTestAttempt,
  getFallbackTestResult,
  getFallbackExamDetail,
} from './fallbackData';
import { logger } from './logger';

interface ClientRequestBody {
  questionId?: string;
  selectedOption?: string | null;
  selectedOptionKey?: string;
  status?: string;
  timeSpentSeconds?: number;
  timeSpent?: number;
  timeTaken?: number;
  answers?: Record<string, string>;
  answerList?: Array<{ questionId?: string; id?: string; selectedOption?: string | null }>;
  [key: string]: unknown;
}

/**
 * Path prefixes whose data is dynamic / user-specific / privileged. A failure
 * here must reach the caller as a real error — never as invented data.
 */
const NEVER_FALLBACK_PREFIXES = [
  '/api/leaderboard',
  '/api/analytics',
  '/api/dashboard',
  '/api/admin',
  '/api/gemini',
  '/api/reports',
  '/api/bookmarks',
  '/api/tests/custom',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
  '/api/auth/profile',
  '/api/auth/change-password',
  '/api/auth/supabase-sync',
];

function pathnameOf(urlStr: string): string {
  try {
    return new URL(urlStr, window.location.origin).pathname;
  } catch {
    return urlStr;
  }
}

export function isNeverFallbackPath(urlStr: string): boolean {
  const pathname = pathnameOf(urlStr);
  return NEVER_FALLBACK_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname.startsWith(`${prefix}?`)
  );
}

/**
 * Client-Side API Router: serves ONLY offline-available real data (bundled
 * catalogue + the user's own local records) when the backend is unreachable.
 * Anything else returns a real 404.
 */
export function clientApiRouter(urlStr: string, options?: RequestInit): Response {
  try {
    const parsed = new URL(urlStr, window.location.origin);
    const pathname = parsed.pathname;
    const searchParams = parsed.searchParams;
    const method = (options?.method || 'GET').toUpperCase();

    const query: Record<string, string> = {};
    searchParams.forEach((v, k) => {
      query[k] = v;
    });

    let bodyData: ClientRequestBody = {};
    if (options?.body && typeof options.body === 'string') {
      try {
        bodyData = JSON.parse(options.body) as ClientRequestBody;
      } catch {}
    }

    // Dynamic data is never served from here.
    if (isNeverFallbackPath(urlStr)) {
      return jsonResponse({ error: 'This data is only available from the live API.' }, 404);
    }

    // 1. /api/exams — bundled catalogue (real data)
    if (pathname === '/api/exams') {
      return jsonResponse({ exams: FALLBACK_EXAMS });
    }
    if (pathname.startsWith('/api/exams/')) {
      const slugOrId = pathname.replace('/api/exams/', '');
      const exam = getFallbackExamDetail(slugOrId);
      return jsonResponse({ exam });
    }

    // 2. /api/tests — bundled catalogue (real data)
    if (pathname === '/api/tests') {
      const filtered = filterFallbackTests(query);
      return jsonResponse({ tests: filtered });
    }
    if (pathname.match(/^\/api\/tests\/[^/]+\/start$/) && method === 'POST') {
      const testId = pathname.split('/')[3];
      const attempt = startFallbackTestAttempt(testId);
      if (!attempt) {
        return jsonResponse({ error: 'Test not found.' }, 404);
      }
      return jsonResponse(attempt);
    }
    if (pathname.startsWith('/api/tests/')) {
      const testId = pathname.replace('/api/tests/', '');
      const test = FALLBACK_TESTS.find((t) => t.id === testId);
      if (!test) {
        return jsonResponse({ error: 'Test not found.' }, 404);
      }
      return jsonResponse({ test });
    }

    // 3. /api/practice — bundled categories; topic questions are served WITHOUT
    // answer keys or explanations (same contract as the live API). Feedback is
    // only available via POST /api/practice/answer on explicit submit.
    if (pathname === '/api/practice') {
      return jsonResponse({ categories: FALLBACK_PRACTICE_CATEGORIES });
    }
    if (pathname === '/api/practice/answer' && method === 'POST') {
      const questionId = bodyData.questionId;
      const selectedOptionKey = bodyData.selectedOptionKey ?? bodyData.selectedOption ?? null;
      const q = (FALLBACK_QUESTIONS as any[]).find((item) => item.id === questionId);
      if (!q) {
        return jsonResponse({ error: 'Question not found.' }, 404);
      }
      const correctOpt = (q.options || []).find((o: any) => o.isCorrect) || q.options?.[0];
      return jsonResponse({
        success: true,
        feedback: {
          isCorrect: Boolean(correctOpt && selectedOptionKey === correctOpt.optionKey),
          correctOptionKey: correctOpt?.optionKey || 'A',
          explanation: q.explanation || null,
          shortcut: q.shortcut || null,
        },
      });
    }
    if (pathname.startsWith('/api/practice/topics/')) {
      const topicId = pathname.replace('/api/practice/topics/', '');
      const matching = FALLBACK_QUESTIONS.filter((q) => q.topicId === topicId);
      const categoryTopic = (FALLBACK_PRACTICE_CATEGORIES as any[])
        .flatMap((c: any) => c.topics || [])
        .find((t: any) => t.id === topicId);
      return jsonResponse({
        topic: {
          id: topicId,
          name:
            matching[0]?.topicName ||
            matching[0]?.topic?.name ||
            categoryTopic?.name ||
            'Practice Drill',
        },
        questions: matching.map((q, idx) => ({
          id: q.id,
          order: idx + 1,
          questionText: q.questionText,
          difficulty: q.difficulty,
          subjectName: q.subjectName || q.subject?.name || 'General',
          options: (q.options || []).map((o: any) => ({
            id: o.id,
            optionKey: o.optionKey,
            optionText: o.optionText,
          })),
        })),
      });
    }

    // 4. /api/daily-challenge — built from the real bundled question bank and
    // scored from the user's own answers, stored locally.
    if (pathname === '/api/daily-challenge' && method === 'GET') {
      const challengeData = getFallbackDailyChallenge();
      return jsonResponse(challengeData);
    }
    if (pathname === '/api/daily-challenge/submit' && method === 'POST') {
      const result = submitFallbackDailyChallenge(bodyData as any);
      return jsonResponse(result);
    }

    // 5. /api/attempts — the user's own local attempts/history only. Unknown
    // attempt ids are a real 404, never a freshly invented attempt.
    if (pathname === '/api/attempts' && method === 'GET') {
      const storedHistory = JSON.parse(localStorage.getItem('abhi_test_history') || '[]');
      return jsonResponse({ attempts: storedHistory });
    }
    if (pathname.match(/^\/api\/attempts\/[^/]+\/answer$/) && method === 'POST') {
      const attemptId = pathname.split('/')[3];
      const res = saveFallbackAttemptAnswer(
        attemptId,
        bodyData.questionId,
        bodyData.selectedOption,
        bodyData.status,
        bodyData.timeSpentSeconds
      );
      return jsonResponse(res);
    }
    if (pathname.match(/^\/api\/attempts\/[^/]+\/submit$/) && method === 'POST') {
      const attemptId = pathname.split('/')[3];
      const result = submitFallbackTestAttempt(attemptId, bodyData.timeSpent);
      if (!result) {
        return jsonResponse({ error: 'Attempt not found.' }, 404);
      }
      return jsonResponse(result);
    }
    if (pathname.startsWith('/api/attempts/')) {
      const attemptId = pathname.replace('/api/attempts/', '');
      try {
        const attempts = JSON.parse(localStorage.getItem('abhi_local_attempts') || '{}');
        if (attempts[attemptId]) {
          const att = attempts[attemptId];
          return jsonResponse({
            success: true,
            attempt: att,
            questions: att.questions || [],
          });
        }
      } catch {}
      return jsonResponse({ error: 'Attempt not found.' }, 404);
    }

    // 6. /api/results — only a result actually stored for this exact attempt id.
    if (pathname.startsWith('/api/results/')) {
      const attemptId = pathname.replace('/api/results/', '');
      const res = getFallbackTestResult(attemptId);
      if (!res) {
        return jsonResponse({ error: 'Result not found for this attempt.' }, 404);
      }
      return jsonResponse(res);
    }

    // 7. /api/auth/guest-session & /api/auth/me — local guest session support.
    if (pathname === '/api/auth/guest-session' && method === 'POST') {
      const guestUser = {
        id: `guest_${Date.now()}`,
        name: 'Guest Aspirant',
        email: `guest_${Date.now()}@guest.abhimocktest.com`,
        role: 'USER',
        isGuest: true,
      };
      localStorage.setItem('abhi_user', JSON.stringify(guestUser));
      return jsonResponse({ success: true, user: guestUser });
    }
    if (pathname === '/api/auth/me') {
      const storedUser = localStorage.getItem('abhi_user');
      if (storedUser) {
        return jsonResponse({ user: JSON.parse(storedUser) });
      }
      return jsonResponse({ user: null }, 401);
    }

    // Anything else is not available offline.
    return jsonResponse({ error: 'Not found.' }, 404);
  } catch (err) {
    logger.error('clientApiRouter error:', err);
    return jsonResponse({ error: 'Internal fallback error' }, 500);
  }
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Fallback-Source': 'client-router',
    },
  });
}

/**
 * Resilient API fetch wrapper. Static/local data may be served by the client
 * router when the backend is unreachable; dynamic data (see
 * NEVER_FALLBACK_PREFIXES) always surfaces the real error instead.
 */
export async function apiFetch(
  url: string,
  options?: RequestInit,
  retries = 2,
  delayMs = 400
): Promise<Response> {
  const mergedOptions: RequestInit = {
    credentials: 'include',
    ...options,
  };
  const neverFallback = isNeverFallbackPath(url);
  let lastError: unknown = null;

  let attempt = 0;
  while (attempt < retries) {
    try {
      const res = await fetch(url, mergedOptions);

      // Check if server returned HTML when JSON was expected (SPA redirect fallback)
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html') || (res.status === 404 && !contentType.includes('application/json'))) {
        if (neverFallback) {
          // Surface the real error response for dynamic data.
          return res;
        }
        return clientApiRouter(url, mergedOptions);
      }

      if (res.status >= 500 && attempt < retries - 1) {
        attempt++;
        await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      attempt++;
      if (attempt >= retries) {
        if (neverFallback) {
          // Dynamic data must never be fabricated: throw the real failure.
          throw lastError instanceof Error ? lastError : new Error('Network request failed.');
        }
        return clientApiRouter(url, mergedOptions);
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }

  if (neverFallback) {
    throw lastError instanceof Error ? lastError : new Error('Network request failed.');
  }
  return clientApiRouter(url, mergedOptions);
}

/**
 * Global fetch interceptor: guarantees that direct window.fetch calls to
 * offline-eligible /api/* paths never crash with HTML parsing SyntaxError on
 * static hosts. Dynamic paths (never-fallback) pass through untouched so
 * their real errors and statuses reach callers.
 */
let interceptorInstalled = false;
export function installFetchInterceptor() {
  if (typeof window === 'undefined' || interceptorInstalled) return;
  interceptorInstalled = true;

  const originalFetch = window.fetch;
  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const urlStr = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;

    if (typeof urlStr === 'string' && urlStr.includes('/api/') && !isNeverFallbackPath(urlStr)) {
      try {
        const res = await originalFetch.apply(this, [input, init]);
        const contentType = res.headers.get('content-type') || '';

        // If Cloudflare Pages returned index.html for this API call, intercept!
        if (contentType.includes('text/html') || res.status === 404) {
          return clientApiRouter(urlStr, init);
        }
        return res;
      } catch (err) {
        // Network offline or failed connection: serve offline-eligible data.
        return clientApiRouter(urlStr, init);
      }
    }

    return originalFetch.apply(this, [input, init]);
  };
}
