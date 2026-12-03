import { useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, Search, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { WorkspacePayload } from '../types/careeros';

interface LearnViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
}

interface GeneratedQuiz {
  topic: string;
  questions: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
  challenge: {
    title: string;
    prompt: string;
    hint: string;
    rubric: string[];
  };
}

export function LearnView({ workspace, onRefresh }: LearnViewProps) {
  const { learningItems, learningProgress } = workspace;

  const [typeFilter, setTypeFilter] = useState('all');
  const [domainFilter, setDomainFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [quizTopic, setQuizTopic] = useState('PyTorch & Deep Learning');
  const [quizDifficulty, setQuizDifficulty] = useState('Intermediate');
  const [quizLoading, setQuizLoading] = useState(false);
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const progressMap = new Map(learningProgress.map((p) => [p.learningItemId, p]));
  const domains = Array.from(new Set(learningItems.map((i) => i.domain)));

  const filteredItems = learningItems.filter((item) => {
    if (typeFilter !== 'all' && item.resourceType !== typeFilter) return false;
    if (domainFilter !== 'all' && item.domain !== domainFilter) return false;
    if (
      searchQuery.trim() &&
      !item.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !item.description.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleUpdateProgress = async (
    itemId: number,
    status: string,
    progressPercent: number
  ) => {
    setErrorMsg(null);
    try {
      await apiFetch('/api/learn/progress', {
        method: 'POST',
        body: JSON.stringify({ learningItemId: itemId, status, progressPercent }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update progress.');
    }
  };

  const handleGenerateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTopic.trim()) return;
    setQuizLoading(true);
    setQuizSubmitted(false);
    setSelectedAnswers({});
    setErrorMsg(null);
    try {
      const data = await apiFetch<GeneratedQuiz>('/api/learn/quiz', {
        method: 'POST',
        body: JSON.stringify({ topic: quizTopic.trim(), difficulty: quizDifficulty }),
      });
      setQuiz(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate skill assessment.');
    } finally {
      setQuizLoading(false);
    }
  };

  const correctCount = quiz
    ? quiz.questions.filter((q, idx) => selectedAnswers[idx] === q.correctIndex).length
    : 0;
  const quizScorePct = quiz && quiz.questions.length > 0 ? Math.round((correctCount / quiz.questions.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Learn &amp; Upskill — What Should I Learn?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Curated courses, documentation, and AI-powered skill verification assessments.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {learningProgress.filter((p) => p.status === 'completed' || p.status === 'verified').length} of{' '}
          {learningItems.length} resources completed
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {[
            { id: 'all', label: 'All' },
            { id: 'course', label: 'Courses' },
            { id: 'youtube', label: 'YouTube' },
            { id: 'documentation', label: 'Docs' },
            { id: 'challenge', label: 'Challenges' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="all">All Domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search resources..."
              className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Resource Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredItems.map((item) => {
          const prog = progressMap.get(item.id);
          const pct = prog?.progressPercent ?? 0;
          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-indigo-600 dark:text-indigo-400">
                      {item.domain} · {item.resourceType} · {item.difficulty}
                    </p>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 shrink-0"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.description}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {item.provider} · {item.duration} · Skills: {(item.skillsTaught ?? []).join(', ')}
                </p>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    Progress:{' '}
                    <span className="font-mono font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                      {pct}%
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleUpdateProgress(item.id, 'in_progress', 50)}
                      className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                      Mark 50%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleUpdateProgress(item.id, 'completed', 100)}
                      className="rounded bg-indigo-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-indigo-700"
                    >
                      {pct === 100 ? 'Completed' : 'Complete'}
                    </button>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full bg-indigo-600 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Skill Verification Quiz & Coding Challenge */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            AI Skill Verification Quiz &amp; Coding Challenge
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate targeted practice questions and an applied coding prompt on any topic.
          </p>
        </div>

        <form onSubmit={handleGenerateQuiz} className="flex flex-wrap items-end gap-3">
          <label className="block flex-1 min-w-[200px] text-xs font-medium text-slate-600 dark:text-slate-300">
            Skill or Topic
            <input
              type="text"
              value={quizTopic}
              onChange={(e) => setQuizTopic(e.target.value)}
              placeholder="e.g. PostgreSQL Indexing, PyTorch Autograd, React Hooks"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Difficulty
            <select
              value={quizDifficulty}
              onChange={(e) => setQuizDifficulty(e.target.value)}
              className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
          </label>
          <button
            type="submit"
            disabled={quizLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            <span>{quizLoading ? 'Generating Quiz...' : 'Generate Assessment'}</span>
          </button>
        </form>

        {quiz && (
          <div className="grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 dark:border-slate-800 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              {quiz.questions.map((q, qIdx) => (
                <div
                  key={q.question}
                  className="rounded-lg border border-slate-200 p-4 dark:border-slate-800 space-y-2"
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {qIdx + 1}. {q.question}
                  </p>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const chosen = selectedAnswers[qIdx] === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let stateCls =
                        'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200';
                      if (quizSubmitted) {
                        if (isCorrect) {
                          stateCls =
                            'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200';
                        } else if (chosen) {
                          stateCls =
                            'border-red-400 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200';
                        }
                      } else if (chosen) {
                        stateCls = 'border-indigo-600 bg-indigo-50 text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200';
                      }
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={quizSubmitted}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className={`block w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${stateCls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {quizSubmitted && (
                    <p className="pt-1 text-xs text-slate-600 dark:text-slate-400">
                      Explanation: {q.explanation}
                    </p>
                  )}
                </div>
              ))}

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setQuizSubmitted(true)}
                  disabled={quizSubmitted}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-indigo-600"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Submit &amp; Grade</span>
                </button>
                {quizSubmitted && (
                  <p className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    Score: {correctCount}/{quiz.questions.length} ({quizScorePct}%)
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-800/40 space-y-3 h-fit">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <BookOpen className="h-4 w-4" />
                <span>Applied Coding Challenge</span>
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {quiz.challenge.title}
              </h3>
              <p className="text-sm text-slate-700 dark:text-slate-300">{quiz.challenge.prompt}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hint: {quiz.challenge.hint}
              </p>
              <div className="border-t border-slate-200 pt-3 dark:border-slate-700">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Evaluation Rubric
                </p>
                <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  {quiz.challenge.rubric.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
