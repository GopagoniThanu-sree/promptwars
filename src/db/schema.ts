import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface SkillEntry {
  name: string;
  level: number;
  category: string;
  verified: boolean;
}

export interface AptitudeProfile {
  analytical: number;
  creative: number;
  systems: number;
  leadership: number;
  communication: number;
  summary?: string;
  recommendedPaths?: string[];
}

export interface RoadmapTask {
  id: string;
  label: string;
  completed: boolean;
}

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  timeframe: string;
  skills: string[];
  tasks: RoadmapTask[];
  completed: boolean;
}

export interface SkillGap {
  skill: string;
  current: number;
  target: number;
  priority: string;
}

export interface ResumeExperienceItem {
  role: string;
  org: string;
  period: string;
  bullets: string[];
}

export interface ResumeFeedback {
  strengths: string[];
  improvements: string[];
  missingKeywords: string[];
}

export interface GitHubAnalysis {
  username: string;
  publicRepos: number;
  followers: number;
  topLanguages: string[];
  score: number;
  suggestions: string[];
}

export interface AgentActionSuggestion {
  label: string;
  module: string;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  avatarUrl: text('avatar_url').default(''),
  role: text('role').notNull().default('student'),
  university: text('university').default('National Institute of Technology'),
  degree: text('degree').default('B.Tech Computer Science & Engineering'),
  yearOfStudy: text('year_of_study').default('2nd Year'),
  careerGoal: text('career_goal').default('AI / Machine Learning Engineer'),
  experienceLevel: text('experience_level').default('Intermediate'),
  interests: jsonb('interests').$type<string[]>().default([]),
  skills: jsonb('skills').$type<SkillEntry[]>().default([]),
  aptitudeProfile: jsonb('aptitude_profile').$type<AptitudeProfile | null>(),
  learningStreak: integer('learning_streak').notNull().default(12),
  readinessScore: integer('readiness_score').notNull().default(68),
  profileCompletion: integer('profile_completion').notNull().default(75),
  githubUsername: text('github_username').default(''),
  linkedinUrl: text('linkedin_url').default(''),
  bio: text('bio').default(''),
  assignedMentorId: integer('assigned_mentor_id'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const roadmaps = pgTable('roadmaps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  careerGoal: text('career_goal').notNull(),
  timeframe: text('timeframe').notNull().default('6 Months'),
  summary: text('summary').notNull(),
  milestones: jsonb('milestones').$type<RoadmapMilestone[]>().notNull(),
  skillGaps: jsonb('skill_gaps').$type<SkillGap[]>().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

export const learningItems = pgTable('learning_items', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  provider: text('provider').notNull(),
  resourceType: text('resource_type').notNull(),
  domain: text('domain').notNull(),
  difficulty: text('difficulty').notNull(),
  duration: text('duration').notNull(),
  url: text('url').notNull(),
  skillsTaught: jsonb('skills_taught').$type<string[]>().default([]),
  description: text('description').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const learningProgress = pgTable('learning_progress', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  learningItemId: integer('learning_item_id')
    .references(() => learningItems.id, { onDelete: 'cascade' })
    .notNull(),
  status: text('status').notNull().default('in_progress'),
  progressPercent: integer('progress_percent').notNull().default(0),
  quizScore: integer('quiz_score'),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  domain: text('domain').notNull(),
  difficulty: text('difficulty').notNull(),
  status: text('status').notNull().default('In Progress'),
  progressPercent: integer('progress_percent').notNull().default(25),
  description: text('description').notNull(),
  technologies: jsonb('technologies').$type<string[]>().default([]),
  githubUrl: text('github_url').default(''),
  liveUrl: text('live_url').default(''),
  imageUrl: text('image_url').default(''),
  implementationSteps: jsonb('implementation_steps').$type<string[]>().default([]),
  aiFeedback: text('ai_feedback').default(''),
  mentorFeedback: text('mentor_feedback').default(''),
  isFeatured: boolean('is_featured').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const opportunities = pgTable('opportunities', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  organizer: text('organizer').notNull(),
  category: text('category').notNull(),
  domain: text('domain').notNull(),
  location: text('location').notNull(),
  eligibility: text('eligibility').notNull(),
  deadline: text('deadline').notNull(),
  prizeOrStipend: text('prize_or_stipend').notNull(),
  applyUrl: text('apply_url').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const savedOpportunities = pgTable('saved_opportunities', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  opportunityId: integer('opportunity_id')
    .references(() => opportunities.id, { onDelete: 'cascade' })
    .notNull(),
  reminderEnabled: boolean('reminder_enabled').notNull().default(true),
  status: text('status').notNull().default('Saved'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const identityAssets = pgTable('identity_assets', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  resumeHeadline: text('resume_headline').default(''),
  resumeSummary: text('resume_summary').default(''),
  resumeExperience: jsonb('resume_experience').$type<ResumeExperienceItem[]>().default([]),
  resumeScore: integer('resume_score').default(78),
  resumeFeedback: jsonb('resume_feedback').$type<ResumeFeedback | null>(),
  linkedinHeadline: text('linkedin_headline').default(''),
  linkedinAbout: text('linkedin_about').default(''),
  coverLetter: text('cover_letter').default(''),
  portfolioTagline: text('portfolio_tagline').default(''),
  portfolioTheme: text('portfolio_theme').default('editorial'),
  githubAnalysis: jsonb('github_analysis').$type<GitHubAnalysis | null>(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const jobApplications = pgTable('job_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  company: text('company').notNull(),
  role: text('role').notNull(),
  location: text('location').notNull(),
  jobType: text('job_type').notNull().default('Internship'),
  matchScore: integer('match_score').notNull().default(82),
  atsScore: integer('ats_score').notNull().default(79),
  status: text('status').notNull().default('Applied'),
  followUpDate: text('follow_up_date').default(''),
  jobDescription: text('job_description').default(''),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const mockInterviews = pgTable('mock_interviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  targetRole: text('target_role').notNull(),
  interviewType: text('interview_type').notNull(),
  company: text('company').default('General'),
  question: text('question').notNull(),
  userAnswer: text('user_answer').notNull(),
  score: integer('score').notNull(),
  feedback: text('feedback').notNull(),
  strengths: jsonb('strengths').$type<string[]>().default([]),
  improvements: jsonb('improvements').$type<string[]>().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

export const weeklyGoals = pgTable('weekly_goals', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  module: text('module').notNull(),
  dueDay: text('due_day').notNull(),
  completed: boolean('completed').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const mentorSessions = pgTable('mentor_sessions', {
  id: serial('id').primaryKey(),
  studentId: integer('student_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mentorId: integer('mentor_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  topic: text('topic').notNull(),
  scheduledAt: text('scheduled_at').notNull(),
  status: text('status').notNull().default('Scheduled'),
  notes: text('notes').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

export const agentMessages = pgTable('agent_messages', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  role: text('role').notNull(),
  content: text('content').notNull(),
  actionSuggestions: jsonb('action_suggestions').$type<AgentActionSuggestion[]>().default([]),
  createdAt: timestamp('created_at').defaultNow(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  module: text('module').notNull(),
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});
