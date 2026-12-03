import { and, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  agentMessages,
  identityAssets,
  jobApplications,
  learningItems,
  learningProgress,
  mentorSessions,
  mockInterviews,
  notifications,
  opportunities,
  projects,
  roadmaps,
  savedOpportunities,
  users,
  weeklyGoals,
  type AptitudeProfile,
  type GitHubAnalysis,
  type ResumeExperienceItem,
  type ResumeFeedback,
  type RoadmapMilestone,
  type SkillEntry,
  type SkillGap,
} from './schema.ts';

export const OWNER_EMAIL = 'gopagonithanusree@gmail.com';

const DEFAULT_AVATAR = '/src/assets/images/avatar_student_default_1796279379234.jpg';
const MENTOR_AVATAR = '/src/assets/images/avatar_mentor_priya_1796279380946.jpg';
const PROJECT_IMG_VISION = '/src/assets/images/project_neural_vision_1796279380187.jpg';
const PROJECT_IMG_CLOUD = '/src/assets/images/project_cloud_mesh_1796279381327.jpg';

const SAMPLE_LEARNING_ITEMS = [
  {
    title: 'Deep Learning Specialization & PyTorch Foundations',
    provider: 'DeepLearning.AI',
    resourceType: 'course',
    domain: 'AI / ML',
    difficulty: 'Intermediate',
    duration: '18 hrs',
    url: 'https://www.coursera.org/specializations/deep-learning',
    skillsTaught: ['PyTorch', 'Neural Networks', 'Backpropagation', 'Python'],
    description: 'Master neural network architectures, optimization techniques, and tensor workflows with PyTorch.',
  },
  {
    title: 'Full-Stack TypeScript & Distributed APIs',
    provider: 'MIT Missing Semester & Docs',
    resourceType: 'documentation',
    domain: 'Web Development',
    difficulty: 'Intermediate',
    duration: '12 hrs',
    url: 'https://www.typescriptlang.org/docs/',
    skillsTaught: ['TypeScript', 'PostgreSQL', 'REST APIs', 'React'],
    description: 'Build production-grade full-stack applications with strict type safety and relational modeling.',
  },
  {
    title: 'MLOps & LLM Evaluation in Production',
    provider: 'Stanford CS329S',
    resourceType: 'youtube',
    domain: 'AI / ML',
    difficulty: 'Advanced',
    duration: '9 hrs',
    url: 'https://stanford-cs329s.github.io/',
    skillsTaught: ['MLOps', 'LLM Evaluation', 'Docker', 'FastAPI'],
    description: 'Learn monitoring, drift detection, latency budgets, and automated evaluation pipelines for AI systems.',
  },
  {
    title: 'Cloud Architecture & Kubernetes Core',
    provider: 'Google Cloud Skills Boost',
    resourceType: 'course',
    domain: 'Cloud Computing',
    difficulty: 'Intermediate',
    duration: '14 hrs',
    url: 'https://www.cloudskillsboost.google/',
    skillsTaught: ['Kubernetes', 'Docker', 'Cloud SQL', 'Terraform'],
    description: 'Design resilient multi-region services using containers, managed databases, and IaC.',
  },
  {
    title: 'Applied Data Structures & Graph Algorithms',
    provider: 'NeetCode & CP Handbook',
    resourceType: 'challenge',
    domain: 'Data Science',
    difficulty: 'Intermediate',
    duration: '20 hrs',
    url: 'https://neetcode.io/',
    skillsTaught: ['Algorithms', 'Dynamic Programming', 'Graphs', 'Python'],
    description: 'Targeted coding drills for technical interviews covering trees, graphs, sliding windows, and DP.',
  },
  {
    title: 'Threat Modeling & Application Security Essentials',
    provider: 'OWASP Foundation',
    resourceType: 'documentation',
    domain: 'Cybersecurity',
    difficulty: 'Beginner',
    duration: '8 hrs',
    url: 'https://owasp.org/www-project-top-ten/',
    skillsTaught: ['AppSec', 'OAuth 2.0', 'SQLi Defense', 'Zero Trust'],
    description: 'Hands-on defense against OWASP Top 10 vulnerabilities, authentication flaws, and API security risks.',
  },
  {
    title: 'Design Systems & Interaction Precision',
    provider: 'Refactoring UI & Radix Docs',
    resourceType: 'course',
    domain: 'UI/UX',
    difficulty: 'Beginner',
    duration: '10 hrs',
    url: 'https://www.radix-ui.com/',
    skillsTaught: ['Figma', 'Design Systems', 'Accessibility', 'Tailwind CSS'],
    description: 'Craft accessible component systems, typographic scales, and crisp SaaS product layouts.',
  },
  {
    title: 'Product Analytics & Technical Strategy',
    provider: 'Reforge Foundations',
    resourceType: 'youtube',
    domain: 'Business',
    difficulty: 'Intermediate',
    duration: '7 hrs',
    url: 'https://www.reforge.com/',
    skillsTaught: ['SQL Analytics', 'Retention Modeling', 'Product Strategy'],
    description: 'Connect engineering execution to funnel metrics, cohort retention, and B2B SaaS growth.',
  },
];

const SAMPLE_OPPORTUNITIES = [
  {
    title: 'Google Solution Challenge 2027',
    organizer: 'Google Developer Groups',
    category: 'Hackathon',
    domain: 'AI / ML',
    location: 'Global · Virtual & Regional Finals',
    eligibility: 'University Students (UG/PG)',
    deadline: '2027-02-15',
    prizeOrStipend: '$12,000 + Mentorship',
    applyUrl: 'https://developers.google.com/community/gdsc-solution-challenge',
    description: 'Build an impactful solution aligned with UN Sustainable Development Goals using Gemini & Cloud.',
  },
  {
    title: 'Summer Software & AI Engineering Internship',
    organizer: 'Stripe & Partner Labs (Sample Listing)',
    category: 'Internship',
    domain: 'Web Development',
    location: 'Bengaluru / Hybrid',
    eligibility: '2nd & 3rd Year CS/IT Students',
    deadline: '2027-01-20',
    prizeOrStipend: '₹1,10,000 / month',
    applyUrl: 'https://stripe.com/jobs/university',
    description: 'Work on distributed payment APIs, real-time fraud scoring pipelines, and TypeScript developer tools.',
  },
  {
    title: 'Google Summer of Code (GSoC)',
    organizer: 'Google Open Source',
    category: 'Open Source',
    domain: 'Cloud Computing',
    location: 'Remote',
    eligibility: 'Open Source Contributors 18+',
    deadline: '2027-03-28',
    prizeOrStipend: '$3,000 - $6,000 Stipend',
    applyUrl: 'https://summerofcode.withgoogle.com/',
    description: 'Contribute production pull requests to leading open-source AI, cloud, and systems organizations.',
  },
  {
    title: 'ACM ICPC Regional & Algorithmic Cup',
    organizer: 'ACM / Codeforces',
    category: 'Competition',
    domain: 'Data Science',
    location: 'Amritapuri / Online Qualifiers',
    eligibility: 'Teams of 3 University Students',
    deadline: '2027-01-10',
    prizeOrStipend: 'World Finals Qualification',
    applyUrl: 'https://icpc.global/',
    description: 'Premier collegiate algorithmic programming contest testing graphs, combinatorics, and optimization.',
  },
  {
    title: 'AI Safety & Applied Research Fellowship',
    organizer: 'Center for Applied AI Research',
    category: 'Scholarship',
    domain: 'AI / ML',
    location: 'Remote + Summit',
    eligibility: 'Undergraduates & Masters Researchers',
    deadline: '2027-02-05',
    prizeOrStipend: '$4,500 Research Grant',
    applyUrl: 'https://arxiv.org/',
    description: '12-week mentored research sprint on LLM interpretability, evals, and multimodal robustness.',
  },
  {
    title: 'Cloud-Native Systems & Kubernetes Workshop',
    organizer: 'CNCF Campus Chapter',
    category: 'Workshop',
    domain: 'Cloud Computing',
    location: 'Hybrid · Campus Auditorium',
    eligibility: 'All Engineering Students',
    deadline: '2026-12-22',
    prizeOrStipend: 'Verified Completion Badge',
    applyUrl: 'https://www.cncf.io/',
    description: 'Live lab deploying containerized microservices, Prometheus telemetry, and PostgreSQL failover.',
  },
];

let catalogSeedPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded() {
  if (!catalogSeedPromise) {
    catalogSeedPromise = (async () => {
      try {
        const existingCourses = await db.select().from(learningItems);
        if (existingCourses.length === 0) {
          await db.insert(learningItems).values(SAMPLE_LEARNING_ITEMS);
        }

        const existingOpps = await db.select().from(opportunities);
        if (existingOpps.length === 0) {
          await db.insert(opportunities).values(SAMPLE_OPPORTUNITIES);
        }

        const mentorRows = await db
          .select()
          .from(users)
          .where(eq(users.uid, 'mentor-priya-nair'));
        if (mentorRows.length === 0) {
          await db
            .insert(users)
            .values({
              uid: 'mentor-priya-nair',
              email: 'priya.nair@careeros.mentor',
              name: 'Dr. Priya Nair',
              avatarUrl: MENTOR_AVATAR,
              role: 'mentor',
              university: 'Staff AI Architect · Industry Mentor',
              degree: 'Ph.D. Machine Learning',
              yearOfStudy: 'Mentor',
              careerGoal: 'AI Systems & Engineering Leadership',
              experienceLevel: 'Staff',
              interests: ['AI / ML', 'Distributed Systems', 'Engineering Hiring'],
              skills: [
                { name: 'PyTorch', level: 96, category: 'AI / ML', verified: true },
                { name: 'System Design', level: 95, category: 'Architecture', verified: true },
              ],
              bio: 'Staff ML Architect mentoring undergraduate engineers on production AI systems and internships.',
            })
            .onConflictDoNothing();
        }
      } catch (error) {
        catalogSeedPromise = null;
        console.error('Catalog seed failed:', error);
        throw new Error('Failed to initialize catalog data.', { cause: error });
      }
    })();
  }
  return catalogSeedPromise;
}

export async function getPublicCatalog() {
  try {
    await ensureCatalogSeeded();
    const [courses, opps] = await Promise.all([
      db.select().from(learningItems).where(eq(learningItems.isPublished, true)),
      db.select().from(opportunities),
    ]);
    return { learningItems: courses, opportunities: opps };
  } catch (error) {
    console.error('getPublicCatalog failed:', error);
    throw new Error('Failed to load catalog.', { cause: error });
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  name?: string,
  avatarUrl?: string
) {
  try {
    await ensureCatalogSeeded();

    const existing = await db.select().from(users).where(eq(users.uid, uid));
    const displayName = name?.trim() || email.split('@')[0] || 'Student';
    const isOwner = email.toLowerCase() === OWNER_EMAIL.toLowerCase();

    let userRecord;
    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      userRecord = updated[0];
    } else {
      const mentor = await db
        .select()
        .from(users)
        .where(eq(users.uid, 'mentor-priya-nair'));

      const defaultSkills: SkillEntry[] = [
        { name: 'Python', level: 78, category: 'Programming', verified: true },
        { name: 'TypeScript', level: 72, category: 'Web Development', verified: true },
        { name: 'SQL & PostgreSQL', level: 65, category: 'Databases', verified: false },
        { name: 'PyTorch', level: 54, category: 'AI / ML', verified: false },
        { name: 'React', level: 74, category: 'Frontend', verified: true },
        { name: 'Docker', level: 42, category: 'Cloud Computing', verified: false },
      ];

      const defaultAptitude: AptitudeProfile = {
        analytical: 86,
        creative: 74,
        systems: 82,
        leadership: 70,
        communication: 76,
        summary: 'Strong quantitative and systems intuition well-suited for AI Engineering and Full-Stack product roles.',
        recommendedPaths: ['AI / Machine Learning Engineer', 'Full-Stack Software Engineer', 'MLOps & Data Systems Engineer'],
      };

      const inserted = await db
        .insert(users)
        .values({
          uid,
          email,
          name: displayName,
          avatarUrl: avatarUrl || DEFAULT_AVATAR,
          role: 'student',
          university: 'National Institute of Technology',
          degree: 'B.Tech Computer Science & Engineering',
          yearOfStudy: '2nd Year',
          careerGoal: 'AI / Machine Learning Engineer',
          experienceLevel: 'Intermediate',
          interests: ['AI / ML', 'Web Development', 'Cloud Computing'],
          skills: defaultSkills,
          aptitudeProfile: defaultAptitude,
          learningStreak: 12,
          readinessScore: 71,
          profileCompletion: 82,
          bio: `${displayName} is building end-to-end AI and full-stack software products with a focus on production reliability.`,
          assignedMentorId: mentor[0]?.id ?? null,
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email, updatedAt: new Date() },
        })
        .returning();
      userRecord = inserted[0];

      await seedStarterWorkspaceForUser(userRecord.id, displayName, isOwner);
    }

    return userRecord;
  } catch (error) {
    console.error('getOrCreateUser failed:', error);
    throw new Error('Failed to load or initialize user account.', { cause: error });
  }
}

async function seedStarterWorkspaceForUser(userId: number, displayName: string, isOwner: boolean) {
  const starterMilestones: RoadmapMilestone[] = [
    {
      id: 'm1',
      phase: 'Phase 1 · Months 1–2',
      title: 'Mathematical & Algorithmic Core',
      timeframe: 'Weeks 1–8',
      skills: ['Python', 'Linear Algebra', 'Probability', 'SQL'],
      completed: true,
      tasks: [
        { id: 't1', label: 'Complete vectorized NumPy & linear algebra labs', completed: true },
        { id: 't2', label: 'Solve 40 medium graph & dynamic programming problems', completed: true },
        { id: 't3', label: 'Verify Python skill via CareerOS assessment', completed: true },
      ],
    },
    {
      id: 'm2',
      phase: 'Phase 2 · Months 3–4',
      title: 'Deep Learning & Applied LLM Systems',
      timeframe: 'Weeks 9–16',
      skills: ['PyTorch', 'Transformers', 'RAG', 'Evaluation'],
      completed: false,
      tasks: [
        { id: 't4', label: 'Train and benchmark a Vision/NLP model in PyTorch', completed: true },
        { id: 't5', label: 'Build an evaluation harness with precision/recall metrics', completed: false },
        { id: 't6', label: 'Ship a full-stack AI inference API with streaming responses', completed: false },
      ],
    },
    {
      id: 'm3',
      phase: 'Phase 3 · Month 5',
      title: 'Production Cloud & Portfolio Polish',
      timeframe: 'Weeks 17–20',
      skills: ['Docker', 'PostgreSQL', 'CI/CD', 'System Design'],
      completed: false,
      tasks: [
        { id: 't7', label: 'Containerize capstone project and deploy with health telemetry', completed: false },
        { id: 't8', label: 'Reach 85+ ATS resume compatibility score', completed: false },
        { id: 't9', label: 'Request mentor architecture review on GitHub showcase', completed: false },
      ],
    },
    {
      id: 'm4',
      phase: 'Phase 4 · Month 6',
      title: 'Internship Selection & Mock Loops',
      timeframe: 'Weeks 21–24',
      skills: ['Technical Interviews', 'Behavioral Storytelling', 'ATS Tailoring'],
      completed: false,
      tasks: [
        { id: 't10', label: 'Complete 4 AI mock interviews with 80+ score', completed: false },
        { id: 't11', label: 'Submit tailored applications to 10 target internships', completed: false },
      ],
    },
  ];

  const starterGaps: SkillGap[] = [
    { skill: 'PyTorch & Model Eval', current: 54, target: 85, priority: 'High' },
    { skill: 'Docker & Cloud Deployment', current: 42, target: 75, priority: 'High' },
    { skill: 'PostgreSQL Query Tuning', current: 65, target: 82, priority: 'Medium' },
    { skill: 'System Design Interviews', current: 48, target: 80, priority: 'Medium' },
  ];

  await db.insert(roadmaps).values({
    userId,
    title: '6-Month AI / ML Engineering Path',
    careerGoal: 'AI / Machine Learning Engineer',
    timeframe: '6 Months',
    summary: 'Structured progression from core Python & math through PyTorch systems, cloud deployment, and internship readiness.',
    milestones: starterMilestones,
    skillGaps: starterGaps,
  });

  await db.insert(projects).values([
    {
      userId,
      title: 'NeuralVision Defect Inspector',
      domain: 'AI / ML',
      difficulty: 'Advanced',
      status: 'In Progress',
      progressPercent: 72,
      description: 'Real-time computer vision pipeline detecting PCB assembly anomalies with 97.4% precision and live latency charts.',
      technologies: ['Python', 'PyTorch', 'FastAPI', 'React', 'PostgreSQL'],
      githubUrl: 'https://github.com/example/neural-vision-inspector',
      liveUrl: 'https://neural-vision-demo.example.com',
      imageUrl: PROJECT_IMG_VISION,
      implementationSteps: [
        'Curate labeled PCB benchmark dataset with augmentations',
        'Train quantized inference backbone achieving <18ms latency',
        'Build React diagnostic dashboard with precision/recall tracking',
        'Containerize and add automated regression evals',
      ],
      aiFeedback: 'Strong quantitative metrics (97.4% precision). Next upgrade: add ONNX runtime quantization benchmarks to README.',
      isFeatured: true,
    },
    {
      userId,
      title: 'CloudMesh Telemetry Control Plane',
      domain: 'Cloud Computing',
      difficulty: 'Intermediate',
      status: 'Completed',
      progressPercent: 100,
      description: 'Distributed microservice health registry tracking regional latency, PostgreSQL pool utilization, and automated failover.',
      technologies: ['TypeScript', 'Node.js', 'Docker', 'PostgreSQL', 'Tailwind CSS'],
      githubUrl: 'https://github.com/example/cloudmesh-control-plane',
      liveUrl: 'https://cloudmesh-demo.example.com',
      imageUrl: PROJECT_IMG_CLOUD,
      implementationSteps: [
        'Model service nodes and heartbeat events in PostgreSQL',
        'Implement connection pooling and failover state machine',
        'Create real-time topology console',
      ],
      aiFeedback: 'Clean architecture and production-minded error isolation. Add load test results for 1,000 req/s.',
      isFeatured: true,
    },
  ]);

  const starterExperience: ResumeExperienceItem[] = [
    {
      role: 'Undergraduate AI Research Assistant',
      org: 'Department of Computer Science Lab',
      period: 'May 2026 – Present',
      bullets: [
        'Built PyTorch evaluation pipeline reducing model inference latency by 31% across 12,000 test samples.',
        'Engineered TypeScript & PostgreSQL experiment tracker used by 14 lab researchers.',
      ],
    },
    {
      role: 'Full-Stack Engineering Fellow',
      org: 'Campus Open Source Guild',
      period: 'Jan 2026 – Apr 2026',
      bullets: [
        'Shipped responsive academic scheduler serving 1,800+ students with 99.9% uptime.',
      ],
    },
  ];

  const starterFeedback: ResumeFeedback = {
    strengths: [
      'Quantified latency and user impact metrics in research experience',
      'Strong alignment between Python/PyTorch projects and AI engineering roles',
    ],
    improvements: [
      'Add Docker/Kubernetes deployment metrics to bridge cloud infrastructure gap',
      'Include direct links to benchmark evaluations in project bullets',
    ],
    missingKeywords: ['CI/CD', 'ONNX', 'Kubernetes', 'A/B Testing', 'Model Monitoring'],
  };

  await db
    .insert(identityAssets)
    .values({
      userId,
      resumeHeadline: `${displayName} — Aspiring AI / ML & Full-Stack Software Engineer`,
      resumeSummary: '2nd-year Computer Science student specializing in applied PyTorch systems, TypeScript full-stack APIs, and PostgreSQL data architecture.',
      resumeExperience: starterExperience,
      resumeScore: 81,
      resumeFeedback: starterFeedback,
      linkedinHeadline: 'CS Undergraduate | Building Applied AI Systems & Full-Stack TypeScript Apps | PyTorch · React · PostgreSQL',
      linkedinAbout: 'Passionate about turning machine learning research into reliable, measurable software products.',
      coverLetter: '',
      portfolioTagline: 'Engineering intelligent systems from prototype to production.',
      portfolioTheme: 'editorial',
    })
    .onConflictDoNothing();

  await db.insert(jobApplications).values([
    {
      userId,
      company: 'Stripe (Sample)',
      role: 'Software Engineering Intern',
      location: 'Bengaluru / Hybrid',
      jobType: 'Internship',
      matchScore: 86,
      atsScore: 81,
      status: 'OA / Screening',
      followUpDate: '2026-12-10',
      jobDescription: 'Seeking CS students experienced in TypeScript, distributed APIs, SQL databases, and automated testing.',
      notes: 'Completed HackerRank screening; prepare system design basics.',
    },
    {
      userId,
      company: 'Perplexity Labs (Sample)',
      role: 'Applied AI Engineering Intern',
      location: 'Remote',
      jobType: 'Internship',
      matchScore: 84,
      atsScore: 79,
      status: 'Applied',
      followUpDate: '2026-12-14',
      jobDescription: 'Build retrieval pipelines, LLM evaluation suites, and low-latency inference services in Python.',
      notes: 'Tailored resume with NeuralVision metrics.',
    },
  ]);

  await db.insert(weeklyGoals).values([
    {
      userId,
      title: 'Finish PyTorch evaluation harness for NeuralVision',
      module: 'build',
      dueDay: 'Wed',
      completed: false,
    },
    {
      userId,
      title: 'Complete Docker & Cloud SQL skill verification quiz',
      module: 'learn',
      dueDay: 'Thu',
      completed: false,
    },
    {
      userId,
      title: 'Run 1 Technical AI Mock Interview session',
      module: 'jobs',
      dueDay: 'Fri',
      completed: false,
    },
    {
      userId,
      title: 'Submit Google Solution Challenge team outline',
      module: 'opportunities',
      dueDay: 'Sun',
      completed: true,
    },
  ]);

  const allOpps = await db.select().from(opportunities);
  if (allOpps.length > 0) {
    await db.insert(savedOpportunities).values({
      userId,
      opportunityId: allOpps[0].id,
      reminderEnabled: true,
      status: 'Saved',
    });
  }

  const allCourses = await db.select().from(learningItems);
  if (allCourses.length >= 2) {
    await db.insert(learningProgress).values([
      {
        userId,
        learningItemId: allCourses[0].id,
        status: 'in_progress',
        progressPercent: 65,
      },
      {
        userId,
        learningItemId: allCourses[1].id,
        status: 'verified',
        progressPercent: 100,
        quizScore: 92,
      },
    ]);
  }

  const mentor = await db.select().from(users).where(eq(users.uid, 'mentor-priya-nair'));
  if (mentor[0]) {
    await db.insert(mentorSessions).values({
      studentId: userId,
      mentorId: mentor[0].id,
      topic: 'AI Internship Portfolio & System Design Review',
      scheduledAt: '2026-12-08 17:00',
      status: 'Scheduled',
      notes: 'Bring NeuralVision latency benchmarks and updated resume.',
    });
  }

  await db.insert(notifications).values([
    {
      userId,
      title: 'Upcoming Opportunity Deadline',
      message: 'Google Solution Challenge 2027 outline due soon. Review your team pitch.',
      module: 'opportunities',
      isRead: false,
    },
    {
      userId,
      title: 'Skill Gap Priority',
      message: 'Docker & Cloud Deployment is currently at 42% vs 75% target for AI/ML internships.',
      module: 'roadmap',
      isRead: false,
    },
  ]);

  await db.insert(agentMessages).values({
    userId,
    role: 'assistant',
    content: `Welcome to CareerOS, ${displayName}${isOwner ? ' (Admin & Student Workspace Enabled)' : ''}. Your unified profile currently shows a 71/100 Career Readiness Score targeting AI / Machine Learning Engineering. Your strongest leverage this week is finishing the evaluation harness on NeuralVision and closing your Docker skill gap before your upcoming screening.`,
    actionSuggestions: [
      { label: 'Review Skill Gaps in Roadmap', module: 'roadmap' },
      { label: 'Take Docker Verification Quiz', module: 'learn' },
      { label: 'Practice Technical Mock Interview', module: 'jobs' },
    ],
  });
}

export async function getFullWorkspace(userId: number) {
  try {
    await ensureCatalogSeeded();
    const [
      userRows,
      userRoadmaps,
      allCourses,
      userLearningProgress,
      userProjects,
      allOpps,
      userSavedOpps,
      userIdentity,
      userJobs,
      userInterviews,
      userGoals,
      userAgentMsgs,
      userNotifications,
      userSessions,
    ] = await Promise.all([
      db.select().from(users).where(eq(users.id, userId)),
      db.select().from(roadmaps).where(eq(roadmaps.userId, userId)).orderBy(desc(roadmaps.createdAt)),
      db.select().from(learningItems).orderBy(learningItems.id),
      db.select().from(learningProgress).where(eq(learningProgress.userId, userId)),
      db.select().from(projects).where(eq(projects.userId, userId)).orderBy(desc(projects.createdAt)),
      db.select().from(opportunities).orderBy(opportunities.deadline),
      db.select().from(savedOpportunities).where(eq(savedOpportunities.userId, userId)),
      db.select().from(identityAssets).where(eq(identityAssets.userId, userId)),
      db.select().from(jobApplications).where(eq(jobApplications.userId, userId)).orderBy(desc(jobApplications.createdAt)),
      db.select().from(mockInterviews).where(eq(mockInterviews.userId, userId)).orderBy(desc(mockInterviews.createdAt)),
      db.select().from(weeklyGoals).where(eq(weeklyGoals.userId, userId)).orderBy(weeklyGoals.id),
      db.select().from(agentMessages).where(eq(agentMessages.userId, userId)).orderBy(agentMessages.id),
      db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt)),
      db.select().from(mentorSessions).where(eq(mentorSessions.studentId, userId)).orderBy(desc(mentorSessions.createdAt)),
    ]);

    return {
      user: userRows[0],
      roadmaps: userRoadmaps,
      learningItems: allCourses,
      learningProgress: userLearningProgress,
      projects: userProjects,
      opportunities: allOpps,
      savedOpportunities: userSavedOpps,
      identity: userIdentity[0] ?? null,
      jobApplications: userJobs,
      mockInterviews: userInterviews,
      weeklyGoals: userGoals,
      agentMessages: userAgentMsgs,
      notifications: userNotifications,
      mentorSessions: userSessions,
    };
  } catch (error) {
    console.error('getFullWorkspace failed:', error);
    throw new Error('Failed to load CareerOS workspace.', { cause: error });
  }
}

export async function recalculateReadinessScore(userId: number) {
  try {
    const [userRows, userProjects, userIdentity, userProgress, userInterviews] = await Promise.all([
      db.select().from(users).where(eq(users.id, userId)),
      db.select().from(projects).where(eq(projects.userId, userId)),
      db.select().from(identityAssets).where(eq(identityAssets.userId, userId)),
      db.select().from(learningProgress).where(eq(learningProgress.userId, userId)),
      db.select().from(mockInterviews).where(eq(mockInterviews.userId, userId)),
    ]);
    const user = userRows[0];
    if (!user) return 70;

    const skills = user.skills ?? [];
    const avgSkill = skills.length > 0 ? skills.reduce((a, b) => a + b.level, 0) / skills.length : 50;
    const projectBonus = Math.min(20, userProjects.length * 6 + userProjects.filter((p) => p.status === 'Completed').length * 4);
    const resumeScore = userIdentity[0]?.resumeScore ?? 70;
    const verifiedCount = userProgress.filter((p) => p.status === 'verified' || p.status === 'completed').length;
    const interviewAvg =
      userInterviews.length > 0
        ? userInterviews.reduce((a, b) => a + b.score, 0) / userInterviews.length
        : 65;

    const readiness = Math.round(
      Math.min(
        99,
        avgSkill * 0.35 + resumeScore * 0.25 + projectBonus + Math.min(12, verifiedCount * 3) + interviewAvg * 0.15
      )
    );

    const completionFields = [
      Boolean(user.name),
      Boolean(user.university),
      Boolean(user.careerGoal),
      (user.interests?.length ?? 0) > 0,
      skills.length >= 3,
      Boolean(user.aptitudeProfile),
      Boolean(user.githubUsername),
      Boolean(user.bio),
    ];
    const profileCompletion = Math.round((completionFields.filter(Boolean).length / completionFields.length) * 100);

    await db
      .update(users)
      .set({ readinessScore: readiness, profileCompletion, updatedAt: new Date() })
      .where(eq(users.id, userId));

    return readiness;
  } catch (error) {
    console.error('recalculateReadinessScore failed:', error);
    return 70;
  }
}

export async function updateUserProfile(
  userId: number,
  data: Partial<{
    name: string;
    university: string;
    degree: string;
    yearOfStudy: string;
    careerGoal: string;
    experienceLevel: string;
    interests: string[];
    skills: SkillEntry[];
    aptitudeProfile: AptitudeProfile;
    githubUsername: string;
    linkedinUrl: string;
    bio: string;
  }>
) {
  try {
    const updated = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    await recalculateReadinessScore(userId);
    const refreshed = await db.select().from(users).where(eq(users.id, userId));
    return refreshed[0] ?? updated[0];
  } catch (error) {
    console.error('updateUserProfile failed:', error);
    throw new Error('Failed to update profile.', { cause: error });
  }
}

export async function switchUserRole(userId: number, email: string, targetRole: 'student' | 'mentor' | 'admin') {
  try {
    const current = await db.select().from(users).where(eq(users.id, userId));
    const isOwner = email.toLowerCase() === OWNER_EMAIL.toLowerCase();
    if (!isOwner && current[0]?.role !== 'admin') {
      throw new Error('Only workspace administrators can switch roles.');
    }
    const updated = await db
      .update(users)
      .set({ role: targetRole, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('switchUserRole failed:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to switch role.', { cause: error });
  }
}

export async function createRoadmapRecord(
  userId: number,
  data: {
    title: string;
    careerGoal: string;
    timeframe: string;
    summary: string;
    milestones: RoadmapMilestone[];
    skillGaps: SkillGap[];
  }
) {
  try {
    const inserted = await db
      .insert(roadmaps)
      .values({ userId, ...data })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('createRoadmapRecord failed:', error);
    throw new Error('Failed to save roadmap.', { cause: error });
  }
}

export async function updateRoadmapMilestones(
  userId: number,
  roadmapId: number,
  milestones: RoadmapMilestone[]
) {
  try {
    const updated = await db
      .update(roadmaps)
      .set({ milestones })
      .where(and(eq(roadmaps.id, roadmapId), eq(roadmaps.userId, userId)))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('updateRoadmapMilestones failed:', error);
    throw new Error('Failed to update roadmap progress.', { cause: error });
  }
}

export async function upsertLearningProgress(
  userId: number,
  learningItemId: number,
  data: { status: string; progressPercent: number; quizScore?: number | null }
) {
  try {
    const existing = await db
      .select()
      .from(learningProgress)
      .where(and(eq(learningProgress.userId, userId), eq(learningProgress.learningItemId, learningItemId)));

    let record;
    if (existing.length > 0) {
      const updated = await db
        .update(learningProgress)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(learningProgress.id, existing[0].id))
        .returning();
      record = updated[0];
    } else {
      const inserted = await db
        .insert(learningProgress)
        .values({ userId, learningItemId, ...data })
        .returning();
      record = inserted[0];
    }
    await recalculateReadinessScore(userId);
    return record;
  } catch (error) {
    console.error('upsertLearningProgress failed:', error);
    throw new Error('Failed to update learning progress.', { cause: error });
  }
}

export async function createProjectRecord(
  userId: number,
  data: {
    title: string;
    domain: string;
    difficulty: string;
    status?: string;
    progressPercent?: number;
    description: string;
    technologies: string[];
    githubUrl?: string;
    liveUrl?: string;
    imageUrl?: string;
    implementationSteps?: string[];
  }
) {
  try {
    const inserted = await db
      .insert(projects)
      .values({
        userId,
        title: data.title,
        domain: data.domain,
        difficulty: data.difficulty,
        status: data.status ?? 'Planned',
        progressPercent: data.progressPercent ?? 15,
        description: data.description,
        technologies: data.technologies,
        githubUrl: data.githubUrl ?? '',
        liveUrl: data.liveUrl ?? '',
        imageUrl: data.imageUrl ?? '',
        implementationSteps: data.implementationSteps ?? [],
      })
      .returning();
    await recalculateReadinessScore(userId);
    return inserted[0];
  } catch (error) {
    console.error('createProjectRecord failed:', error);
    throw new Error('Failed to create project.', { cause: error });
  }
}

export async function updateProjectRecord(
  userId: number,
  projectId: number,
  data: Partial<{
    status: string;
    progressPercent: number;
    githubUrl: string;
    liveUrl: string;
    aiFeedback: string;
    description: string;
  }>
) {
  try {
    const updated = await db
      .update(projects)
      .set(data)
      .where(and(eq(projects.id, projectId), eq(projects.userId, userId)))
      .returning();
    await recalculateReadinessScore(userId);
    return updated[0];
  } catch (error) {
    console.error('updateProjectRecord failed:', error);
    throw new Error('Failed to update project.', { cause: error });
  }
}

export async function toggleSavedOpportunity(
  userId: number,
  opportunityId: number,
  action: 'save' | 'unsave' | 'mark_applied' | 'toggle_reminder'
) {
  try {
    const existing = await db
      .select()
      .from(savedOpportunities)
      .where(
        and(eq(savedOpportunities.userId, userId), eq(savedOpportunities.opportunityId, opportunityId))
      );

    if (action === 'unsave') {
      await db
        .delete(savedOpportunities)
        .where(
          and(eq(savedOpportunities.userId, userId), eq(savedOpportunities.opportunityId, opportunityId))
        );
      return { removed: true };
    }

    if (existing.length === 0) {
      const inserted = await db
        .insert(savedOpportunities)
        .values({
          userId,
          opportunityId,
          reminderEnabled: true,
          status: action === 'mark_applied' ? 'Applied' : 'Saved',
        })
        .returning();
      return inserted[0];
    }

    const updated = await db
      .update(savedOpportunities)
      .set({
        status: action === 'mark_applied' ? 'Applied' : existing[0].status,
        reminderEnabled:
          action === 'toggle_reminder' ? !existing[0].reminderEnabled : existing[0].reminderEnabled,
      })
      .where(eq(savedOpportunities.id, existing[0].id))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('toggleSavedOpportunity failed:', error);
    throw new Error('Failed to update saved opportunity.', { cause: error });
  }
}

export async function updateIdentityAssetsRecord(
  userId: number,
  data: Partial<{
    resumeHeadline: string;
    resumeSummary: string;
    resumeExperience: ResumeExperienceItem[];
    resumeScore: number;
    resumeFeedback: ResumeFeedback;
    linkedinHeadline: string;
    linkedinAbout: string;
    coverLetter: string;
    portfolioTagline: string;
    portfolioTheme: string;
    githubAnalysis: GitHubAnalysis;
  }>
) {
  try {
    const inserted = await db
      .insert(identityAssets)
      .values({ userId, ...data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: identityAssets.userId,
        set: { ...data, updatedAt: new Date() },
      })
      .returning();
    await recalculateReadinessScore(userId);
    return inserted[0];
  } catch (error) {
    console.error('updateIdentityAssetsRecord failed:', error);
    throw new Error('Failed to save professional identity assets.', { cause: error });
  }
}

export async function createJobApplicationRecord(
  userId: number,
  data: {
    company: string;
    role: string;
    location: string;
    jobType: string;
    matchScore: number;
    atsScore: number;
    status: string;
    followUpDate?: string;
    jobDescription?: string;
    notes?: string;
  }
) {
  try {
    const inserted = await db
      .insert(jobApplications)
      .values({ userId, ...data })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('createJobApplicationRecord failed:', error);
    throw new Error('Failed to save job application.', { cause: error });
  }
}

export async function updateJobApplicationStatus(
  userId: number,
  appId: number,
  data: Partial<{ status: string; notes: string; followUpDate: string }>
) {
  try {
    const updated = await db
      .update(jobApplications)
      .set(data)
      .where(and(eq(jobApplications.id, appId), eq(jobApplications.userId, userId)))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('updateJobApplicationStatus failed:', error);
    throw new Error('Failed to update application.', { cause: error });
  }
}

export async function createMockInterviewRecord(
  userId: number,
  data: {
    targetRole: string;
    interviewType: string;
    company: string;
    question: string;
    userAnswer: string;
    score: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
  }
) {
  try {
    const inserted = await db
      .insert(mockInterviews)
      .values({ userId, ...data })
      .returning();
    await recalculateReadinessScore(userId);
    return inserted[0];
  } catch (error) {
    console.error('createMockInterviewRecord failed:', error);
    throw new Error('Failed to record mock interview.', { cause: error });
  }
}

export async function addWeeklyGoal(
  userId: number,
  data: { title: string; module: string; dueDay: string }
) {
  try {
    const inserted = await db
      .insert(weeklyGoals)
      .values({ userId, ...data, completed: false })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('addWeeklyGoal failed:', error);
    throw new Error('Failed to add weekly goal.', { cause: error });
  }
}

export async function toggleWeeklyGoal(userId: number, goalId: number, completed: boolean) {
  try {
    const updated = await db
      .update(weeklyGoals)
      .set({ completed })
      .where(and(eq(weeklyGoals.id, goalId), eq(weeklyGoals.userId, userId)))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('toggleWeeklyGoal failed:', error);
    throw new Error('Failed to update weekly goal.', { cause: error });
  }
}

export async function appendAgentMessage(
  userId: number,
  role: 'user' | 'assistant',
  content: string,
  actionSuggestions: { label: string; module: string }[] = []
) {
  try {
    const inserted = await db
      .insert(agentMessages)
      .values({ userId, role, content, actionSuggestions })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('appendAgentMessage failed:', error);
    throw new Error('Failed to store agent message.', { cause: error });
  }
}

export async function markNotificationRead(userId: number, notificationId: number) {
  try {
    const updated = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('markNotificationRead failed:', error);
    throw new Error('Failed to mark notification read.', { cause: error });
  }
}

// Mentor & Admin Repository Functions
export async function getMentorWorkspace() {
  try {
    const [students, allProjects, allIdentity, sessions] = await Promise.all([
      db.select().from(users).where(eq(users.role, 'student')),
      db.select().from(projects).orderBy(desc(projects.createdAt)),
      db.select().from(identityAssets),
      db.select().from(mentorSessions).orderBy(desc(mentorSessions.createdAt)),
    ]);
    return { students, projects: allProjects, identities: allIdentity, sessions };
  } catch (error) {
    console.error('getMentorWorkspace failed:', error);
    throw new Error('Failed to load mentor workspace.', { cause: error });
  }
}

export async function addMentorProjectReview(projectId: number, feedback: string) {
  try {
    const updated = await db
      .update(projects)
      .set({ mentorFeedback: feedback })
      .where(eq(projects.id, projectId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('addMentorProjectReview failed:', error);
    throw new Error('Failed to post mentor review.', { cause: error });
  }
}

export async function createMentorSession(data: {
  studentId: number;
  mentorId: number;
  topic: string;
  scheduledAt: string;
  notes?: string;
}) {
  try {
    const inserted = await db
      .insert(mentorSessions)
      .values({ ...data, status: 'Scheduled' })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('createMentorSession failed:', error);
    throw new Error('Failed to schedule mentoring session.', { cause: error });
  }
}

export async function getAdminWorkspace() {
  try {
    const [allUsers, courses, opps, allProjects, allJobs] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(learningItems).orderBy(desc(learningItems.createdAt)),
      db.select().from(opportunities).orderBy(desc(opportunities.createdAt)),
      db.select().from(projects),
      db.select().from(jobApplications),
    ]);
    return {
      users: allUsers,
      learningItems: courses,
      opportunities: opps,
      analytics: {
        totalUsers: allUsers.length,
        studentsCount: allUsers.filter((u) => u.role === 'student').length,
        mentorsCount: allUsers.filter((u) => u.role === 'mentor').length,
        totalProjects: allProjects.length,
        totalApplications: allJobs.length,
        avgReadiness:
          allUsers.length > 0
            ? Math.round(allUsers.reduce((acc, u) => acc + u.readinessScore, 0) / allUsers.length)
            : 0,
      },
    };
  } catch (error) {
    console.error('getAdminWorkspace failed:', error);
    throw new Error('Failed to load admin console.', { cause: error });
  }
}

export async function adminCreateLearningItem(data: {
  title: string;
  provider: string;
  resourceType: string;
  domain: string;
  difficulty: string;
  duration: string;
  url: string;
  skillsTaught: string[];
  description: string;
}) {
  try {
    const inserted = await db
      .insert(learningItems)
      .values({ ...data, isPublished: true })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('adminCreateLearningItem failed:', error);
    throw new Error('Failed to create learning resource.', { cause: error });
  }
}

export async function adminCreateOpportunity(data: {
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
}) {
  try {
    const inserted = await db
      .insert(opportunities)
      .values(data)
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('adminCreateOpportunity failed:', error);
    throw new Error('Failed to create opportunity.', { cause: error });
  }
}

export async function adminUpdateUserRole(targetUserId: number, role: 'student' | 'mentor' | 'admin') {
  try {
    const updated = await db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, targetUserId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('adminUpdateUserRole failed:', error);
    throw new Error('Failed to update user role.', { cause: error });
  }
}
