import { useState } from 'react';
import { CheckSquare, Sparkles, Square } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../lib/api';
import type { RoadmapMilestone, WorkspacePayload } from '../types/careeros';

interface RoadmapViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
}

export function RoadmapView({ workspace, onRefresh }: RoadmapViewProps) {
  const { user, roadmaps } = workspace;
  const [selectedId, setSelectedId] = useState<number | null>(roadmaps[0]?.id ?? null);
  const [targetGoal, setTargetGoal] = useState(user.careerGoal ?? 'AI / Machine Learning Engineer');
  const [timeframe, setTimeframe] = useState('6 Months');
  const [focusNote, setFocusNote] = useState('');
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeRoadmap =
    roadmaps.find((r) => r.id === selectedId) ?? roadmaps[0] ?? null;

  const allTasks = activeRoadmap ? activeRoadmap.milestones.flatMap((m) => m.tasks) : [];
  const completedCount = allTasks.filter((t) => t.completed).length;
  const completionPct = allTasks.length > 0 ? Math.round((completedCount / allTasks.length) * 100) : 0;

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setErrorMsg(null);
    try {
      const created = await apiFetch<{ id: number }>('/api/roadmaps/generate', {
        method: 'POST',
        body: JSON.stringify({
          careerGoal: targetGoal,
          timeframe,
          focusNote,
        }),
      });
      await onRefresh();
      setSelectedId(created.id);
      setFocusNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleTask = async (milestoneId: string, taskId: string) => {
    if (!activeRoadmap) return;
    setErrorMsg(null);
    const updatedMilestones: RoadmapMilestone[] = activeRoadmap.milestones.map((m) => {
      if (m.id !== milestoneId) return m;
      const tasks = m.tasks.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      );
      const completed = tasks.length > 0 && tasks.every((t) => t.completed);
      return { ...m, tasks, completed };
    });

    try {
      await apiFetch(`/api/roadmaps/${activeRoadmap.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ milestones: updatedMilestones }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save milestone progress.');
    }
  };

  const gapChartData = (activeRoadmap?.skillGaps ?? []).map((g) => ({
    name: g.skill,
    Current: g.current,
    Target: g.target,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Roadmap — What&apos;s Next?
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          AI-generated learning milestones, weekly/monthly checkpoints, and live skill gap analysis.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* AI Roadmap Generator */}
      <form
        onSubmit={handleGenerateRoadmap}
        className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Generate Personalized AI Roadmap
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 items-end">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Target Role
            <input
              type="text"
              value={targetGoal}
              onChange={(e) => setTargetGoal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Timeframe
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option>3 Months</option>
              <option>6 Months</option>
              <option>12 Months</option>
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Custom Focus (Optional)
            <input
              type="text"
              value={focusNote}
              onChange={(e) => setFocusNote(e.target.value)}
              placeholder="e.g. Summer internship prep + RAG projects"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>{generating ? 'Generating Plan...' : 'Generate Roadmap'}</span>
          </button>
        </div>
      </form>

      {/* Saved Roadmaps Switcher */}
      {roadmaps.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {roadmaps.map((rm) => (
            <button
              key={rm.id}
              type="button"
              onClick={() => setSelectedId(rm.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                activeRoadmap?.id === rm.id
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {rm.title} ({rm.timeframe})
            </button>
          ))}
        </div>
      )}

      {activeRoadmap ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Milestones Timeline */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {activeRoadmap.title}
                </h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  {activeRoadmap.summary}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-mono text-2xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {completionPct}%
                </p>
                <p className="text-[11px] text-slate-500 tabular-nums">
                  {completedCount}/{allTasks.length} tasks
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {activeRoadmap.milestones.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {m.phase} · {m.timeframe}
                      </p>
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {m.title}
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {m.completed ? 'Completed' : 'In Progress'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Focus: {m.skills.join(' · ')}
                  </p>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {m.tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => handleToggleTask(m.id, task.id)}
                        className="flex w-full items-start gap-2.5 py-2 text-left text-sm hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {task.completed ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <span
                          className={
                            task.completed
                              ? 'line-through text-slate-400'
                              : 'text-slate-800 dark:text-slate-200'
                          }
                        >
                          {task.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Skill Gap Analyzer */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Personalized Skill Gap Analyzer
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Current proficiency compared against industry benchmarks for {activeRoadmap.careerGoal}.
              </p>
            </div>

            <div className="h-64 w-full">
              {gapChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={gapChartData}
                    layout="vertical"
                    margin={{ top: 5, right: 16, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={110}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                    />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Current" fill="#06b6d4" radius={[0, 4, 4, 0]} barSize={12} />
                    <Bar dataKey="Target" fill="#4f46e5" radius={[0, 4, 4, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-500">
                  No skill gaps recorded for this roadmap.
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2 dark:divide-slate-800 dark:border-slate-800">
              {(activeRoadmap.skillGaps ?? []).map((gap) => (
                <div key={gap.skill} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{gap.skill}</p>
                    <p className="text-slate-500">Priority: {gap.priority}</p>
                  </div>
                  <p className="font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                    {gap.current}% → {gap.target}%
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Generate your first personalized roadmap above to track weekly milestones and skill gaps.
        </div>
      )}
    </div>
  );
}
