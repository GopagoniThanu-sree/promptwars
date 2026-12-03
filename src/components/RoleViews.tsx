import { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus, Shield, Users } from 'lucide-react';
import { apiFetch } from '../lib/api';
import type {
  IdentityAssetsRecord,
  LearningItem,
  MentorSessionRecord,
  OpportunityRecord,
  ProjectRecord,
  UserProfile,
} from '../types/careeros';

export function MentorWorkspaceView() {
  const [data, setData] = useState<{
    students: UserProfile[];
    projects: ProjectRecord[];
    identities: IdentityAssetsRecord[];
    sessions: MentorSessionRecord[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [reviewProjectId, setReviewProjectId] = useState<number | null>(null);
  const [reviewText, setReviewText] = useState('');

  const [sessionStudentId, setSessionStudentId] = useState<number>(0);
  const [sessionTopic, setSessionTopic] = useState('Resume & Portfolio Architecture Check');
  const [sessionTime, setSessionTime] = useState('2026-12-12 18:00');

  const loadMentor = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<NonNullable<typeof data>>('/api/mentor/workspace');
      setData(res);
      if (res.students.length > 0 && sessionStudentId === 0) {
        setSessionStudentId(res.students[0].id);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load mentor workspace.');
    } finally {
      setLoading(false);
    }
  }, [sessionStudentId]);

  useEffect(() => {
    loadMentor();
  }, [loadMentor]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewProjectId || !reviewText.trim()) return;
    setErrorMsg(null);
    try {
      await apiFetch('/api/mentor/review-project', {
        method: 'POST',
        body: JSON.stringify({ projectId: reviewProjectId, feedback: reviewText.trim() }),
      });
      setReviewProjectId(null);
      setReviewText('');
      await loadMentor();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post review.');
    }
  };

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionStudentId || !sessionTopic.trim()) return;
    setErrorMsg(null);
    try {
      await apiFetch('/api/mentor/sessions', {
        method: 'POST',
        body: JSON.stringify({
          studentId: sessionStudentId,
          topic: sessionTopic.trim(),
          scheduledAt: sessionTime.trim(),
        }),
      });
      await loadMentor();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to schedule session.');
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading mentor cohort data...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Mentor Workspace
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Track assigned student readiness, review portfolio projects and resumes, and schedule 1:1 sessions.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <Users className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Students Overview ({data.students.length})
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.students.length === 0 ? (
                  <p className="py-6 text-sm text-slate-500">No students enrolled yet.</p>
                ) : (
                  data.students.map((st) => {
                    const idRec = data.identities.find((i) => i.userId === st.id);
                    return (
                      <div key={st.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            {st.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {st.careerGoal} · {st.yearOfStudy} · Resume Score{' '}
                            <span className="font-mono tabular-nums">
                              {idRec?.resumeScore ?? 75}/100
                            </span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                            {st.readinessScore}/100
                          </p>
                          <p className="text-[11px] text-slate-500">Readiness</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <form
              onSubmit={handleScheduleSession}
              className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Schedule Mentoring Session
                </h2>
              </div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Student
                <select
                  value={sessionStudentId}
                  onChange={(e) => setSessionStudentId(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {data.students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.email})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Session Topic
                <input
                  type="text"
                  value={sessionTopic}
                  onChange={(e) => setSessionTopic(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Date &amp; Time
                <input
                  type="text"
                  value={sessionTime}
                  onChange={(e) => setSessionTime(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Schedule 1:1 Session
              </button>

              {data.sessions.length > 0 && (
                <div className="border-t border-slate-100 pt-3 dark:border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Scheduled Sessions ({data.sessions.length})
                  </p>
                  {data.sessions.slice(0, 4).map((s) => (
                    <div key={s.id} className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-slate-900 dark:text-white">{s.topic}</span> ·{' '}
                      <span className="font-mono tabular-nums">{s.scheduledAt}</span>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* Project Review Queue */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Student Projects Review Queue ({data.projects.length})
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {data.projects.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-slate-200 p-4 dark:border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {p.title}
                    </h3>
                    <span className="text-xs text-slate-500">{p.status}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{p.description}</p>
                  {p.mentorFeedback && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      Mentor Note: {p.mentorFeedback}
                    </p>
                  )}
                  {reviewProjectId === p.id ? (
                    <form onSubmit={handleSubmitReview} className="space-y-2 pt-2">
                      <textarea
                        rows={2}
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Write constructive feedback..."
                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white"
                        >
                          Post Review
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewProjectId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setReviewProjectId(p.id);
                        setReviewText(p.mentorFeedback ?? '');
                      }}
                      className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {p.mentorFeedback ? 'Update Review' : 'Add Mentor Review'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function AdminConsoleView({ onWorkspaceRefresh }: { onWorkspaceRefresh: () => Promise<void> }) {
  const [data, setData] = useState<{
    users: UserProfile[];
    learningItems: LearningItem[];
    opportunities: OpportunityRecord[];
    analytics: {
      totalUsers: number;
      studentsCount: number;
      mentorsCount: number;
      totalProjects: number;
      totalApplications: number;
      avgReadiness: number;
    };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [courseTitle, setCourseTitle] = useState('');
  const [courseProvider, setCourseProvider] = useState('');
  const [courseDomain, setCourseDomain] = useState('AI / ML');
  const [courseUrl, setCourseUrl] = useState('https://developers.google.com/');

  const [oppTitle, setOppTitle] = useState('');
  const [oppOrg, setOppOrg] = useState('');
  const [oppCategory, setOppCategory] = useState('Hackathon');
  const [oppDeadline, setOppDeadline] = useState('2027-03-01');

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<NonNullable<typeof data>>('/api/admin/workspace');
      setData(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const handleRoleUpdate = async (userId: number, role: string) => {
    setErrorMsg(null);
    try {
      await apiFetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await loadAdmin();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Role update failed.');
    }
  };

  const handlePublishCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !courseProvider.trim()) return;
    setErrorMsg(null);
    try {
      await apiFetch('/api/admin/courses', {
        method: 'POST',
        body: JSON.stringify({
          title: courseTitle.trim(),
          provider: courseProvider.trim(),
          domain: courseDomain,
          url: courseUrl.trim(),
          resourceType: 'course',
          difficulty: 'Intermediate',
          duration: '8 hrs',
          skillsTaught: [courseDomain],
          description: 'Published via CareerOS Admin Console.',
        }),
      });
      setCourseTitle('');
      setCourseProvider('');
      await loadAdmin();
      await onWorkspaceRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish course.');
    }
  };

  const handlePublishOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim() || !oppOrg.trim()) return;
    setErrorMsg(null);
    try {
      await apiFetch('/api/admin/opportunities', {
        method: 'POST',
        body: JSON.stringify({
          title: oppTitle.trim(),
          organizer: oppOrg.trim(),
          category: oppCategory,
          domain: 'AI / ML',
          location: 'Remote',
          eligibility: 'University Students',
          deadline: oppDeadline,
          prizeOrStipend: 'Fellowship & Mentorship',
          applyUrl: 'https://devpost.com/',
          description: 'Published via CareerOS Admin Console.',
        }),
      });
      setOppTitle('');
      setOppOrg('');
      await loadAdmin();
      await onWorkspaceRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish opportunity.');
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
        Loading platform analytics &amp; management console...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Shield className="h-5 w-5 text-indigo-600" />
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Admin Console
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage users and roles, publish courses and opportunities, and monitor platform analytics.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {data.analytics.totalUsers}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Average Readiness</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {data.analytics.avgReadiness}/100
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Published Courses</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {data.learningItems.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Active Opportunities</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                {data.opportunities.length}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handlePublishCourse}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Publish Learning Resource
              </h2>
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Course or resource title"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={courseProvider}
                  onChange={(e) => setCourseProvider(e.target.value)}
                  placeholder="Provider (e.g. Coursera)"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <select
                  value={courseDomain}
                  onChange={(e) => setCourseDomain(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option>AI / ML</option>
                  <option>Web Development</option>
                  <option>Cloud Computing</option>
                  <option>Data Science</option>
                  <option>Cybersecurity</option>
                </select>
              </div>
              <input
                type="url"
                value={courseUrl}
                onChange={(e) => setCourseUrl(e.target.value)}
                placeholder="Resource URL"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Publish Course</span>
              </button>
            </form>

            <form
              onSubmit={handlePublishOpp}
              className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-3"
            >
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Publish Opportunity
              </h2>
              <input
                type="text"
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="Hackathon, internship, or scholarship title"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={oppOrg}
                  onChange={(e) => setOppOrg(e.target.value)}
                  placeholder="Organizer"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <select
                  value={oppCategory}
                  onChange={(e) => setOppCategory(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option>Hackathon</option>
                  <option>Internship</option>
                  <option>Scholarship</option>
                  <option>Open Source</option>
                  <option>Workshop</option>
                </select>
                <input
                  type="date"
                  value={oppDeadline}
                  onChange={(e) => setOppDeadline(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Publish Opportunity</span>
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              User &amp; Role Management
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 pr-4 font-medium">Name &amp; Email</th>
                    <th className="py-2 pr-4 font-medium">Career Goal</th>
                    <th className="py-2 pr-4 font-medium">Readiness</th>
                    <th className="py-2 text-right font-medium">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-2.5 pr-4">
                        <p className="font-medium text-slate-900 dark:text-white">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600 dark:text-slate-300">
                        {u.careerGoal}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs tabular-nums">
                        {u.readinessScore}/100
                      </td>
                      <td className="py-2.5 text-right">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleUpdate(u.id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          <option value="student">student</option>
                          <option value="mentor">mentor</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
