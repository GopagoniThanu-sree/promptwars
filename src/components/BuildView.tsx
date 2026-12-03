import { useState } from 'react';
import { Code2, ExternalLink, GitBranch, Plus, Sparkles } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { ProjectRecord, WorkspacePayload } from '../types/careeros';

interface BuildViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
}

interface ProjectIdea {
  title: string;
  domain: string;
  difficulty: string;
  description: string;
  technologies: string[];
  implementationSteps: string[];
}

export function BuildView({ workspace, onRefresh }: BuildViewProps) {
  const { projects } = workspace;

  const [ideaDomain, setIdeaDomain] = useState('AI / ML');
  const [ideaDifficulty, setIdeaDifficulty] = useState('Intermediate');
  const [ideasLoading, setIdeasLoading] = useState(false);
  const [ideas, setIdeas] = useState<ProjectIdea[]>([]);

  const [newTitle, setNewTitle] = useState('');
  const [newDomain, setNewDomain] = useState('Web Development');
  const [newDifficulty, setNewDifficulty] = useState('Intermediate');
  const [newTech, setNewTech] = useState('TypeScript, React, PostgreSQL');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);

  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [editingLinksId, setEditingLinksId] = useState<number | null>(null);
  const [githubDraft, setGithubDraft] = useState('');
  const [liveDraft, setLiveDraft] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerateIdeas = async () => {
    setIdeasLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<ProjectIdea[]>('/api/projects/ideas', {
        method: 'POST',
        body: JSON.stringify({ domain: ideaDomain, difficulty: ideaDifficulty }),
      });
      setIdeas(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate project ideas.');
    } finally {
      setIdeasLoading(false);
    }
  };

  const handleAdoptIdea = async (idea: ProjectIdea) => {
    setErrorMsg(null);
    try {
      await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify(idea),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not add project.');
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDesc.trim()) return;
    setCreating(true);
    setErrorMsg(null);
    try {
      await apiFetch('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          title: newTitle.trim(),
          domain: newDomain,
          difficulty: newDifficulty,
          description: newDesc.trim(),
          technologies: newTech
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });
      setNewTitle('');
      setNewDesc('');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not create project.');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateStatus = async (project: ProjectRecord, status: string, progressPercent: number) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, progressPercent }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update project.');
    }
  };

  const handleSaveLinks = async (projectId: number) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/projects/${projectId}`, {
        method: 'PATCH',
        body: JSON.stringify({ githubUrl: githubDraft, liveUrl: liveDraft }),
      });
      setEditingLinksId(null);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save repository links.');
    }
  };

  const handleAiReview = async (projectId: number) => {
    setReviewingId(projectId);
    setErrorMsg(null);
    try {
      await apiFetch(`/api/projects/${projectId}/review`, { method: 'POST' });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI project review failed.');
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Build &amp; Showcase — What Can I Create?
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Generate real-world project blueprints, track build milestones, attach GitHub repos, and get AI architectural feedback.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* AI Project Idea Generator + Custom Project Creator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            AI Project Idea Generator
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Domain
              <select
                value={ideaDomain}
                onChange={(e) => setIdeaDomain(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>AI / ML</option>
                <option>Web Development</option>
                <option>Cloud Computing</option>
                <option>Data Science</option>
                <option>Cybersecurity</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Difficulty
              <select
                value={ideaDifficulty}
                onChange={(e) => setIdeaDifficulty(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
            <button
              type="button"
              onClick={handleGenerateIdeas}
              disabled={ideasLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              <span>{ideasLoading ? 'Thinking...' : 'Generate Ideas'}</span>
            </button>
          </div>

          {ideas.length > 0 && (
            <div className="divide-y divide-slate-100 border-t border-slate-100 pt-3 dark:divide-slate-800 dark:border-slate-800">
              {ideas.map((idea) => (
                <div key={idea.title} className="py-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {idea.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleAdoptIdea(idea)}
                      className="shrink-0 rounded-lg border border-indigo-600 px-2.5 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                    >
                      Add to Workspace
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{idea.description}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Stack: {idea.technologies.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleCreateCustom}
          className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-3"
        >
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Log Custom Portfolio Project
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Project title"
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <div className="flex gap-2">
              <select
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>AI / ML</option>
                <option>Web Development</option>
                <option>Cloud Computing</option>
                <option>Data Science</option>
              </select>
              <select
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
          </div>
          <input
            type="text"
            value={newTech}
            onChange={(e) => setNewTech(e.target.value)}
            placeholder="Technologies (comma-separated)"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Problem statement, architecture, and key results..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-indigo-600"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{creating ? 'Saving...' : 'Create Project'}</span>
          </button>
        </form>
      </div>

      {/* Project Showcase Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Your Portfolio Showcase ({projects.length})
        </h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {projects.map((project) => (
            <article
              key={project.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between"
            >
              <div>
                {project.imageUrl ? (
                  <img
                    src={project.imageUrl}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    className="h-48 w-full object-cover border-b border-slate-200 dark:border-slate-800"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-between border-b border-slate-200 bg-gradient-to-br from-slate-100 to-indigo-50 px-6 dark:border-slate-800 dark:from-slate-800 dark:to-indigo-950/40">
                    <div>
                      <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {project.domain} · {project.difficulty}
                      </p>
                      <p className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {project.title}
                      </p>
                    </div>
                    <Code2 className="h-8 w-8 text-indigo-500/60" />
                  </div>
                )}

                <div className="p-6 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {project.domain} · {project.difficulty} · {project.status}
                      </p>
                      <h3 className="mt-0.5 font-display text-lg font-semibold text-slate-900 dark:text-white">
                        {project.title}
                      </h3>
                    </div>
                    <span className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {project.progressPercent}%
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300">{project.description}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Stack: {(project.technologies ?? []).join(' · ')}
                  </p>

                  {project.implementationSteps && project.implementationSteps.length > 0 && (
                    <div className="border-t border-slate-100 pt-3 dark:border-slate-800">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Implementation Guide
                      </p>
                      <ul className="list-disc pl-4 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                        {project.implementationSteps.slice(0, 4).map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {project.aiFeedback && (
                    <div className="rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 text-xs text-slate-700 dark:border-indigo-900/60 dark:bg-indigo-950/30 dark:text-slate-200">
                      <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                        AI Review:{' '}
                      </span>
                      {project.aiFeedback}
                    </div>
                  )}

                  {project.mentorFeedback && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-slate-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-slate-200">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                        Mentor Feedback:{' '}
                      </span>
                      {project.mentorFeedback}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 px-6 py-4 dark:border-slate-800 space-y-3">
                {editingLinksId === project.id ? (
                  <div className="space-y-2">
                    <input
                      type="url"
                      value={githubDraft}
                      onChange={(e) => setGithubDraft(e.target.value)}
                      placeholder="https://github.com/username/repo"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <input
                      type="url"
                      value={liveDraft}
                      onChange={(e) => setLiveDraft(e.target.value)}
                      placeholder="https://live-demo-url.com"
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveLinks(project.id)}
                        className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white"
                      >
                        Save Links
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingLinksId(null)}
                        className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs">
                      {project.githubUrl && (
                        <a
                          href={project.githubUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-600 dark:text-slate-300"
                        >
                          <GitBranch className="h-3.5 w-3.5" />
                          <span>Repo</span>
                        </a>
                      )}
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-slate-700 hover:text-indigo-600 dark:text-slate-300"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Live Demo</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLinksId(project.id);
                          setGithubDraft(project.githubUrl ?? '');
                          setLiveDraft(project.liveUrl ?? '');
                        }}
                        className="text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Edit Links
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {project.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(project, 'Completed', 100)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          Mark Complete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleAiReview(project.id)}
                        disabled={reviewingId === project.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
                      >
                        <Sparkles className="h-3 w-3" />
                        <span>{reviewingId === project.id ? 'Reviewing...' : 'AI Review'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
