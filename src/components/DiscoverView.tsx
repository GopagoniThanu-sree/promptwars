import { useState } from 'react';
import { Check, Compass, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { apiFetch } from '../lib/api';
import type { ModuleKey, SkillEntry, WorkspacePayload } from '../types/careeros';

interface DiscoverViewProps {
  workspace: WorkspacePayload;
  onRefresh: () => Promise<void>;
  onNavigate: (mod: ModuleKey) => void;
}

const DOMAIN_CATALOG = [
  {
    domain: 'AI / Machine Learning Engineer',
    skills: ['Python', 'PyTorch', 'Linear Algebra', 'LLM Evals', 'FastAPI'],
    salary: '₹12L–₹28L / $115k–$165k',
    scope: 'Very High · Multimodal agents, model evals, and applied inference systems',
  },
  {
    domain: 'Full-Stack Web Developer',
    skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'System Design'],
    salary: '₹8L–₹22L / $95k–$145k',
    scope: 'High · Product engineering, AI-integrated SaaS apps, and edge runtimes',
  },
  {
    domain: 'Data Science & Analytics',
    skills: ['Python', 'SQL', 'Statistics', 'Pandas', 'Experimentation'],
    salary: '₹9L–₹20L / $95k–$140k',
    scope: 'High · Product experimentation, causal inference, and predictive modeling',
  },
  {
    domain: 'Cloud & DevOps Engineer',
    skills: ['Docker', 'Kubernetes', 'Terraform', 'Linux', 'Cloud SQL'],
    salary: '₹10L–₹24L / $105k–$155k',
    scope: 'Very High · Platform engineering, GPU infrastructure, and FinOps',
  },
  {
    domain: 'Cybersecurity Engineer',
    skills: ['AppSec', 'Network Security', 'OAuth 2.0', 'Threat Modeling', 'Linux'],
    salary: '₹9L–₹23L / $100k–$150k',
    scope: 'Very High · Zero-trust architecture, cloud posture, and AI security',
  },
  {
    domain: 'Product Design (UI/UX)',
    skills: ['Figma', 'Design Systems', 'User Research', 'Accessibility', 'Prototyping'],
    salary: '₹7L–₹18L / $85k–$130k',
    scope: 'Steady · AI-native interfaces, enterprise SaaS systems, and design ops',
  },
];

const ASSESSMENT_QUESTIONS = [
  {
    question: 'Which kind of engineering problem gives you the most energy?',
    options: [
      'Training models and analyzing metrics to improve prediction accuracy',
      'Designing responsive interfaces and end-to-end user products',
      'Architecting scalable APIs, databases, and fault-tolerant infrastructure',
      'Auditing systems for vulnerabilities and hardening security boundaries',
    ],
  },
  {
    question: 'When starting a weekend hackathon project, what role do you naturally take?',
    options: [
      'Core algorithms, data pipeline, or ML modeling lead',
      'Frontend architecture, UX flow, and product storytelling',
      'Backend database schema, deployment, and integration owner',
      'Team coordinator pitching the vision and product strategy',
    ],
  },
  {
    question: 'How do you prefer to learn a new technical concept?',
    options: [
      'Reading research papers and implementing the math from scratch',
      'Building an interactive visual prototype and iterating fast',
      'Reading official documentation and stress-testing edge cases',
      'Collaborating in workshops and reviewing real-world case studies',
    ],
  },
];

export function DiscoverView({ workspace, onRefresh, onNavigate }: DiscoverViewProps) {
  const { user } = workspace;

  const [name, setName] = useState(user.name);
  const [university, setUniversity] = useState(user.university ?? '');
  const [degree, setDegree] = useState(user.degree ?? '');
  const [yearOfStudy, setYearOfStudy] = useState(user.yearOfStudy ?? '2nd Year');
  const [careerGoal, setCareerGoal] = useState(user.careerGoal ?? 'AI / Machine Learning Engineer');
  const [interests, setInterests] = useState<string[]>(user.interests ?? []);
  const [skills, setSkills] = useState<SkillEntry[]>(user.skills ?? []);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState(65);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  const [answers, setAnswers] = useState<string[]>(ASSESSMENT_QUESTIONS.map((q) => q.options[0]));
  const [assessLoading, setAssessLoading] = useState(false);
  const [assessmentResult, setAssessmentResult] = useState<{
    summary: string;
    recommendedPaths: {
      domain: string;
      fitScore: number;
      rationale: string;
      requiredSkills: string[];
      salaryRange: string;
      futureScope: string;
    }[];
  } | null>(null);

  const [simTarget, setSimTarget] = useState('Cloud & DevOps Engineer');
  const [simMonths, setSimMonths] = useState(6);
  const [simHours, setSimHours] = useState(12);
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<{
    targetDomain: string;
    projectedReadiness: number;
    transferableSkills: string[];
    criticalGaps: string[];
    monthByMonthPlan: { period: string; focus: string; outcome: string }[];
    salaryRange: string;
    hiringOutlook: string;
    riskAndMitigation: string;
  } | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const availableInterests = [
    'AI / ML',
    'Web Development',
    'Data Science',
    'Cloud Computing',
    'Cybersecurity',
    'UI/UX',
    'Business & Product',
  ];

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleAddSkill = () => {
    if (!newSkillName.trim()) return;
    setSkills((prev) => [
      ...prev,
      {
        name: newSkillName.trim(),
        level: newSkillLevel,
        category: 'Technical',
        verified: false,
      },
    ]);
    setNewSkillName('');
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileSavedMsg(null);
    setErrorMsg(null);
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          university,
          degree,
          yearOfStudy,
          careerGoal,
          interests,
          skills,
        }),
      });
      await onRefresh();
      setProfileSavedMsg('Unified profile saved to PostgreSQL.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleRunAssessment = async () => {
    setAssessLoading(true);
    setErrorMsg(null);
    try {
      const payload = ASSESSMENT_QUESTIONS.map((q, idx) => ({
        question: q.question,
        answer: answers[idx],
      }));
      const res = await apiFetch<{
        assessment: {
          summary: string;
          recommendedPaths: {
            domain: string;
            fitScore: number;
            rationale: string;
            requiredSkills: string[];
            salaryRange: string;
            futureScope: string;
          }[];
        };
      }>('/api/discover/assess', {
        method: 'POST',
        body: JSON.stringify({ answers: payload }),
      });
      setAssessmentResult(res.assessment);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Assessment evaluation failed.');
    } finally {
      setAssessLoading(false);
    }
  };

  const handleAdoptPath = async (domain: string) => {
    setCareerGoal(domain);
    try {
      await apiFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ careerGoal: domain }),
      });
      await onRefresh();
      onNavigate('roadmap');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update career goal.');
    }
  };

  const handleSimulate = async () => {
    setSimLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<typeof simResult>('/api/discover/simulate', {
        method: 'POST',
        body: JSON.stringify({
          targetDomain: simTarget,
          timeframeMonths: simMonths,
          weeklyHours: simHours,
        }),
      });
      setSimResult(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setSimLoading(false);
    }
  };

  const aptitude = user.aptitudeProfile;
  const radarData = aptitude
    ? [
        { axis: 'Analytical', score: aptitude.analytical },
        { axis: 'Creative', score: aptitude.creative },
        { axis: 'Systems', score: aptitude.systems },
        { axis: 'Leadership', score: aptitude.leadership },
        { axis: 'Communication', score: aptitude.communication },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Discover — Where Should I Start?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Configure your unified student profile, evaluate aptitude dimensions, compare domains, and simulate career pivots.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {/* Onboarding Profile + Aptitude Radar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Student Career Profile
            </h2>
            {profileSavedMsg && (
              <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {profileSavedMsg}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Full Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              University / College
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Degree & Branch
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Year of Study
              <select
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option>1st Year</option>
                <option>2nd Year</option>
                <option>3rd Year</option>
                <option>4th Year</option>
                <option>Graduate / Masters</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Primary Career Goal
            <select
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {DOMAIN_CATALOG.map((d) => (
                <option key={d.domain} value={d.domain}>
                  {d.domain}
                </option>
              ))}
            </select>
          </label>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Domain Interests
            </p>
            <div className="flex flex-wrap gap-2">
              {availableInterests.map((item) => {
                const active = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleInterest(item)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
              Current Skills Inventory
            </p>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {skills.map((skill, idx) => (
                <div
                  key={`${skill.name}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {skill.name}
                    </span>
                    {skill.verified && (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={skill.level}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSkills((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, level: val } : s))
                        );
                      }}
                      className="w-24 accent-indigo-600"
                    />
                    <span className="w-9 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {skill.level}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setSkills((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-400 hover:text-red-500"
                      aria-label={`Remove ${skill.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newSkillName}
                onChange={(e) => setNewSkillName(e.target.value)}
                placeholder="Add skill (e.g. Kubernetes)"
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="number"
                min={10}
                max={100}
                value={newSkillLevel}
                onChange={(e) => setNewSkillLevel(Number(e.target.value))}
                className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white tabular-nums"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {profileSaving ? 'Saving Profile...' : 'Save Unified Profile'}
            </button>
          </div>
        </form>

        {/* Aptitude Radar & AI Assessment */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Aptitude & Strength Profile
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {aptitude?.summary ?? 'Run the AI assessment below to compute your aptitude axes.'}
            </p>
          </div>

          <div className="h-56 w-full">
            {radarData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#cbd5e1" />
                  <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    name="Aptitude"
                    dataKey="score"
                    stroke="#4f46e5"
                    fill="#4f46e5"
                    fillOpacity={0.25}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Complete assessment to render aptitude chart.
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              AI Interest & Personality Diagnostic
            </h3>
            {ASSESSMENT_QUESTIONS.map((q, idx) => (
              <label key={q.question} className="block text-xs text-slate-600 dark:text-slate-400">
                <span className="font-medium text-slate-800 dark:text-slate-200">{q.question}</span>
                <select
                  value={answers[idx]}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAnswers((prev) => prev.map((a, i) => (i === idx ? val : a)));
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {q.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>
            ))}
            <button
              type="button"
              onClick={handleRunAssessment}
              disabled={assessLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-indigo-600 dark:hover:bg-indigo-700"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{assessLoading ? 'Analyzing Profile...' : 'Run AI Aptitude Assessment'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recommended Paths from AI Assessment */}
      {assessmentResult && (
        <section className="rounded-xl border border-indigo-200 bg-white p-6 dark:border-indigo-900/60 dark:bg-slate-900 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            AI Personalized Career Path Recommendations
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {assessmentResult.recommendedPaths.map((path) => (
              <div
                key={path.domain}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-800 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {path.domain}
                    </h3>
                    <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {path.fitScore}% fit
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{path.rationale}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Skills: {path.requiredSkills.join(' · ')}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Compensation: {path.salaryRange}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdoptPath(path.domain)}
                  className="w-full rounded-lg border border-indigo-600 px-3 py-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                >
                  Set Goal & Generate Roadmap
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* AI Career Path Simulator */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            AI Career Path Simulator
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Test how fast you can reach industry readiness if you specialize or pivot based on your current skills.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 items-end">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 sm:col-span-2">
            Simulated Target Role
            <select
              value={simTarget}
              onChange={(e) => setSimTarget(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {DOMAIN_CATALOG.map((d) => (
                <option key={d.domain} value={d.domain}>
                  {d.domain}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Timeframe (Months)
            <input
              type="number"
              min={1}
              max={24}
              value={simMonths}
              onChange={(e) => setSimMonths(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white tabular-nums"
            />
          </label>
          <div className="flex gap-2 items-end">
            <label className="block flex-1 text-xs font-medium text-slate-600 dark:text-slate-300">
              Hrs/Week
              <input
                type="number"
                min={3}
                max={45}
                value={simHours}
                onChange={(e) => setSimHours(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white tabular-nums"
              />
            </label>
            <button
              type="button"
              onClick={handleSimulate}
              disabled={simLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Compass className="h-4 w-4" />
              <span>{simLoading ? 'Simulating...' : 'Simulate'}</span>
            </button>
          </div>
        </div>

        {simResult && (
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 lg:grid-cols-3">
            <div className="space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">Projected Readiness</p>
              <p className="font-mono text-3xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {simResult.projectedReadiness}/100
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Salary Band: {simResult.salaryRange}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Outlook: {simResult.hiringOutlook}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Transferable & Critical Gaps
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Transferable: {simResult.transferableSkills.join(' · ')}
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Gaps to close: {simResult.criticalGaps.join(' · ')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mitigation: {simResult.riskAndMitigation}
              </p>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Trajectory Milestones
              </p>
              {simResult.monthByMonthPlan.map((step) => (
                <div key={step.period} className="text-xs">
                  <span className="font-medium text-slate-900 dark:text-white">{step.period}:</span>{' '}
                  <span className="text-slate-600 dark:text-slate-300">{step.focus}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Domain Comparison Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Career Domain Comparison
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Compare required core skills, compensation bands, and multi-year hiring scope across tracks.
          </p>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Career Track</th>
                <th className="py-2.5 pr-4 font-medium">Required Core Skills</th>
                <th className="py-2.5 pr-4 font-medium">Entry Compensation</th>
                <th className="py-2.5 pr-4 font-medium">Future Scope</th>
                <th className="py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {DOMAIN_CATALOG.map((row) => (
                <tr key={row.domain} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white whitespace-nowrap">
                    {row.domain}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-300">
                    {row.skills.join(' · ')}
                  </td>
                  <td className="py-3 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap tabular-nums">
                    {row.salary}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400">
                    {row.scope}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleAdoptPath(row.domain)}
                      className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400 whitespace-nowrap"
                    >
                      Target Path
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
