import { useState } from 'react';
import { Briefcase, MessageSquare, Plus, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { WorkspacePayload } from '../types/careeros';

interface JobsViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS = ['Saved', 'Applied', 'OA / Screening', 'Interview', 'Offer', 'Archived'];

export function JobsView({ workspace, onRefresh }: JobsViewProps) {
  const { user, jobApplications, mockInterviews } = workspace;

  const [company, setCompany] = useState('Google (Sample)');
  const [role, setRole] = useState('SWE Intern — AI Systems');
  const [jobDesc, setJobDesc] = useState(
    'Looking for B.Tech CS students proficient in Python, TypeScript, SQL databases, distributed systems, and machine learning evaluation.'
  );
  const [matching, setMatching] = useState(false);
  const [matchResult, setMatchResult] = useState<{
    matchScore: number;
    atsScore: number;
    matchedSkills: string[];
    missingKeywords: string[];
    recommendations: string[];
  } | null>(null);

  const [interviewRole, setInterviewRole] = useState(user.careerGoal ?? 'AI / Machine Learning Engineer');
  const [interviewType, setInterviewType] = useState('Technical');
  const [interviewCompany, setInterviewCompany] = useState('Stripe');
  const [activeQuestion, setActiveQuestion] = useState('');
  const [focusTip, setFocusTip] = useState('');
  const [userAnswer, setUserAnswer] = useState('');
  const [questionBusy, setQuestionBusy] = useState(false);
  const [evalBusy, setEvalBusy] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleMatchJD = async (e: React.FormEvent) => {
    e.preventDefault();
    setMatching(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<typeof matchResult>('/api/jobs/match', {
        method: 'POST',
        body: JSON.stringify({ company, role, jobDescription: jobDesc }),
      });
      setMatchResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Job match analysis failed.');
    } finally {
      setMatching(false);
    }
  };

  const handleAddToTracker = async () => {
    setErrorMsg(null);
    try {
      await apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          company,
          role,
          location: 'Hybrid / Remote',
          jobType: 'Internship',
          matchScore: matchResult?.matchScore ?? 80,
          atsScore: matchResult?.atsScore ?? 78,
          status: 'Applied',
          followUpDate: '2026-12-18',
          jobDescription: jobDesc,
        }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add application.');
    }
  };

  const handleStatusChange = async (appId: number, status: string) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/jobs/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleGenerateQuestion = async () => {
    setQuestionBusy(true);
    setErrorMsg(null);
    try {
      const q = await apiFetch<{ question: string; focusTip: string }>('/api/interviews/question', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: interviewRole,
          interviewType,
          company: interviewCompany,
        }),
      });
      setActiveQuestion(q.question);
      setFocusTip(q.focusTip);
      setUserAnswer('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate question.');
    } finally {
      setQuestionBusy(false);
    }
  };

  const handleEvaluateAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuestion || !userAnswer.trim()) return;
    setEvalBusy(true);
    setErrorMsg(null);
    try {
      await apiFetch('/api/interviews/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          targetRole: interviewRole,
          interviewType,
          company: interviewCompany,
          question: activeQuestion,
          userAnswer,
        }),
      });
      setUserAnswer('');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Interview evaluation failed.');
    } finally {
      setEvalBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Internships &amp; Jobs — How Do I Get Selected?
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Resume-to-JD ATS compatibility scoring, internship application tracking, and AI mock interview evaluation.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* ATS Job Match + Application Pipeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleMatchJD}
          className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-3"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Resume-to-Job ATS Compatibility Matcher
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Company"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="Role Title"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <textarea
            rows={4}
            value={jobDesc}
            onChange={(e) => setJobDesc(e.target.value)}
            placeholder="Paste job or internship description..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={matching}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{matching ? 'Scoring Match...' : 'Analyze ATS Compatibility'}</span>
            </button>
            <button
              type="button"
              onClick={handleAddToTracker}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Track Application</span>
            </button>
          </div>

          {matchResult && (
            <div className="border-t border-slate-100 pt-4 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center gap-6">
                <div>
                  <span className="text-slate-500">Internship Match:</span>{' '}
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                    {matchResult.matchScore}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">ATS Score:</span>{' '}
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {matchResult.atsScore}%
                  </span>
                </div>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                Matched: {matchResult.matchedSkills.join(' · ')}
              </p>
              <p className="text-amber-700 dark:text-amber-400">
                Missing Keywords: {matchResult.missingKeywords.join(' · ')}
              </p>
              <ul className="list-disc pl-4 text-slate-600 dark:text-slate-400 space-y-1">
                {matchResult.recommendations.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </form>

        {/* Application Tracking Dashboard */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Application Tracking Pipeline ({jobApplications.length})
              </h2>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3 font-medium">Role &amp; Company</th>
                  <th className="py-2 pr-3 font-medium">Match / ATS</th>
                  <th className="py-2 pr-3 font-medium">Follow-up</th>
                  <th className="py-2 text-right font-medium">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {jobApplications.map((app) => (
                  <tr key={app.id}>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-slate-900 dark:text-white">{app.role}</p>
                      <p className="text-xs text-slate-500">
                        {app.company} · {app.location}
                      </p>
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums">
                      {app.matchScore}% / {app.atsScore}%
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-500 tabular-nums">
                      {app.followUpDate || '—'}
                    </td>
                    <td className="py-3 text-right">
                      <select
                        value={app.status}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* AI Mock Interview Simulator & Evaluator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            AI Mock Interview Simulator &amp; Evaluator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Practice Technical, Behavioral (HR), and System Design rounds with structured scoring.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Target Role
            <input
              type="text"
              value={interviewRole}
              onChange={(e) => setInterviewRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Round Type
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option>Technical</option>
              <option>HR / Behavioral</option>
              <option>System Design</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Target Company
            <input
              type="text"
              value={interviewCompany}
              onChange={(e) => setInterviewCompany(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            type="button"
            onClick={handleGenerateQuestion}
            disabled={questionBusy}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <MessageSquare className="h-4 w-4" />
            <span>{questionBusy ? 'Preparing...' : 'New Question'}</span>
          </button>
        </div>

        {activeQuestion && (
          <form
            onSubmit={handleEvaluateAnswer}
            className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/20 space-y-3"
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{activeQuestion}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Interviewer Focus: {focusTip}</p>
            <textarea
              rows={4}
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Write your structured answer (use STAR for behavioral, or concrete complexity/trade-offs for technical)..."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={evalBusy}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-indigo-600"
            >
              {evalBusy ? 'Evaluating Answer...' : 'Submit for AI Evaluation'}
            </button>
          </form>
        )}

        {mockInterviews.length > 0 && (
          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Past Interview Evaluations ({mockInterviews.length})
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {mockInterviews.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 p-4 dark:border-slate-800 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900 dark:text-white">
                      {item.interviewType} · {item.company}
                    </span>
                    <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {item.score}/100
                    </span>
                  </div>
                  <p className="font-medium text-slate-700 dark:text-slate-300">{item.question}</p>
                  <p className="text-slate-600 dark:text-slate-400">{item.feedback}</p>
                  {item.improvements && item.improvements.length > 0 && (
                    <p className="text-amber-700 dark:text-amber-400">
                      Next time: {item.improvements.join(' · ')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
