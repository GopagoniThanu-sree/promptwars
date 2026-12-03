import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Compass,
  Map,
  BookOpen,
  Code2,
  Calendar,
  FileText,
  Briefcase,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { publicFetch } from '../lib/api';
import type { LearningItem, OpportunityRecord } from '../types/careeros';

interface LandingGateProps {
  onSignIn: () => Promise<void>;
  authLoading: boolean;
  authError: string | null;
  darkMode: boolean;
  onToggleDark: () => void;
}

const MODULES = [
  {
    key: '01',
    title: 'Discover',
    desc: 'Aptitude diagnostics, domain comparison, and career path simulation.',
    icon: Compass,
  },
  {
    key: '02',
    title: 'Roadmap',
    desc: 'AI-generated milestones, weekly checkpoints, and live skill-gap telemetry.',
    icon: Map,
  },
  {
    key: '03',
    title: 'Learn & Upskill',
    desc: 'Curated courses, documentation paths, and AI skill verification quizzes.',
    icon: BookOpen,
  },
  {
    key: '04',
    title: 'Build & Showcase',
    desc: 'Tailored project blueprints, progress tracking, and staff-level AI code reviews.',
    icon: Code2,
  },
  {
    key: '05',
    title: 'Opportunities',
    desc: 'Hackathons, fellowships, open source, and deadline reminders.',
    icon: Calendar,
  },
  {
    key: '06',
    title: 'Professional Identity',
    desc: 'ATS resume scorer, LinkedIn optimizer, live GitHub analysis, and portfolio builder.',
    icon: FileText,
  },
  {
    key: '07',
    title: 'Internships & Jobs',
    desc: 'Resume-to-JD compatibility matching, application tracker, and AI mock interviews.',
    icon: Briefcase,
  },
  {
    key: '08',
    title: 'AI Career Agent',
    desc: 'Central intelligence connected across your skills, projects, deadlines, and goals.',
    icon: Sparkles,
  },
];

export function LandingGate({
  onSignIn,
  authLoading,
  authError,
  darkMode,
  onToggleDark,
}: LandingGateProps) {
  const [catalog, setCatalog] = useState<{
    learningItems: LearningItem[];
    opportunities: OpportunityRecord[];
  } | null>(null);

  useEffect(() => {
    publicFetch<{ learningItems: LearningItem[]; opportunities: OpportunityRecord[] }>(
      '/api/public/catalog'
    )
      .then(setCatalog)
      .catch(() => {
        // Catalog preview is optional on landing view
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            CareerOS
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#modules" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Modules
            </a>
            <a href="#catalog" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Live Catalog
            </a>
            <a href="#roles" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap shrink-0">
              Roles
            </a>
          </nav>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleDark}
              aria-label="Toggle color theme"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onSignIn}
              disabled={authLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <span>{authLoading ? 'Signing in...' : 'Continue with Google'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl px-6 py-12 space-y-16">
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Student Career Operating System
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl text-balance">
              One connected command center from discovery to offer letter.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Discover your strongest engineering track, build an adaptive six-month roadmap, verify
              skills with real quizzes, ship portfolio projects, optimize your resume and GitHub,
              and prepare for interviews with an AI Career Agent grounded in your live progress.
            </p>

            {authError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
              >
                {authError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onSignIn}
                disabled={authLoading}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <span>{authLoading ? 'Connecting Workspace...' : 'Sign In with Google'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#modules"
                className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Explore 8 Modules
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-slate-200 pt-6 dark:border-slate-800">
              <div>
                <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  8
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Connected Career Modules</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  3
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Student, Mentor & Admin Roles</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                  100%
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">PostgreSQL Persistent State</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <img
                src="/src/assets/images/hero_careeros_command_1796279379635.jpg"
                alt="Student engineering workspace powered by CareerOS"
                referrerPolicy="no-referrer"
                className="h-72 w-full object-cover lg:h-full"
              />
            </div>
          </div>
        </section>

        <section id="modules" className="space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              Eight Unified Career Modules
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Every assessment, course, project, and job application shares one unified PostgreSQL student profile.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.key}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {mod.key}
                    </span>
                    <Icon className="h-4 w-4 text-slate-400" />
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-slate-900 dark:text-white">
                    {mod.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {mod.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {catalog && (
          <section id="catalog" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Sample Learning Catalog
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  PostgreSQL Live Read
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {catalog.learningItems.slice(0, 4).map((item) => (
                  <div key={item.id} className="py-3.5">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.provider} · {item.domain} · {item.difficulty} · {item.duration}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  Sample Opportunities Feed
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Curated & Admin-Managed
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {catalog.opportunities.slice(0, 4).map((opp) => (
                  <div key={opp.id} className="py-3.5">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      {opp.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {opp.category} · {opp.organizer} · Due {opp.deadline} · {opp.prizeOrStipend}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section id="roles" className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Multi-Role Ecosystem
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Student</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Complete discovery assessments, follow personalized roadmaps, build showcased projects, optimize resumes, and collaborate with the AI Career Agent.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Mentor</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Monitor student readiness, review project architectures and resumes, and schedule structured mentoring sessions.
              </p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Admin</h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Manage platform user roles, publish new learning tracks and verified opportunities, and inspect cohort analytics.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
