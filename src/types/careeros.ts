export type ModuleKey =
  | 'dashboard'
  | 'discover'
  | 'roadmap'
  | 'learn'
  | 'build'
  | 'opportunities'
  | 'identity'
  | 'jobs'
  | 'agent'
  | 'mentor'
  | 'admin';

export type UserRole = 'student' | 'mentor' | 'admin';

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

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: UserRole;
  university: string | null;
  degree: string | null;
  yearOfStudy: string | null;
  careerGoal: string | null;
  experienceLevel: string | null;
  interests: string[] | null;
  skills: SkillEntry[] | null;
  aptitudeProfile: AptitudeProfile | null;
  learningStreak: number;
  readinessScore: number;
  profileCompletion: number;
  githubUsername: string | null;
  linkedinUrl: string | null;
  bio: string | null;
  assignedMentorId: number | null;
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

export interface RoadmapRecord {
  id: number;
  userId: number;
  title: string;
  careerGoal: string;
  timeframe: string;
  summary: string;
  milestones: RoadmapMilestone[];
  skillGaps: SkillGap[] | null;
  createdAt: string;
}

export interface LearningItem {
  id: number;
  title: string;
  provider: string;
  resourceType: string;
  domain: string;
  difficulty: string;
  duration: string;
  url: string;
  skillsTaught: string[] | null;
  description: string;
}

export interface LearningProgressRecord {
  id: number;
  userId: number;
  learningItemId: number;
  status: string;
  progressPercent: number;
  quizScore: number | null;
}

export interface ProjectRecord {
  id: number;
  userId: number;
  title: string;
  domain: string;
  difficulty: string;
  status: string;
  progressPercent: number;
  description: string;
  technologies: string[] | null;
  githubUrl: string | null;
  liveUrl: string | null;
  imageUrl: string | null;
  implementationSteps: string[] | null;
  aiFeedback: string | null;
  mentorFeedback: string | null;
  isFeatured: boolean;
}

export interface OpportunityRecord {
  id: number;
  title: string;
  organizer: string;
  category: string;
  domain: string;
  location: string;
  eligibility: string;
  deadline: string;
  prizeOrStipend: string;
  applyUrl: string;
  description: string;
}

export interface SavedOpportunityRecord {
  id: number;
  userId: number;
  opportunityId: number;
  reminderEnabled: boolean;
  status: string;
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

export interface IdentityAssetsRecord {
  id: number;
  userId: number;
  resumeHeadline: string | null;
  resumeSummary: string | null;
  resumeExperience: ResumeExperienceItem[] | null;
  resumeScore: number | null;
  resumeFeedback: ResumeFeedback | null;
  linkedinHeadline: string | null;
  linkedinAbout: string | null;
  coverLetter: string | null;
  portfolioTagline: string | null;
  portfolioTheme: string | null;
  githubAnalysis: GitHubAnalysis | null;
}

export interface JobApplicationRecord {
  id: number;
  userId: number;
  company: string;
  role: string;
  location: string;
  jobType: string;
  matchScore: number;
  atsScore: number;
  status: string;
  followUpDate: string | null;
  jobDescription: string | null;
  notes: string | null;
}

export interface MockInterviewRecord {
  id: number;
  userId: number;
  targetRole: string;
  interviewType: string;
  company: string | null;
  question: string;
  userAnswer: string;
  score: number;
  feedback: string;
  strengths: string[] | null;
  improvements: string[] | null;
  createdAt: string;
}

export interface WeeklyGoalRecord {
  id: number;
  userId: number;
  title: string;
  module: string;
  dueDay: string;
  completed: boolean;
}

export interface AgentMessageRecord {
  id: number;
  userId: number;
  role: 'user' | 'assistant';
  content: string;
  actionSuggestions: { label: string; module: string }[] | null;
  createdAt: string;
}

export interface NotificationRecord {
  id: number;
  userId: number;
  title: string;
  message: string;
  module: string;
  isRead: boolean;
}

export interface MentorSessionRecord {
  id: number;
  studentId: number;
  mentorId: number;
  topic: string;
  scheduledAt: string;
  status: string;
  notes: string | null;
}

export interface WorkspacePayload {
  user: UserProfile;
  roadmaps: RoadmapRecord[];
  learningItems: LearningItem[];
  learningProgress: LearningProgressRecord[];
  projects: ProjectRecord[];
  opportunities: OpportunityRecord[];
  savedOpportunities: SavedOpportunityRecord[];
  identity: IdentityAssetsRecord | null;
  jobApplications: JobApplicationRecord[];
  mockInterviews: MockInterviewRecord[];
  weeklyGoals: WeeklyGoalRecord[];
  agentMessages: AgentMessageRecord[];
  notifications: NotificationRecord[];
  mentorSessions: MentorSessionRecord[];
  canSwitchRoles: boolean;
}
