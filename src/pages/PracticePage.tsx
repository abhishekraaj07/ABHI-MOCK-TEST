import React, { useState, useEffect, useMemo } from 'react';
import { Link } from '../contexts/RouterContext';
import { BookOpen, ChevronRight, Search, Zap } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { logger } from '../lib/logger';

interface PracticeTopic {
  id: string;
  name: string;
  questionCount: number;
}

interface PracticeCategory {
  id?: string;
  name: string;
  topics: PracticeTopic[];
}

function isBcaCategory(cat: PracticeCategory): boolean {
  return Boolean(cat.id?.startsWith('cat-bca-') || cat.name.includes('BCA-'));
}

export const PracticePage: React.FC = () => {
  const [categories, setCategories] = useState<PracticeCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [streamFilter, setStreamFilter] = useState<'all' | 'bca' | 'competitive'>('bca');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let isMounted = true;
    async function loadPractice() {
      try {
        const res = await apiFetch('/api/practice');
        if (res.ok && isMounted) {
          const json = await res.json();
          setCategories(json.categories || []);
        }
      } catch (e) {
        logger.warn('Practice categories load deferred:', e);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }
    loadPractice();
    return () => {
      isMounted = false;
    };
  }, []);

  const visibleCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...categories].sort((a, b) => Number(isBcaCategory(b)) - Number(isBcaCategory(a)));
    return sorted
      .filter((cat) => {
        if (streamFilter === 'bca') return isBcaCategory(cat);
        if (streamFilter === 'competitive') return !isBcaCategory(cat);
        return true;
      })
      .map((cat) => ({
        ...cat,
        topics: q
          ? cat.topics.filter(
              (tp) => tp.name.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)
            )
          : cat.topics,
      }))
      .filter((cat) => cat.topics.length > 0);
  }, [categories, streamFilter, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-[var(--line)] pb-5 space-y-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-[var(--ink)]">
            Topic-Wise Instant Recall Drills
          </h1>
          <p className="text-xs text-[var(--ink)] opacity-70">
            Shuffled options, keyboard speed-run (1–4 &amp; Enter), immediate right/wrong explanations, and Missed-Only retry loops.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-between items-stretch sm:items-center">
          <div className="flex gap-2">
            {[
              { id: 'bca', label: 'BCA 5th Sem (400 Qs)' },
              { id: 'all', label: 'All Subjects' },
              { id: 'competitive', label: 'RRB / SSC / Banking' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStreamFilter(tab.id as any)}
                className={`rounded px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                  streamFilter === tab.id
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] opacity-80 hover:opacity-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search size={14} className="absolute left-3 top-2.5 opacity-50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter topic (e.g. Normalization)..."
              className="w-full rounded border border-[var(--line)] bg-[var(--surface)] pl-8 pr-3 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center text-sm opacity-60">Loading practice syllabus...</div>
      ) : visibleCategories.length === 0 ? (
        <div className="py-16 text-center text-sm opacity-60">No matching practice topics found.</div>
      ) : (
        <div className="space-y-10">
          {visibleCategories.map((cat) => (
            <div key={cat.name} className="space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-2">
                <div className="flex items-center gap-2">
                  <BookOpen size={17} className="text-[var(--accent)]" />
                  <h2 className="font-serif text-xl font-bold text-[var(--ink)]">{cat.name}</h2>
                </div>
                {isBcaCategory(cat) && (
                  <span className="inline-flex items-center gap-1 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    <Zap size={10} /> Instant Recall Ready
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cat.topics.map((tp) => (
                  <Link
                    key={tp.id}
                    href={`/practice/topics/${tp.id}`}
                    className="flex items-center justify-between rounded border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition-colors group"
                  >
                    <div>
                      <h3 className="font-serif text-sm font-bold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                        {tp.name}
                      </h3>
                      <p className="text-[11px] opacity-60 font-mono mt-0.5">
                        {tp.questionCount} Shuffled MCQs
                      </p>
                    </div>
                    <ChevronRight size={16} className="text-[var(--ink)] opacity-40 group-hover:opacity-100 group-hover:text-[var(--accent)] transition-all" />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PracticePage;
