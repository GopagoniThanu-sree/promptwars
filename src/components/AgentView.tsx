import { useState } from 'react';
import { ArrowUpRight, Send, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { ModuleKey, WorkspacePayload } from '../types/careeros';

interface AgentViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
  onNavigate: (mod: ModuleKey) => void;
}

const EXAMPLE_PROMPTS = [
  'I am a second-year CSE student. What should I learn next?',
  'Create a six-month roadmap focus plan to become an AI engineer.',
  'Suggest three projects based on my current skills.',
  'Analyze my resume and tell me what is missing.',
  'What should I do this week to improve my career?',
  'Am I ready to apply for a software engineering internship?',
];

export function AgentView({ workspace, onRefresh, onNavigate }: AgentViewProps) {
  const { user, agentMessages, projects, roadmaps, identity, jobApplications } = workspace;

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [nextAction, setNextAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    if (!text.trim() || sending) return;
    setSending(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ nextBestAction?: string }>('/api/agent/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text.trim() }),
      });
      if (res.nextBestAction) {
        setNextAction(res.nextBestAction);
      }
      setInput('');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI Career Agent could not respond.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const activeRoadmap = roadmaps[0];
  const allTasks = activeRoadmap ? activeRoadmap.milestones.flatMap((m) => m.tasks) : [];
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapPct = allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          AI Career Agent — Connected Intelligence
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Your personal career advisor grounded in your live skills, roadmap progress, projects, resume score, deadlines, and applications.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Conversation Panel */}
        <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 min-h-[540px]">
          <div className="border-b border-slate-100 px-6 py-4 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                CareerOS Intelligence Thread
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Connected to 8 modules
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6 max-h-[440px]">
            {agentMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>

                {msg.role === 'assistant' &&
                  msg.actionSuggestions &&
                  msg.actionSuggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {msg.actionSuggestions.map((act) => (
                        <button
                          key={`${msg.id}-${act.label}`}
                          type="button"
                          onClick={() => onNavigate((act.module as ModuleKey) || 'dashboard')}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
                        >
                          <span>{act.label}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {sending && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Analyzing your skills, roadmap, projects, and deadlines...
              </div>
            )}
          </div>

          {nextAction && (
            <div className="mx-6 mb-3 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-slate-800 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-slate-200">
              <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                Recommended Next Step:{' '}
              </span>
              {nextAction}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-100 p-4 dark:border-slate-800 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your roadmap, skill gaps, projects, resume, or internships..."
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </form>
        </div>

        {/* Live Context & Example Prompts */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Live Context Fed to Agent
            </h3>
            <div className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Career Goal</span>
                <span className="font-medium text-slate-900 dark:text-white text-right">
                  {user.careerGoal}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Readiness Score</span>
                <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {user.readinessScore}/100
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Roadmap Progress</span>
                <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                  {roadmapPct}%
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Projects Tracked</span>
                <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                  {projects.length}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Resume ATS Score</span>
                <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                  {identity?.resumeScore ?? 78}/100
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Job Applications</span>
                <span className="font-mono text-slate-900 dark:text-white tabular-nums">
                  {jobApplications.length}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Quick Career Prompts
            </h3>
            <div className="space-y-2">
              {EXAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="block w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/40 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
