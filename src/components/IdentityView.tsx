import { useState } from 'react';
import { ExternalLink, FileText, GitBranch, Globe, Linkedin, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { WorkspacePayload } from '../types/careeros';

interface IdentityViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
}

export function IdentityView({ workspace, onRefresh }: IdentityViewProps) {
  const { user, identity, projects } = workspace;

  const [tab, setTab] = useState<'resume' | 'linkedin' | 'github' | 'cover' | 'portfolio'>('resume');
  const [headline, setHeadline] = useState(
    identity?.resumeHeadline ?? `${user.name} — ${user.careerGoal}`
  );
  const [summary, setSummary] = useState(identity?.resumeSummary ?? user.bio ?? '');
  const [linkedinHeadline, setLinkedinHeadline] = useState(identity?.linkedinHeadline ?? '');
  const [linkedinAbout, setLinkedinAbout] = useState(identity?.linkedinAbout ?? '');
  const [coverLetter, setCoverLetter] = useState(identity?.coverLetter ?? '');
  const [targetCompany, setTargetCompany] = useState('Stripe');
  const [targetRole, setTargetRole] = useState('Software Engineering Intern');
  const [portfolioTagline, setPortfolioTagline] = useState(identity?.portfolioTagline ?? '');
  const [githubUser, setGithubUser] = useState(
    user.githubUsername || identity?.githubAnalysis?.username || 'torvalds'
  );

  const [busyMode, setBusyMode] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSaveText = async () => {
    setBusyMode('save');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch('/api/identity', {
        method: 'PATCH',
        body: JSON.stringify({
          resumeHeadline: headline,
          resumeSummary: summary,
          linkedinHeadline,
          linkedinAbout,
          coverLetter,
          portfolioTagline,
        }),
      });
      await onRefresh();
      setStatusMsg('Professional identity saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleRunAi = async (
    mode: 'resume_analyze' | 'linkedin_optimize' | 'cover_letter' | 'portfolio_bio'
  ) => {
    setBusyMode(mode);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch('/api/identity', {
        method: 'PATCH',
        body: JSON.stringify({
          resumeHeadline: headline,
          resumeSummary: summary,
        }),
      });
      const res = await apiFetch<{
        result: Record<string, unknown>;
        identity: WorkspacePayload['identity'];
      }>('/api/identity/ai', {
        method: 'POST',
        body: JSON.stringify({ mode, targetCompany, targetRole }),
      });

      if (mode === 'resume_analyze' && res.identity) {
        setHeadline(res.identity.resumeHeadline ?? headline);
        setSummary(res.identity.resumeSummary ?? summary);
        setStatusMsg(`Resume scored ${res.identity.resumeScore}/100 and updated.`);
      } else if (mode === 'linkedin_optimize' && res.identity) {
        setLinkedinHeadline(res.identity.linkedinHeadline ?? '');
        setLinkedinAbout(res.identity.linkedinAbout ?? '');
        setStatusMsg('LinkedIn profile optimized.');
      } else if (mode === 'cover_letter' && res.identity) {
        setCoverLetter(res.identity.coverLetter ?? '');
        setStatusMsg('Tailored cover letter generated.');
      } else if (mode === 'portfolio_bio' && res.identity) {
        setPortfolioTagline(res.identity.portfolioTagline ?? '');
        setStatusMsg('Portfolio tagline & bio updated.');
      }
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI optimization failed.');
    } finally {
      setBusyMode(null);
    }
  };

  const handleAnalyzeGithub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!githubUser.trim()) return;
    setBusyMode('github');
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/github/analyze/${encodeURIComponent(githubUser.trim())}`);
      await onRefresh();
      setStatusMsg(`Live GitHub analysis completed for @${githubUser.trim()}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'GitHub analysis failed.');
    } finally {
      setBusyMode(null);
    }
  };

  const feedback = identity?.resumeFeedback;
  const gh = identity?.githubAnalysis;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Professional Identity — How Do I Present Myself?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            AI resume builder &amp; ATS scorer, LinkedIn optimizer, live GitHub repository analysis, cover letters, and portfolio generator.
          </p>
        </div>
        <div className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
          Resume Score: {identity?.resumeScore ?? 78}/100
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* Segmented Module Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800 w-fit">
        {[
          { id: 'resume', label: 'AI Resume Builder', icon: FileText },
          { id: 'linkedin', label: 'LinkedIn Optimizer', icon: Linkedin },
          { id: 'github', label: 'GitHub Analyzer', icon: GitBranch },
          { id: 'cover', label: 'Cover Letter', icon: FileText },
          { id: 'portfolio', label: 'Portfolio Website', icon: Globe },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Resume Builder */}
      {tab === 'resume' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Resume Content &amp; ATS Optimization
            </h2>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Resume Headline
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Professional Summary
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>

            <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Experience &amp; Projects Included in Evaluation
              </p>
              {(identity?.resumeExperience ?? []).map((exp, idx) => (
                <div key={`${exp.role}-${idx}`} className="text-xs text-slate-600 dark:text-slate-400">
                  <p className="font-medium text-slate-900 dark:text-white">
                    {exp.role} · {exp.org} ({exp.period})
                  </p>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5">
                    {exp.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleSaveText}
                disabled={busyMode !== null}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => handleRunAi('resume_analyze')}
                disabled={busyMode !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{busyMode === 'resume_analyze' ? 'Scoring...' : 'AI Score & Rewrite'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                AI Resume Diagnostics
              </h2>
              <span className="font-mono text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {identity?.resumeScore ?? 78}/100
              </span>
            </div>

            {feedback ? (
              <div className="space-y-4 text-xs">
                <div>
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    Verified Strengths
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {feedback.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1">
                    High-Impact Improvements
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-slate-600 dark:text-slate-300">
                    {feedback.improvements.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Missing Keywords for {user.careerGoal}
                  </p>
                  <p className="text-slate-600 dark:text-slate-400">
                    {feedback.missingKeywords.join(' · ')}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click &ldquo;AI Score &amp; Rewrite&rdquo; to evaluate your resume against target internship benchmarks.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: LinkedIn */}
      {tab === 'linkedin' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              LinkedIn Profile Optimizer
            </h2>
            <button
              type="button"
              onClick={() => handleRunAi('linkedin_optimize')}
              disabled={busyMode !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{busyMode === 'linkedin_optimize' ? 'Optimizing...' : 'Generate LinkedIn Copy'}</span>
            </button>
          </div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            LinkedIn Headline
            <input
              type="text"
              value={linkedinHeadline}
              onChange={(e) => setLinkedinHeadline(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            About Section
            <textarea
              rows={5}
              value={linkedinAbout}
              onChange={(e) => setLinkedinAbout(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            type="button"
            onClick={handleSaveText}
            disabled={busyMode !== null}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Save LinkedIn Copy
          </button>
        </div>
      )}

      {/* Tab 3: Live GitHub Analyzer */}
      {tab === 'github' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Live GitHub Profile Analysis
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fetches live public repository metadata from the GitHub REST API and runs AI recruiter readiness scoring.
            </p>
          </div>

          <form onSubmit={handleAnalyzeGithub} className="flex flex-wrap gap-3 items-end">
            <label className="block flex-1 min-w-[220px] text-xs font-medium text-slate-600 dark:text-slate-300">
              GitHub Username
              <input
                type="text"
                value={githubUser}
                onChange={(e) => setGithubUser(e.target.value)}
                placeholder="e.g. gaearon"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <button
              type="submit"
              disabled={busyMode !== null}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <GitBranch className="h-4 w-4" />
              <span>{busyMode === 'github' ? 'Fetching & Scoring...' : 'Analyze GitHub'}</span>
            </button>
          </form>

          {gh && (
            <div className="grid grid-cols-1 gap-6 border-t border-slate-100 pt-5 dark:border-slate-800 md:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">GitHub Readiness Score</p>
                <p className="mt-1 font-mono text-3xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {gh.score}/100
                </p>
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
                  @{gh.username} · {gh.publicRepos} public repos · {gh.followers} followers
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Languages: {gh.topLanguages.join(' · ') || 'Not detected'}
                </p>
              </div>
              <div className="md:col-span-2 space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Actionable GitHub Improvements
                </p>
                <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  {gh.suggestions.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Cover Letter */}
      {tab === 'cover' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            AI Cover Letter Generator
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Target Company
              <input
                type="text"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Target Role
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <button
              type="button"
              onClick={() => handleRunAi('cover_letter')}
              disabled={busyMode !== null}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{busyMode === 'cover_letter' ? 'Writing...' : 'Generate Cover Letter'}</span>
            </button>
          </div>
          <textarea
            rows={9}
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            placeholder="Your tailored cover letter will appear here..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm leading-relaxed dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="button"
            onClick={handleSaveText}
            disabled={busyMode !== null}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            Save Cover Letter
          </button>
        </div>
      )}

      {/* Tab 5: Personal Portfolio Website Preview */}
      {tab === 'portfolio' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Personal Portfolio Website Builder
                </h2>
                <p className="text-xs text-slate-500">
                  Live preview generated directly from your unified CareerOS profile and projects.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRunAi('portfolio_bio')}
                disabled={busyMode !== null}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{busyMode === 'portfolio_bio' ? 'Updating...' : 'AI Polish Tagline & Bio'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-950 space-y-6">
              <div className="border-b border-slate-200 pb-5 dark:border-slate-800">
                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {user.degree} · {user.university}
                </p>
                <h3 className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white">
                  {user.name}
                </h3>
                <p className="mt-1 text-base font-medium text-slate-700 dark:text-slate-300">
                  {portfolioTagline || identity?.portfolioTagline || 'Engineering intelligent systems from prototype to production.'}
                </p>
                <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
                  {user.bio}
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Featured Projects
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                          {p.title}
                        </h4>
                        {p.liveUrl && (
                          <a
                            href={p.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"
                          >
                            Live <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{p.description}</p>
                      <p className="text-[11px] text-slate-500">
                        {(p.technologies ?? []).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
