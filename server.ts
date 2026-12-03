import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  addMentorProjectReview,
  addWeeklyGoal,
  adminCreateLearningItem,
  adminCreateOpportunity,
  adminUpdateUserRole,
  appendAgentMessage,
  createJobApplicationRecord,
  createMentorSession,
  createMockInterviewRecord,
  createProjectRecord,
  createRoadmapRecord,
  getAdminWorkspace,
  getFullWorkspace,
  getMentorWorkspace,
  getOrCreateUser,
  getPublicCatalog,
  markNotificationRead,
  OWNER_EMAIL,
  switchUserRole,
  toggleSavedOpportunity,
  toggleWeeklyGoal,
  updateIdentityAssetsRecord,
  updateJobApplicationStatus,
  updateProjectRecord,
  updateRoadmapMilestones,
  updateUserProfile,
  upsertLearningProgress,
} from './src/db/repository.ts';
import {
  analyzeGitHubProfileAI,
  evaluateMockInterview,
  extractGeminiError,
  generateMockInterviewQuestion,
  generatePersonalizedRoadmap,
  generateProjectIdeas,
  generateSkillQuiz,
  generateWeeklyCareerPlan,
  matchJobWithATS,
  optimizeIdentity,
  reviewProjectQuality,
  runCareerAgentChat,
  runDiscoverAssessment,
  simulateCareerPath,
} from './src/lib/gemini.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

async function resolveDbUser(req: AuthRequest) {
  const uid = req.user?.uid;
  const email = req.user?.email;
  if (!uid || !email) {
    throw new Error('Authenticated user identity missing.');
  }
  return getOrCreateUser(uid, email, req.user?.name, req.user?.picture);
}

// Lightweight health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Public catalog for pre-sign-in overview
app.get('/api/public/catalog', async (_req, res) => {
  try {
    const catalog = await getPublicCatalog();
    res.json(catalog);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load catalog.' });
  }
});

// Unified Workspace Bootstrap
app.get('/api/workspace', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const workspace = await getFullWorkspace(user.id);
    res.json({
      ...workspace,
      canSwitchRoles: user.email.toLowerCase() === OWNER_EMAIL.toLowerCase() || user.role === 'admin',
    });
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load workspace.' });
  }
});

// Profile & Role Switch
app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const {
      name,
      university,
      degree,
      yearOfStudy,
      careerGoal,
      experienceLevel,
      interests,
      skills,
      githubUsername,
      linkedinUrl,
      bio,
    } = req.body ?? {};
    const updated = await updateUserProfile(user.id, {
      ...(typeof name === 'string' && name.trim() ? { name: name.trim() } : {}),
      ...(typeof university === 'string' ? { university: university.trim() } : {}),
      ...(typeof degree === 'string' ? { degree: degree.trim() } : {}),
      ...(typeof yearOfStudy === 'string' ? { yearOfStudy: yearOfStudy.trim() } : {}),
      ...(typeof careerGoal === 'string' && careerGoal.trim() ? { careerGoal: careerGoal.trim() } : {}),
      ...(typeof experienceLevel === 'string' ? { experienceLevel: experienceLevel.trim() } : {}),
      ...(Array.isArray(interests) ? { interests } : {}),
      ...(Array.isArray(skills) ? { skills } : {}),
      ...(typeof githubUsername === 'string' ? { githubUsername: githubUsername.trim() } : {}),
      ...(typeof linkedinUrl === 'string' ? { linkedinUrl: linkedinUrl.trim() } : {}),
      ...(typeof bio === 'string' ? { bio: bio.trim() } : {}),
    });
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile.' });
  }
});

app.post('/api/profile/role', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { role } = req.body ?? {};
    if (role !== 'student' && role !== 'mentor' && role !== 'admin') {
      return res.status(400).json({ error: 'Invalid role selected.' });
    }
    const updated = await switchUserRole(user.id, user.email, role);
    res.json(updated);
  } catch (err: unknown) {
    res.status(403).json({ error: err instanceof Error ? err.message : 'Role switch denied.' });
  }
});

// Module 1: Discover Assessment & Career Path Simulator
app.post('/api/discover/assess', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { answers } = req.body ?? {};
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ error: 'Please answer the assessment questions first.' });
    }
    const result = await runDiscoverAssessment({
      name: user.name,
      degree: user.degree ?? 'Computer Science',
      yearOfStudy: user.yearOfStudy ?? '2nd Year',
      interests: user.interests ?? [],
      skills: (user.skills ?? []).map((s) => ({ name: s.name, level: s.level })),
      answers,
    });
    const updatedUser = await updateUserProfile(user.id, {
      aptitudeProfile: {
        analytical: result.analytical,
        creative: result.creative,
        systems: result.systems,
        leadership: result.leadership,
        communication: result.communication,
        summary: result.summary,
        recommendedPaths: result.recommendedPaths.map((p) => p.domain),
      },
    });
    res.json({ assessment: result, user: updatedUser });
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/discover/simulate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { targetDomain, timeframeMonths, weeklyHours } = req.body ?? {};
    if (!targetDomain || typeof targetDomain !== 'string') {
      return res.status(400).json({ error: 'Target career domain is required.' });
    }
    const simulation = await simulateCareerPath({
      currentGoal: user.careerGoal ?? 'Software Engineer',
      targetDomain: targetDomain.trim(),
      timeframeMonths: Number(timeframeMonths) || 6,
      weeklyHours: Number(weeklyHours) || 12,
      skills: (user.skills ?? []).map((s) => ({ name: s.name, level: s.level })),
    });
    res.json(simulation);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Module 2: Roadmaps
app.post('/api/roadmaps/generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { careerGoal, timeframe, focusNote } = req.body ?? {};
    const goal = (typeof careerGoal === 'string' && careerGoal.trim()) || user.careerGoal || 'AI / Machine Learning Engineer';
    const generated = await generatePersonalizedRoadmap({
      careerGoal: goal,
      timeframe: typeof timeframe === 'string' && timeframe.trim() ? timeframe : '6 Months',
      experienceLevel: user.experienceLevel ?? 'Intermediate',
      skills: (user.skills ?? []).map((s) => ({ name: s.name, level: s.level })),
      focusNote: typeof focusNote === 'string' ? focusNote : undefined,
    });
    const saved = await createRoadmapRecord(user.id, {
      title: generated.title,
      careerGoal: goal,
      timeframe: typeof timeframe === 'string' && timeframe.trim() ? timeframe : '6 Months',
      summary: generated.summary,
      milestones: generated.milestones,
      skillGaps: generated.skillGaps,
    });
    await updateUserProfile(user.id, { careerGoal: goal });
    res.json(saved);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.patch('/api/roadmaps/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const roadmapId = Number(req.params.id);
    const { milestones } = req.body ?? {};
    if (!Number.isFinite(roadmapId) || !Array.isArray(milestones)) {
      return res.status(400).json({ error: 'Invalid roadmap update payload.' });
    }
    const updated = await updateRoadmapMilestones(user.id, roadmapId, milestones);
    if (!updated) {
      return res.status(404).json({ error: 'Roadmap not found.' });
    }
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update roadmap.' });
  }
});

// Module 3: Learn & Upskill
app.post('/api/learn/progress', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { learningItemId, status, progressPercent, quizScore } = req.body ?? {};
    if (!Number.isFinite(Number(learningItemId))) {
      return res.status(400).json({ error: 'Invalid learning resource ID.' });
    }
    const saved = await upsertLearningProgress(user.id, Number(learningItemId), {
      status: typeof status === 'string' ? status : 'in_progress',
      progressPercent: Math.max(0, Math.min(100, Number(progressPercent) || 0)),
      quizScore: typeof quizScore === 'number' ? quizScore : undefined,
    });
    res.json(saved);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save progress.' });
  }
});

app.post('/api/learn/quiz', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { topic, difficulty } = req.body ?? {};
    if (!topic || typeof topic !== 'string') {
      return res.status(400).json({ error: 'Skill or topic name is required.' });
    }
    const quiz = await generateSkillQuiz({
      topic: topic.trim(),
      difficulty: typeof difficulty === 'string' ? difficulty : 'Intermediate',
      careerGoal: user.careerGoal ?? 'Software Engineer',
    });
    res.json(quiz);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Module 4: Build & Showcase
app.post('/api/projects/ideas', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { difficulty, domain } = req.body ?? {};
    const ideas = await generateProjectIdeas({
      careerGoal: user.careerGoal ?? 'AI / Machine Learning Engineer',
      skills: (user.skills ?? []).map((s) => s.name),
      difficulty: typeof difficulty === 'string' ? difficulty : 'Intermediate',
      domain: typeof domain === 'string' ? domain : 'AI / ML',
    });
    res.json(ideas);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/projects', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { title, domain, difficulty, description, technologies, githubUrl, liveUrl, implementationSteps } =
      req.body ?? {};
    if (!title || !description) {
      return res.status(400).json({ error: 'Project title and description are required.' });
    }
    const created = await createProjectRecord(user.id, {
      title: String(title).trim(),
      domain: String(domain || 'Software Engineering').trim(),
      difficulty: String(difficulty || 'Intermediate').trim(),
      description: String(description).trim(),
      technologies: Array.isArray(technologies) ? technologies : [],
      githubUrl: typeof githubUrl === 'string' ? githubUrl.trim() : '',
      liveUrl: typeof liveUrl === 'string' ? liveUrl.trim() : '',
      implementationSteps: Array.isArray(implementationSteps) ? implementationSteps : [],
    });
    res.json(created);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save project.' });
  }
});

app.patch('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const projectId = Number(req.params.id);
    const { status, progressPercent, githubUrl, liveUrl, description } = req.body ?? {};
    const updated = await updateProjectRecord(user.id, projectId, {
      ...(typeof status === 'string' ? { status } : {}),
      ...(typeof progressPercent === 'number' ? { progressPercent: Math.max(0, Math.min(100, progressPercent)) } : {}),
      ...(typeof githubUrl === 'string' ? { githubUrl: githubUrl.trim() } : {}),
      ...(typeof liveUrl === 'string' ? { liveUrl: liveUrl.trim() } : {}),
      ...(typeof description === 'string' ? { description: description.trim() } : {}),
    });
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update project.' });
  }
});

app.post('/api/projects/:id/review', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const projectId = Number(req.params.id);
    const workspace = await getFullWorkspace(user.id);
    const project = workspace.projects.find((p) => p.id === projectId);
    if (!project) {
      return res.status(404).json({ error: 'Project not found.' });
    }
    const review = await reviewProjectQuality({
      title: project.title,
      domain: project.domain,
      description: project.description,
      technologies: project.technologies ?? [],
      githubUrl: project.githubUrl ?? '',
      liveUrl: project.liveUrl ?? '',
    });
    const formatted = `Score: ${review.score}/100 — ${review.summary} Key upgrade: ${review.improvements[0] ?? 'Add integration tests.'}`;
    const updated = await updateProjectRecord(user.id, projectId, { aiFeedback: formatted });
    res.json({ review, project: updated });
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Module 5: Opportunities
app.post('/api/opportunities/:id/action', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const oppId = Number(req.params.id);
    const { action } = req.body ?? {};
    if (
      action !== 'save' &&
      action !== 'unsave' &&
      action !== 'mark_applied' &&
      action !== 'toggle_reminder'
    ) {
      return res.status(400).json({ error: 'Invalid opportunity action.' });
    }
    const result = await toggleSavedOpportunity(user.id, oppId, action);
    res.json(result);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update opportunity.' });
  }
});

// Module 6: Professional Identity & Live GitHub Analysis
app.patch('/api/identity', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const {
      resumeHeadline,
      resumeSummary,
      resumeExperience,
      linkedinHeadline,
      linkedinAbout,
      coverLetter,
      portfolioTagline,
      portfolioTheme,
    } = req.body ?? {};
    const saved = await updateIdentityAssetsRecord(user.id, {
      ...(typeof resumeHeadline === 'string' ? { resumeHeadline } : {}),
      ...(typeof resumeSummary === 'string' ? { resumeSummary } : {}),
      ...(Array.isArray(resumeExperience) ? { resumeExperience } : {}),
      ...(typeof linkedinHeadline === 'string' ? { linkedinHeadline } : {}),
      ...(typeof linkedinAbout === 'string' ? { linkedinAbout } : {}),
      ...(typeof coverLetter === 'string' ? { coverLetter } : {}),
      ...(typeof portfolioTagline === 'string' ? { portfolioTagline } : {}),
      ...(typeof portfolioTheme === 'string' ? { portfolioTheme } : {}),
    });
    res.json(saved);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save identity assets.' });
  }
});

app.post('/api/identity/ai', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const workspace = await getFullWorkspace(user.id);
    const { mode, targetCompany, targetRole } = req.body ?? {};
    if (
      mode !== 'resume_analyze' &&
      mode !== 'linkedin_optimize' &&
      mode !== 'cover_letter' &&
      mode !== 'portfolio_bio'
    ) {
      return res.status(400).json({ error: 'Unsupported identity AI mode.' });
    }

    const identity = workspace.identity;
    const result = await optimizeIdentity({
      mode,
      studentName: user.name,
      careerGoal: user.careerGoal ?? 'Software Engineer',
      skills: (user.skills ?? []).map((s) => s.name),
      projects: workspace.projects.map((p) => ({
        title: p.title,
        description: p.description,
        technologies: p.technologies ?? [],
      })),
      resumeHeadline: identity?.resumeHeadline ?? `${user.name} — ${user.careerGoal}`,
      resumeSummary: identity?.resumeSummary ?? user.bio ?? '',
      resumeExperience: identity?.resumeExperience ?? [],
      targetCompany: typeof targetCompany === 'string' ? targetCompany : undefined,
      targetRole: typeof targetRole === 'string' ? targetRole : undefined,
    });

    if (mode === 'resume_analyze') {
      const r = result as {
        score: number;
        improvedHeadline: string;
        improvedSummary: string;
        strengths: string[];
        improvements: string[];
        missingKeywords: string[];
      };
      const updated = await updateIdentityAssetsRecord(user.id, {
        resumeScore: r.score,
        resumeHeadline: r.improvedHeadline,
        resumeSummary: r.improvedSummary,
        resumeFeedback: {
          strengths: r.strengths,
          improvements: r.improvements,
          missingKeywords: r.missingKeywords,
        },
      });
      return res.json({ result: r, identity: updated });
    }

    if (mode === 'linkedin_optimize') {
      const r = result as { linkedinHeadline: string; linkedinAbout: string; tips: string[] };
      const updated = await updateIdentityAssetsRecord(user.id, {
        linkedinHeadline: r.linkedinHeadline,
        linkedinAbout: r.linkedinAbout,
      });
      return res.json({ result: r, identity: updated });
    }

    if (mode === 'cover_letter') {
      const r = result as { coverLetter: string };
      const updated = await updateIdentityAssetsRecord(user.id, {
        coverLetter: r.coverLetter,
      });
      return res.json({ result: r, identity: updated });
    }

    const r = result as { portfolioTagline: string; bio: string };
    const updatedIdentity = await updateIdentityAssetsRecord(user.id, {
      portfolioTagline: r.portfolioTagline,
    });
    await updateUserProfile(user.id, { bio: r.bio });
    return res.json({ result: r, identity: updatedIdentity });
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.get('/api/github/analyze/:username', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const username = req.params.username.trim();
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(username)) {
      return res.status(400).json({ error: 'Invalid GitHub username format.' });
    }

    const ghHeaders = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'CareerOS-App',
    };

    const userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers: ghHeaders,
    });
    if (userRes.status === 404) {
      return res.status(404).json({ error: `GitHub user "${username}" not found.` });
    }
    if (!userRes.ok) {
      return res.status(502).json({ error: `GitHub API returned status ${userRes.status}.` });
    }
    const ghUser = (await userRes.json()) as {
      login: string;
      public_repos: number;
      followers: number;
    };

    const reposRes = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=8`,
      { headers: ghHeaders }
    );
    const repos = reposRes.ok
      ? ((await reposRes.json()) as {
          name: string;
          description: string | null;
          language: string | null;
          stargazers_count: number;
        }[])
      : [];

    const langCounts = new Map<string, number>();
    for (const r of repos) {
      if (r.language) {
        langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
      }
    }
    const topLanguages = [...langCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([lang]) => lang);

    const aiEval = await analyzeGitHubProfileAI({
      username: ghUser.login,
      careerGoal: user.careerGoal ?? 'Software Engineer',
      publicRepos: ghUser.public_repos,
      followers: ghUser.followers,
      topLanguages,
      repos,
    });

    const analysis = {
      username: ghUser.login,
      publicRepos: ghUser.public_repos,
      followers: ghUser.followers,
      topLanguages,
      score: aiEval.score,
      suggestions: aiEval.suggestions,
    };

    await updateUserProfile(user.id, { githubUsername: ghUser.login });
    const updatedIdentity = await updateIdentityAssetsRecord(user.id, {
      githubAnalysis: analysis,
    });

    res.json({ analysis, repos, identity: updatedIdentity });
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Module 7: Jobs, ATS Match, and AI Mock Interviews
app.post('/api/jobs/match', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const workspace = await getFullWorkspace(user.id);
    const { company, role, jobDescription } = req.body ?? {};
    if (!company || !role || !jobDescription) {
      return res.status(400).json({ error: 'Company, role, and job description are required.' });
    }
    const analysis = await matchJobWithATS({
      company: String(company).trim(),
      role: String(role).trim(),
      jobDescription: String(jobDescription).trim(),
      studentSkills: (user.skills ?? []).map((s) => s.name),
      resumeSummary: workspace.identity?.resumeSummary ?? user.bio ?? '',
      projects: workspace.projects.map((p) => p.title),
    });
    res.json(analysis);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/jobs', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { company, role, location, jobType, matchScore, atsScore, status, followUpDate, jobDescription, notes } =
      req.body ?? {};
    if (!company || !role) {
      return res.status(400).json({ error: 'Company and role are required.' });
    }
    const created = await createJobApplicationRecord(user.id, {
      company: String(company).trim(),
      role: String(role).trim(),
      location: String(location || 'Remote').trim(),
      jobType: String(jobType || 'Internship').trim(),
      matchScore: Number(matchScore) || 80,
      atsScore: Number(atsScore) || 78,
      status: String(status || 'Applied').trim(),
      followUpDate: typeof followUpDate === 'string' ? followUpDate : '',
      jobDescription: typeof jobDescription === 'string' ? jobDescription : '',
      notes: typeof notes === 'string' ? notes : '',
    });
    res.json(created);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create job application.' });
  }
});

app.patch('/api/jobs/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const appId = Number(req.params.id);
    const { status, notes, followUpDate } = req.body ?? {};
    const updated = await updateJobApplicationStatus(user.id, appId, {
      ...(typeof status === 'string' ? { status } : {}),
      ...(typeof notes === 'string' ? { notes } : {}),
      ...(typeof followUpDate === 'string' ? { followUpDate } : {}),
    });
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update application.' });
  }
});

app.post('/api/interviews/question', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { targetRole, interviewType, company } = req.body ?? {};
    const q = await generateMockInterviewQuestion({
      targetRole: String(targetRole || user.careerGoal || 'Software Engineer'),
      interviewType: String(interviewType || 'Technical'),
      company: String(company || 'Top Tech'),
      skills: (user.skills ?? []).map((s) => s.name),
    });
    res.json(q);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/interviews/evaluate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { targetRole, interviewType, company, question, userAnswer } = req.body ?? {};
    if (!question || !userAnswer || String(userAnswer).trim().length < 10) {
      return res.status(400).json({ error: 'Please write a complete answer before submitting for evaluation.' });
    }
    const evalResult = await evaluateMockInterview({
      targetRole: String(targetRole || user.careerGoal || 'Software Engineer'),
      interviewType: String(interviewType || 'Technical'),
      company: String(company || 'General'),
      question: String(question),
      userAnswer: String(userAnswer),
    });
    const saved = await createMockInterviewRecord(user.id, {
      targetRole: String(targetRole || user.careerGoal || 'Software Engineer'),
      interviewType: String(interviewType || 'Technical'),
      company: String(company || 'General'),
      question: String(question),
      userAnswer: String(userAnswer),
      score: evalResult.score,
      feedback: evalResult.feedback,
      strengths: evalResult.strengths,
      improvements: evalResult.improvements,
    });
    res.json(saved);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Weekly Career Planner & Notifications
app.post('/api/goals', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { title, module, dueDay } = req.body ?? {};
    if (!title) {
      return res.status(400).json({ error: 'Goal title is required.' });
    }
    const created = await addWeeklyGoal(user.id, {
      title: String(title).trim(),
      module: String(module || 'roadmap'),
      dueDay: String(dueDay || 'Fri'),
    });
    res.json(created);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create weekly goal.' });
  }
});

app.post('/api/goals/ai-plan', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const workspace = await getFullWorkspace(user.id);
    const latestRoadmap = workspace.roadmaps[0];
    const generated = await generateWeeklyCareerPlan({
      careerGoal: user.careerGoal ?? 'AI / Machine Learning Engineer',
      skills: (user.skills ?? []).map((s) => s.name),
      skillGaps: (latestRoadmap?.skillGaps ?? []).map((g) => g.skill),
      upcomingDeadlines: workspace.opportunities.slice(0, 3).map((o) => `${o.title} (${o.deadline})`),
    });
    const createdGoals = [];
    for (const item of generated) {
      createdGoals.push(await addWeeklyGoal(user.id, item));
    }
    res.json(createdGoals);
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.patch('/api/goals/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const goalId = Number(req.params.id);
    const { completed } = req.body ?? {};
    const updated = await toggleWeeklyGoal(user.id, goalId, Boolean(completed));
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update weekly goal.' });
  }
});

app.patch('/api/notifications/:id/read', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const updated = await markNotificationRead(user.id, Number(req.params.id));
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update notification.' });
  }
});

// Module 8: AI Career Agent (Connected across all 8 modules)
app.post('/api/agent/chat', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    const { message } = req.body ?? {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a message for the AI Career Agent.' });
    }

    const workspace = await getFullWorkspace(user.id);
    const latestRoadmap = workspace.roadmaps[0];
    const allTasks = latestRoadmap ? latestRoadmap.milestones.flatMap((m) => m.tasks) : [];
    const completedTasks = allTasks.filter((t) => t.completed).length;
    const roadmapProgressPercent =
      allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0;

    const savedOppIds = new Set(workspace.savedOpportunities.map((s) => s.opportunityId));
    const savedOppDetails = workspace.opportunities
      .filter((o) => savedOppIds.has(o.id))
      .map((o) => ({ title: o.title, deadline: o.deadline, category: o.category }));

    await appendAgentMessage(user.id, 'user', message.trim());

    const agentResponse = await runCareerAgentChat({
      message: message.trim(),
      history: workspace.agentMessages.map((m) => ({ role: m.role, content: m.content })),
      studentContext: {
        name: user.name,
        degree: user.degree ?? 'B.Tech CSE',
        yearOfStudy: user.yearOfStudy ?? '2nd Year',
        careerGoal: user.careerGoal ?? 'AI / Machine Learning Engineer',
        readinessScore: user.readinessScore,
        learningStreak: user.learningStreak,
        skills: (user.skills ?? []).map((s) => ({
          name: s.name,
          level: s.level,
          verified: s.verified,
        })),
        roadmapSummary: latestRoadmap?.summary,
        roadmapProgressPercent,
        skillGaps: (latestRoadmap?.skillGaps ?? []).map((g) => ({
          skill: g.skill,
          current: g.current,
          target: g.target,
        })),
        projects: workspace.projects.map((p) => ({
          title: p.title,
          status: p.status,
          progressPercent: p.progressPercent,
        })),
        savedOpportunities: savedOppDetails,
        resumeScore: workspace.identity?.resumeScore ?? 75,
        applications: workspace.jobApplications.map((a) => ({
          company: a.company,
          role: a.role,
          status: a.status,
        })),
        weeklyGoalsPending: workspace.weeklyGoals.filter((g) => !g.completed).map((g) => g.title),
      },
    });

    const savedReply = await appendAgentMessage(
      user.id,
      'assistant',
      agentResponse.reply,
      agentResponse.actionSuggestions
    );

    res.json({
      message: savedReply,
      nextBestAction: agentResponse.nextBestAction,
    });
  } catch (err: unknown) {
    const { status, message } = extractGeminiError(err);
    res.status(status).json({ error: message });
  }
});

// Mentor Routes
app.get('/api/mentor/workspace', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'mentor' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Mentor or Admin role required.' });
    }
    const data = await getMentorWorkspace();
    res.json(data);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load mentor data.' });
  }
});

app.post('/api/mentor/review-project', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'mentor' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Mentor or Admin role required.' });
    }
    const { projectId, feedback } = req.body ?? {};
    if (!Number.isFinite(Number(projectId)) || !feedback) {
      return res.status(400).json({ error: 'Project ID and feedback are required.' });
    }
    const updated = await addMentorProjectReview(Number(projectId), String(feedback).trim());
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to submit review.' });
  }
});

app.post('/api/mentor/sessions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'mentor' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Mentor or Admin role required.' });
    }
    const { studentId, topic, scheduledAt, notes } = req.body ?? {};
    if (!Number.isFinite(Number(studentId)) || !topic || !scheduledAt) {
      return res.status(400).json({ error: 'Student, topic, and schedule time are required.' });
    }
    const created = await createMentorSession({
      studentId: Number(studentId),
      mentorId: user.id,
      topic: String(topic).trim(),
      scheduledAt: String(scheduledAt).trim(),
      notes: typeof notes === 'string' ? notes.trim() : '',
    });
    res.json(created);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to schedule session.' });
  }
});

// Admin Routes
app.get('/api/admin/workspace', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator role required.' });
    }
    const data = await getAdminWorkspace();
    res.json(data);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load admin console.' });
  }
});

app.post('/api/admin/courses', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator role required.' });
    }
    const { title, provider, resourceType, domain, difficulty, duration, url, skillsTaught, description } =
      req.body ?? {};
    if (!title || !provider || !domain) {
      return res.status(400).json({ error: 'Title, provider, and domain are required.' });
    }
    const created = await adminCreateLearningItem({
      title: String(title).trim(),
      provider: String(provider).trim(),
      resourceType: String(resourceType || 'course'),
      domain: String(domain).trim(),
      difficulty: String(difficulty || 'Intermediate'),
      duration: String(duration || '6 hrs'),
      url: String(url || 'https://developer.mozilla.org/'),
      skillsTaught: Array.isArray(skillsTaught) ? skillsTaught : [],
      description: String(description || 'Curated learning resource.').trim(),
    });
    res.json(created);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to publish resource.' });
  }
});

app.post('/api/admin/opportunities', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator role required.' });
    }
    const { title, organizer, category, domain, location, eligibility, deadline, prizeOrStipend, applyUrl, description } =
      req.body ?? {};
    if (!title || !organizer || !deadline) {
      return res.status(400).json({ error: 'Title, organizer, and deadline are required.' });
    }
    const created = await adminCreateOpportunity({
      title: String(title).trim(),
      organizer: String(organizer).trim(),
      category: String(category || 'Hackathon'),
      domain: String(domain || 'AI / ML'),
      location: String(location || 'Remote'),
      eligibility: String(eligibility || 'University Students'),
      deadline: String(deadline).trim(),
      prizeOrStipend: String(prizeOrStipend || 'Certificate & Mentorship'),
      applyUrl: String(applyUrl || 'https://devpost.com/'),
      description: String(description || 'Curated opportunity listing.').trim(),
    });
    res.json(created);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to publish opportunity.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await resolveDbUser(req);
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Administrator role required.' });
    }
    const { role } = req.body ?? {};
    if (role !== 'student' && role !== 'mentor' && role !== 'admin') {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    const updated = await adminUpdateUserRole(Number(req.params.id), role);
    res.json(updated);
  } catch (err: unknown) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update user role.' });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
