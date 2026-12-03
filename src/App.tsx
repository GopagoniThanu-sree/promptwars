import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  Code2,
  Compass,
  FileText,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Moon,
  Shield,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { AgentView } from './components/AgentView';
import { BuildView } from './components/BuildView';
import { DashboardView } from './components/DashboardView';
import { DiscoverView } from './components/DiscoverView';
import { IdentityView } from './components/IdentityView';
import { JobsView } from './components/JobsView';
import { LandingGate } from './components/LandingGate';
import { LearnView } from './components/LearnView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { RoadmapView } from './components/RoadmapView';
import { AdminConsoleView, MentorWorkspaceView } from './components/RoleViews';
import { apiFetch } from './lib/api';
import { auth, googleAuthProvider } from './lib/firebase';
import type { ModuleKey, UserRole, WorkspacePayload } from './types/careeros';

const NAV_ITEMS: { key: ModuleKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'discover', label: '01. Discover', icon: Compass },
  { key: 'roadmap', label: '02. Roadmap', icon: Map },
  { key: 'learn', label: '03. Learn & Upskill', icon: BookOpen },
  { key: 'build', label: '04. Build & Showcase', icon: Code2 },
  { key: 'opportunities', label: '05. Opportunities', icon: Calendar },
  { key: 'identity', label: '06. Identity', icon: FileText },
  { key: 'jobs', label: '07. Internships & Jobs', icon: Briefcase },
  { key: 'agent', label: '08. AI Career Agent', icon: Sparkles },
];

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [activeModule, setActiveModule] = useState<ModuleKey>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  const loadWorkspace = useCallback(async () => {
    if (!auth.currentUser) return;
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const data = await apiFetch<WorkspacePayload>('/api/workspace');
      setWorkspace(data);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Failed to load CareerOS workspace.');
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setFirebaseUser(fbUser);
      setAuthReady(true);
      if (fbUser) {
        loadWorkspace();
      } else {
        setWorkspace(null);
      }
    });
    return () => unsubscribe();
  }, [loadWorkspace]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In could not be completed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setWorkspace(null);
    setActiveModule('dashboard');
  };

  const handleRoleSwitch = async (nextRole: UserRole) => {
    try {
      await apiFetch('/api/profile/role', {
        method: 'POST',
        body: JSON.stringify({ role: nextRole }),
      });
      await loadWorkspace();
      if (nextRole === 'mentor') setActiveModule('mentor');
      else if (nextRole === 'admin') setActiveModule('admin');
      else setActiveModule('dashboard');
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Could not switch role.');
    }
  };

  const handleMarkNotificationRead = async (id: number) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      await loadWorkspace();
    } catch {
      // Ignore silent read mark errors
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600 dark:bg-slate-950 dark:text-slate-300">
        Initializing CareerOS...
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <LandingGate
        onSignIn={handleSignIn}
        authLoading={authLoading}
        authError={authError}
        darkMode={darkMode}
        onToggleDark={() => setDarkMode((d) => !d)}
      />
    );
  }

  if (workspaceLoading && !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="space-y-3 text-center">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Loading your CareerOS Workspace
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Syncing unified profile, roadmaps, and AI Career Agent...
          </p>
        </div>
      </div>
    );
  }

  if (workspaceError && !workspace) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Workspace Unavailable
          </h1>
          <p className="text-sm text-red-600 dark:text-red-400">{workspaceError}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={loadWorkspace}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!workspace) return null;

  const { user, notifications } = workspace;
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const currentTitle =
    activeModule === 'mentor'
      ? 'Mentor Workspace'
      : activeModule === 'admin'
      ? 'Admin Console'
      : NAV_ITEMS.find((i) => i.key === activeModule)?.label ?? 'Dashboard';

  const selectModule = (mod: ModuleKey) => {
    setActiveModule(mod);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => selectModule('dashboard')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
          >
            CareerOS
          </button>
          <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 tabular-nums">
            {user.readinessScore}/100
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => selectModule(item.key)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          {(user.role === 'mentor' || user.role === 'admin') && (
            <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-1">
              <p className="px-3 pb-1 text-[11px] font-semibold text-slate-400">
                Role Workspaces
              </p>
              <button
                type="button"
                onClick={() => selectModule('mentor')}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  activeModule === 'mentor'
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Users className="h-4 w-4 shrink-0" />
                <span>Mentor Workspace</span>
              </button>
              {user.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => selectModule('admin')}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    activeModule === 'admin'
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Shield className="h-4 w-4 shrink-0" />
                  <span>Admin Console</span>
                </button>
              )}
            </div>
          )}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-slate-800 space-y-3">
          {workspace.canSwitchRoles && (
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Active Role View
              <select
                value={user.role}
                onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="student">Student</option>
                <option value="mentor">Mentor</option>
                <option value="admin">Admin</option>
              </select>
            </label>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={user.avatarUrl || '/src/assets/images/avatar_student_default_1796279379234.jpg'}
                alt={user.name}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src =
                    '/src/assets/images/avatar_student_default_1796279379234.jpg';
                }}
                className="h-8 w-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                  {user.name}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {user.role}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white p-4 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-lg font-bold text-slate-900 dark:text-white">
                CareerOS
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-slate-500"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => selectModule(item.key)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      activeModule === item.key
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
              {(user.role === 'mentor' || user.role === 'admin') && (
                <button
                  type="button"
                  onClick={() => selectModule('mentor')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  <Users className="h-4 w-4" />
                  <span>Mentor Workspace</span>
                </button>
              )}
              {user.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => selectModule('admin')}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  <Shield className="h-4 w-4" />
                  <span>Admin Console</span>
                </button>
              )}
            </nav>
            <div className="border-t border-slate-200 pt-3 dark:border-slate-800 space-y-2">
              {workspace.canSwitchRoles && (
                <select
                  value={user.role}
                  onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="student">Student</option>
                  <option value="mentor">Mentor</option>
                  <option value="admin">Admin</option>
                </select>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-6 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden dark:border-slate-700 dark:text-slate-300"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">CareerOS</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 dark:text-white truncate">
                {currentTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 rounded-full bg-indigo-600 px-1.5 text-[10px] font-semibold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-slate-900 z-40">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      Smart Deadline &amp; Progress Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-xs text-slate-500">No alerts yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className="py-2.5 space-y-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-medium text-slate-900 dark:text-white">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <button
                                type="button"
                                onClick={() => handleMarkNotificationRead(n.id)}
                                className="text-[11px] text-indigo-600 hover:underline"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle color theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => selectModule('agent')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">AI Career Agent</span>
              <span className="sm:hidden">Agent</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeModule}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeModule === 'dashboard' && (
                <DashboardView
                  workspace={workspace}
                  onNavigate={selectModule}
                  onRefresh={loadWorkspace}
                />
              )}
              {activeModule === 'discover' && (
                <DiscoverView
                  workspace={workspace}
                  onRefresh={loadWorkspace}
                  onNavigate={selectModule}
                />
              )}
              {activeModule === 'roadmap' && (
                <RoadmapView workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {activeModule === 'learn' && (
                <LearnView workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {activeModule === 'build' && (
                <BuildView workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {activeModule === 'opportunities' && (
                <OpportunitiesView workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {activeModule === 'identity' && (
                <IdentityView workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {activeModule === 'jobs' && (
                <JobsView workspace={workspace} onRefresh={loadWorkspace} />
              )}
              {activeModule === 'agent' && (
                <AgentView
                  workspace={workspace}
                  onRefresh={loadWorkspace}
                  onNavigate={selectModule}
                />
              )}
              {activeModule === 'mentor' && <MentorWorkspaceView />}
              {activeModule === 'admin' && (
                <AdminConsoleView onWorkspaceRefresh={loadWorkspace} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
