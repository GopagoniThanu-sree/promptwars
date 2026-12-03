import { useState } from 'react';
import { Bell, Bookmark, Check, ExternalLink, Search } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type { WorkspacePayload } from '../types/careeros';

interface OpportunitiesViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
}

export function OpportunitiesView({ workspace, onRefresh }: OpportunitiesViewProps) {
  const { opportunities, savedOpportunities } = workspace;

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [domainFilter, setDomainFilter] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const savedMap = new Map(savedOpportunities.map((s) => [s.opportunityId, s]));
  const categories = ['All', 'Hackathon', 'Internship', 'Open Source', 'Scholarship', 'Competition', 'Workshop'];
  const domains = ['All', ...Array.from(new Set(opportunities.map((o) => o.domain)))];

  const filtered = opportunities.filter((opp) => {
    if (categoryFilter !== 'All' && opp.category !== categoryFilter) return false;
    if (domainFilter !== 'All' && opp.domain !== domainFilter) return false;
    if (savedOnly && !savedMap.has(opp.id)) return false;
    if (
      searchQuery.trim() &&
      !opp.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !opp.organizer.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const handleAction = async (
    oppId: number,
    action: 'save' | 'unsave' | 'mark_applied' | 'toggle_reminder'
  ) => {
    setBusyId(oppId);
    setErrorMsg(null);
    try {
      await apiFetch(`/api/opportunities/${oppId}/action`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Opportunities — Where Can I Participate?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Hackathons, internships, open-source programs, scholarships, and deadline reminders.
          </p>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {savedOpportunities.length} saved · {savedOpportunities.filter((s) => s.reminderEnabled).length} reminders active
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d === 'All' ? 'All Domains' : d}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setSavedOnly((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                savedOnly
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Saved Only ({savedOpportunities.length})
            </button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or organizer..."
              className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Opportunities List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No opportunities match your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((opp) => {
            const saved = savedMap.get(opp.id);
            return (
              <div
                key={opp.id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-indigo-600 dark:text-indigo-400">
                        {opp.category} · {opp.domain} · {opp.location}
                      </p>
                      <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                        {opp.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{opp.organizer}</p>
                    </div>
                    <span className="shrink-0 font-mono text-xs font-medium text-amber-700 dark:text-amber-400 tabular-nums">
                      Due {opp.deadline}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{opp.description}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Eligibility: {opp.eligibility} · Award: {opp.prizeOrStipend}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === opp.id}
                      onClick={() => handleAction(opp.id, saved ? 'unsave' : 'save')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        saved
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>{saved ? 'Saved' : 'Save'}</span>
                    </button>
                    {saved && (
                      <button
                        type="button"
                        disabled={busyId === opp.id}
                        onClick={() => handleAction(opp.id, 'toggle_reminder')}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                          saved.reminderEnabled
                            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        <Bell className="h-3.5 w-3.5" />
                        <span>{saved.reminderEnabled ? 'Reminder On' : 'Reminder Off'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busyId === opp.id}
                      onClick={() => handleAction(opp.id, 'mark_applied')}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        saved?.status === 'Applied'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>{saved?.status === 'Applied' ? 'Applied' : 'Mark Applied'}</span>
                    </button>
                  </div>
                  <a
                    href={opp.applyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <span>Official Link</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
