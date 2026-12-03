import { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  CheckSquare,
  Plus,
  Sparkles,
  Square,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../lib/api';
import type { ModuleKey, WeeklyGoalRecord, WorkspacePayload } from '../types/careeros';

interface DashboardViewProps {
  workspace: WorkspacePayload;
  onNavigate: (mod: ModuleKey) => void;
  onRefresh: () => Promise<void>;
}

export function DashboardView({
  workspace,
  onNavigate,
  onRefresh,
}: DashboardViewProps) {
  const { user, roadmaps, projects, opportunities, savedOpportunities, jobApplications, weeklyGoals, learningProgress } =
    workspace;

  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalModule, setNewGoalModule] = useState('learn');
  const [newGoalDay, setNewGoalDay] = useState('Fri');
  const [goalBusy, setGoalBusy] = useState(false);
  const [aiPlanBusy, setAiPlanBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeRoadmap = roadmaps[0];
  const allTasks = activeRoadmap ? activeRoadmap.milestones.flatMap((m) => m.tasks) : [];
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapPercent = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  const completedProjects = projects.filter((p) => p.status === 'Completed').length;
  const verifiedSkillsCount = (user.skills ?? []).filter((s) => s.verified).length;
  const completedCoursesCount = learningProgress.filter(
    (p) => p.status === 'completed' || p.status === 'verified'
  ).length;

  const savedOppIds = new Set(savedOpportunities.map((s) => s.opportunityId));
  const upcomingDeadlines = opportunities
    .filter((o) => savedOppIds.has(o.id))
    .concat(opportunities.filter((o) => !savedOppIds.has(o.id)))
    .slice(0, 4);

  const skillChartData = (user.skills ?? []).slice(0, 6).map((s) => ({
    name: s.name,
    Level: s.level,
  }));

  const achievements = [
    {
      title: 'Profile Architect',
      unlocked: user.profileCompletion >= 75,
      detail: `${user.profileCompletion}% unified profile complete`,
    },
    {
      title: 'Skill Verifier',
      unlocked: verifiedSkillsCount >= 2 || completedCoursesCount >= 1,
      detail: `${verifiedSkillsCount} verified technical skills`,
    },
    {
      title: 'Builder Streak',
      unlocked: projects.length >= 1,
      detail: `${projects.length} portfolio projects tracked`,
    },
    {
      title: 'Interview Ready',
      unlocked: user.readinessScore >= 75,
      detail: `${user.readinessScore}/100 readiness benchmark`,
    },
  ];

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    setGoalBusy(true);
    setErrorMsg(null);
    try {
      await apiFetch<WeeklyGoalRecord>('/api/goals', {
        method: 'POST',
        body: JSON.stringify({
          title: newGoalTitle.trim(),
          module: newGoalModule,
          dueDay: newGoalDay,
        }),
      });
      setNewGoalTitle('');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add weekly goal.');
    } finally {
      setGoalBusy(false);
    }
  };

  const handleToggleGoal = async (goal: WeeklyGoalRecord) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/goals/${goal.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ completed: !goal.completed }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update goal.');
    }
  };

  const handleGenerateAiPlan = async () => {
    setAiPlanBusy(true);
    setErrorMsg(null);
    try {
      await apiFetch('/api/goals/ai-plan', { method: 'POST' });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not generate weekly plan.');
    } finally {
      setAiPlanBusy(false);
    }
  };

  const nextGap = activeRoadmap?.skillGaps?.[0];
  const nextActionText = nextGap
    ? `Close your "${nextGap.skill}" gap (${nextGap.current}% → ${nextGap.target}%) and run a verification quiz in Learn & Upskill.`
    : 'Complete your Discover assessment and generate a tailored six-month roadmap.';

  return (
    <div className="space-y-6">
      {/* Welcome & Primary Anchor */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              {user.university} · {user.degree} · {user.yearOfStudy}
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl text-balance">
              Welcome back, {user.name}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Active Career Goal:{' '}
              <span className="font-medium text-slate-900 dark:text-white">{user.careerGoal}</span>
              {' · '}
              <span>{user.learningStreak}-day learning streak</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('agent')}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              <span>Ask AI Career Agent</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <span>Update Profile</span>
            </button>
          </div>
        </div>

        {/* 4-column KPI strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Career Readiness Score</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {user.readinessScore}
              <span className="text-sm font-normal text-slate-400">/100</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Profile Completion</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {user.profileCompletion}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Active Roadmap</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {roadmapPercent}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Projects Shipped / Active</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {completedProjects}
              <span className="text-sm font-normal text-slate-400"> / {projects.length}</span>
            </p>
          </div>
        </div>
      </section>

      {/* AI Next Best Action */}
      <section className="flex flex-col gap-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/30 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            AI Next Best Action
          </p>
          <p className="text-sm text-slate-800 dark:text-slate-200">{nextActionText}</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate(nextGap ? 'learn' : 'discover')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          <span>{nextGap ? 'Open Learn & Upskill' : 'Start Assessment'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </section>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Middle Analytics & Weekly Planner */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Skill Mastery Snapshot
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {(user.skills ?? []).length} tracked skills · {verifiedSkillsCount} verified
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap"
            >
              View Skill Gaps
            </button>
          </div>
          <div className="mt-4 h-64 w-full">
            {skillChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={skillChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Level" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Add skills in Discover to visualize your skill distribution.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Smart Weekly Career Planner
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {weeklyGoals.filter((g) => g.completed).length}/{weeklyGoals.length} completed this week
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateAiPlan}
                disabled={aiPlanBusy}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{aiPlanBusy ? 'Planning...' : 'AI Suggest'}</span>
              </button>
            </div>

            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
              {weeklyGoals.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  No weekly goals yet. Add one below or let AI generate your week.
                </p>
              ) : (
                weeklyGoals.map((goal) => (
                  <div key={goal.id} className="flex items-start gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleGoal(goal)}
                      className="mt-0.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                      aria-label={`Mark ${goal.title} as ${goal.completed ? 'incomplete' : 'complete'}`}
                    >
                      {goal.completed ? (
                        <CheckSquare className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm ${
                          goal.completed
                            ? 'line-through text-slate-400'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {goal.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Due {goal.dueDay} · Module: {goal.module}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <form onSubmit={handleAddGoal} className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <input
              type="text"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              placeholder="Add weekly goal..."
              className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={newGoalModule}
              onChange={(e) => setNewGoalModule(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="learn">Learn</option>
              <option value="build">Build</option>
              <option value="roadmap">Roadmap</option>
              <option value="jobs">Jobs</option>
              <option value="identity">Identity</option>
            </select>
            <select
              value={newGoalDay}
              onChange={(e) => setNewGoalDay(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={goalBusy}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </section>

      {/* Bottom 3-Column Connected Overview */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Active Roadmap & Achievements */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Active Learning Roadmap
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open
            </button>
          </div>
          {activeRoadmap ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-white">{activeRoadmap.title}</p>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-indigo-600 transition-all"
                  style={{ width: `${roadmapPercent}%` }}
                />
              </div>
              <div className="space-y-2 pt-1">
                {activeRoadmap.milestones.slice(0, 3).map((m) => (
                  <div key={m.id} className="flex items-center justify-between text-xs">
                    <span className="truncate text-slate-700 dark:text-slate-300">{m.title}</span>
                    <span className="ml-2 shrink-0 font-mono text-slate-500 tabular-nums">
                      {m.tasks.filter((t) => t.completed).length}/{m.tasks.length}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">No active roadmap yet.</p>
          )}

          <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Achievement Milestones
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {achievements.map((a) => (
                <div
                  key={a.title}
                  className={`rounded-lg border p-2.5 ${
                    a.unlocked
                      ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                      : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <Award
                      className={`h-3.5 w-3.5 ${
                        a.unlocked ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-xs font-medium text-slate-900 dark:text-white truncate">
                      {a.title}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {a.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recommended Opportunities & Deadlines */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Opportunities & Deadlines
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('opportunities')}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Explore All
            </button>
          </div>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingDeadlines.map((opp) => (
              <div key={opp.id} className="py-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{opp.title}</p>
                  {savedOppIds.has(opp.id) && (
                    <span className="shrink-0 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                      Saved
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {opp.category} · {opp.domain} · Due <span className="font-mono tabular-nums">{opp.deadline}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Internship Applications & Identity */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Internship Pipeline
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('jobs')}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Manage
              </button>
            </div>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {jobApplications.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">
                  No applications logged yet. Match a job description in Internships & Jobs.
                </p>
              ) : (
                jobApplications.slice(0, 4).map((job) => (
                  <div key={job.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {job.role}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {job.company} · Match <span className="font-mono tabular-nums">{job.matchScore}%</span>
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {job.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Resume ATS Score</p>
              <p className="font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                {workspace.identity?.resumeScore ?? 78}/100
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('identity')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Optimize Identity</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
