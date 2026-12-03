import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function getAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const MODEL = 'gemini-4-hydrogen';

function parseJson<T>(text: string | undefined, context: string): T {
  if (!text) {
    throw new Error(`Empty AI response for ${context}.`);
  }
  try {
    return JSON.parse(text.trim()) as T;
  } catch (err) {
    throw new Error(`Invalid JSON returned by AI for ${context}.`, { cause: err });
  }
}

export function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or unauthorized. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 502,
    message: raw || 'AI request failed. Please try again.',
  };
}

export async function runDiscoverAssessment(input: {
  name: string;
  degree: string;
  yearOfStudy: string;
  interests: string[];
  skills: { name: string; level: number }[];
  answers: { question: string; answer: string }[];
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Evaluate this student's career discovery assessment and profile.
Student: ${input.name}, ${input.degree} (${input.yearOfStudy})
Interests: ${input.interests.join(', ') || 'Exploring'}
Current Skills: ${input.skills.map((s) => `${s.name} (${s.level}%)`).join(', ') || 'Foundational'}
Assessment Answers:
${input.answers.map((a, i) => `${i + 1}. ${a.question} -> ${a.answer}`).join('\n')}

Return calibrated aptitude scores (35-98), a crisp summary, top 3 recommended career paths with domain fit, salary insights, required skills, and 2026-2030 future scope.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          analytical: { type: Type.INTEGER },
          creative: { type: Type.INTEGER },
          systems: { type: Type.INTEGER },
          leadership: { type: Type.INTEGER },
          communication: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          recommendedPaths: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                domain: { type: Type.STRING },
                fitScore: { type: Type.INTEGER },
                rationale: { type: Type.STRING },
                requiredSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                salaryRange: { type: Type.STRING },
                futureScope: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJson<{
    analytical: number;
    creative: number;
    systems: number;
    leadership: number;
    communication: number;
    summary: string;
    recommendedPaths: {
      domain: string;
      fitScore: number;
      rationale: string;
      requiredSkills: string[];
      salaryRange: string;
      futureScope: string;
    }[];
  }>(response.text, 'career discovery');
}

export async function simulateCareerPath(input: {
  currentGoal: string;
  targetDomain: string;
  timeframeMonths: number;
  weeklyHours: number;
  skills: { name: string; level: number }[];
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Simulate a career path transition.
Current Goal: ${input.currentGoal}
Target Simulated Path: ${input.targetDomain}
Timeframe: ${input.timeframeMonths} months at ${input.weeklyHours} hrs/week
Existing Skills: ${input.skills.map((s) => `${s.name} (${s.level}%)`).join(', ')}

Provide a realistic readiness forecast, transferable skills, critical skill gaps, milestone projection, entry-level compensation range, and risks/mitigations.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          targetDomain: { type: Type.STRING },
          projectedReadiness: { type: Type.INTEGER },
          transferableSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          criticalGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
          monthByMonthPlan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                period: { type: Type.STRING },
                focus: { type: Type.STRING },
                outcome: { type: Type.STRING },
              },
            },
          },
          salaryRange: { type: Type.STRING },
          hiringOutlook: { type: Type.STRING },
          riskAndMitigation: { type: Type.STRING },
        },
      },
    },
  });

  return parseJson<{
    targetDomain: string;
    projectedReadiness: number;
    transferableSkills: string[];
    criticalGaps: string[];
    monthByMonthPlan: { period: string; focus: string; outcome: string }[];
    salaryRange: string;
    hiringOutlook: string;
    riskAndMitigation: string;
  }>(response.text, 'career path simulator');
}

export async function generatePersonalizedRoadmap(input: {
  careerGoal: string;
  timeframe: string;
  experienceLevel: string;
  skills: { name: string; level: number }[];
  focusNote?: string;
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Create a structured, actionable career roadmap.
Target Role: ${input.careerGoal}
Timeframe: ${input.timeframe}
Experience Level: ${input.experienceLevel}
Current Skills: ${input.skills.map((s) => `${s.name} (${s.level}%)`).join(', ') || 'Beginner'}
Additional Context: ${input.focusNote || 'Balance core fundamentals, hands-on projects, and interview readiness.'}

Produce 4 concrete milestones progressing from foundation to job-ready, each with 3 specific actionable tasks, plus 4 prioritized skill gaps (current 0-100 vs target 0-100).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                phase: { type: Type.STRING },
                title: { type: Type.STRING },
                timeframe: { type: Type.STRING },
                skills: { type: Type.ARRAY, items: { type: Type.STRING } },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      label: { type: Type.STRING },
                      completed: { type: Type.BOOLEAN },
                    },
                  },
                },
                completed: { type: Type.BOOLEAN },
              },
            },
          },
          skillGaps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                current: { type: Type.INTEGER },
                target: { type: Type.INTEGER },
                priority: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJson<{
    title: string;
    summary: string;
    milestones: {
      id: string;
      phase: string;
      title: string;
      timeframe: string;
      skills: string[];
      tasks: { id: string; label: string; completed: boolean }[];
      completed: boolean;
    }[];
    skillGaps: { skill: string; current: number; target: number; priority: string }[];
  }>(response.text, 'roadmap generation');
}

export async function generateSkillQuiz(input: {
  topic: string;
  difficulty: string;
  careerGoal: string;
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Generate a skill verification assessment for "${input.topic}" at ${input.difficulty} level tailored to a student targeting "${input.careerGoal}".
Include 4 sharp multiple-choice questions (with 4 options each and correctIndex 0-3) and 1 practical coding/applied challenge.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
              },
            },
          },
          challenge: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              prompt: { type: Type.STRING },
              hint: { type: Type.STRING },
              rubric: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      },
    },
  });

  return parseJson<{
    topic: string;
    questions: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
    challenge: {
      title: string;
      prompt: string;
      hint: string;
      rubric: string[];
    };
  }>(response.text, 'skill quiz');
}

export async function generateProjectIdeas(input: {
  careerGoal: string;
  skills: string[];
  difficulty: string;
  domain: string;
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Suggest 3 high-impact portfolio project ideas for a student targeting "${input.careerGoal}".
Domain: ${input.domain}
Difficulty: ${input.difficulty}
Known Skills: ${input.skills.join(', ') || 'Python, TypeScript, SQL'}

Each idea should solve a real-world problem, specify concrete tech stack items, and include 4 step-by-step implementation milestones.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            domain: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            description: { type: Type.STRING },
            technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
            implementationSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    },
  });

  return parseJson<
    {
      title: string;
      domain: string;
      difficulty: string;
      description: string;
      technologies: string[];
      implementationSteps: string[];
    }[]
  >(response.text, 'project idea generation');
}

export async function reviewProjectQuality(input: {
  title: string;
  domain: string;
  description: string;
  technologies: string[];
  githubUrl?: string;
  liveUrl?: string;
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Review this student portfolio project as a staff engineer and hiring manager.
Title: ${input.title}
Domain: ${input.domain}
Tech Stack: ${input.technologies.join(', ')}
Description: ${input.description}
GitHub URL: ${input.githubUrl || 'Not linked yet'}
Live URL: ${input.liveUrl || 'Not deployed yet'}

Provide concise, honest feedback covering architecture strengths, production-readiness gaps, and the single best next upgrade to impress technical recruiters.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });

  return parseJson<{
    score: number;
    summary: string;
    strengths: string[];
    improvements: string[];
  }>(response.text, 'project quality review');
}

export async function optimizeIdentity(input: {
  mode: 'resume_analyze' | 'linkedin_optimize' | 'cover_letter' | 'portfolio_bio';
  studentName: string;
  careerGoal: string;
  skills: string[];
  projects: { title: string; description: string; technologies: string[] }[];
  resumeHeadline: string;
  resumeSummary: string;
  resumeExperience: { role: string; org: string; period: string; bullets: string[] }[];
  targetCompany?: string;
  targetRole?: string;
}) {
  const context = `Student: ${input.studentName}
Target Career Goal: ${input.careerGoal}
Skills: ${input.skills.join(', ')}
Projects: ${input.projects.map((p) => `${p.title} (${p.technologies.join(', ')}): ${p.description}`).join(' | ')}
Resume Headline: ${input.resumeHeadline}
Resume Summary: ${input.resumeSummary}
Experience: ${input.resumeExperience.map((e) => `${e.role} @ ${e.org} (${e.period}): ${e.bullets.join('; ')}`).join(' | ')}`;

  if (input.mode === 'resume_analyze') {
    const response = await getAiClient().models.generateContent({
      model: MODEL,
      contents: `Analyze and score this student's resume for "${input.careerGoal}" roles.
${context}

Return a realistic score (0-100), an improved ATS-friendly summary, strengths, concrete improvements, and missing high-signal keywords.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            improvedHeadline: { type: Type.STRING },
            improvedSummary: { type: Type.STRING },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });
    return parseJson<{
      score: number;
      improvedHeadline: string;
      improvedSummary: string;
      strengths: string[];
      improvements: string[];
      missingKeywords: string[];
    }>(response.text, 'resume analysis');
  }

  if (input.mode === 'linkedin_optimize') {
    const response = await getAiClient().models.generateContent({
      model: MODEL,
      contents: `Optimize this student's LinkedIn headline and About section for recruiters hiring "${input.careerGoal}".
${context}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            linkedinHeadline: { type: Type.STRING },
            linkedinAbout: { type: Type.STRING },
            tips: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });
    return parseJson<{
      linkedinHeadline: string;
      linkedinAbout: string;
      tips: string[];
    }>(response.text, 'LinkedIn optimization');
  }

  if (input.mode === 'cover_letter') {
    const response = await getAiClient().models.generateContent({
      model: MODEL,
      contents: `Write a crisp, high-conviction cover letter for "${input.targetRole || input.careerGoal}" at "${input.targetCompany || 'a high-growth engineering team'}". Ground it strictly in the student's actual skills and projects below.
${context}`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            coverLetter: { type: Type.STRING },
          },
        },
      },
    });
    return parseJson<{ coverLetter: string }>(response.text, 'cover letter generation');
  }

  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Generate a compelling personal portfolio tagline and 2-sentence professional bio for this student.
${context}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          portfolioTagline: { type: Type.STRING },
          bio: { type: Type.STRING },
        },
      },
    },
  });
  return parseJson<{ portfolioTagline: string; bio: string }>(response.text, 'portfolio bio');
}

export async function analyzeGitHubProfileAI(input: {
  username: string;
  careerGoal: string;
  publicRepos: number;
  followers: number;
  topLanguages: string[];
  repos: { name: string; description: string | null; language: string | null; stargazers_count: number }[];
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Analyze this live GitHub profile for a student targeting "${input.careerGoal}".
GitHub User: ${input.username}
Public Repos: ${input.publicRepos}, Followers: ${input.followers}
Top Languages: ${input.topLanguages.join(', ') || 'None detected'}
Recent Repositories:
${input.repos.map((r) => `- ${r.name} (${r.language || 'Unknown'}, ${r.stargazers_count} stars): ${r.description || 'No description'}`).join('\n')}

Score the profile (0-100) for recruiter readiness and give 4 concrete, specific suggestions.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });
  return parseJson<{ score: number; suggestions: string[] }>(response.text, 'GitHub profile analysis');
}

export async function matchJobWithATS(input: {
  company: string;
  role: string;
  jobDescription: string;
  studentSkills: string[];
  resumeSummary: string;
  projects: string[];
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Perform a Resume-to-Job-Description ATS compatibility check.
Target: ${input.role} at ${input.company}
Job Description:
${input.jobDescription}

Candidate Skills: ${input.studentSkills.join(', ')}
Candidate Summary: ${input.resumeSummary}
Candidate Projects: ${input.projects.join(', ')}

Return matchScore (0-100), atsScore (0-100), matchedSkills, missingKeywords, and 3 actionable tailoring recommendations.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          matchScore: { type: Type.INTEGER },
          atsScore: { type: Type.INTEGER },
          matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });
  return parseJson<{
    matchScore: number;
    atsScore: number;
    matchedSkills: string[];
    missingKeywords: string[];
    recommendations: string[];
  }>(response.text, 'ATS job match');
}

export async function generateMockInterviewQuestion(input: {
  targetRole: string;
  interviewType: string;
  company: string;
  skills: string[];
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Generate 1 realistic ${input.interviewType} interview question for a "${input.targetRole}" candidate interviewing at "${input.company}". Candidate skills: ${input.skills.join(', ')}. Include a brief focus tip (what the interviewer looks for).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          focusTip: { type: Type.STRING },
        },
      },
    },
  });
  return parseJson<{ question: string; focusTip: string }>(response.text, 'interview question');
}

export async function evaluateMockInterview(input: {
  targetRole: string;
  interviewType: string;
  company: string;
  question: string;
  userAnswer: string;
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Evaluate this candidate's mock interview response.
Role: ${input.targetRole} (${input.interviewType}) at ${input.company}
Question: ${input.question}
Candidate Answer: ${input.userAnswer}

Score (0-100), give crisp coaching feedback, 2-3 strengths, and 2-3 specific improvements.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          feedback: { type: Type.STRING },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });
  return parseJson<{
    score: number;
    feedback: string;
    strengths: string[];
    improvements: string[];
  }>(response.text, 'interview evaluation');
}

export async function runCareerAgentChat(input: {
  message: string;
  history: { role: string; content: string }[];
  studentContext: {
    name: string;
    degree: string;
    yearOfStudy: string;
    careerGoal: string;
    readinessScore: number;
    learningStreak: number;
    skills: { name: string; level: number; verified: boolean }[];
    roadmapSummary?: string;
    roadmapProgressPercent: number;
    skillGaps: { skill: string; current: number; target: number }[];
    projects: { title: string; status: string; progressPercent: number }[];
    savedOpportunities: { title: string; deadline: string; category: string }[];
    resumeScore: number;
    applications: { company: string; role: string; status: string }[];
    weeklyGoalsPending: string[];
  };
}) {
  const ctx = input.studentContext;
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Recent Conversation:
${input.history.slice(-6).map((m) => `${m.role.toUpperCase()}: ${m.content}`).join('\n')}

User Message: ${input.message}`,
    config: {
      systemInstruction: `You are the CareerOS AI Career Agent, the central intelligence connecting all 8 modules of CareerOS (discover, roadmap, learn, build, opportunities, identity, jobs, agent).
Always ground your advice in the student's live database state below:
- Student: ${ctx.name} (${ctx.degree}, ${ctx.yearOfStudy})
- Career Goal: ${ctx.careerGoal}
- Career Readiness Score: ${ctx.readinessScore}/100 | Streak: ${ctx.learningStreak} days | Resume Score: ${ctx.resumeScore}/100
- Skills: ${ctx.skills.map((s) => `${s.name} ${s.level}%${s.verified ? ' (verified)' : ''}`).join(', ')}
- Active Roadmap Progress: ${ctx.roadmapProgressPercent}% (${ctx.roadmapSummary || 'No roadmap generated yet'})
- Priority Skill Gaps: ${ctx.skillGaps.map((g) => `${g.skill} (${g.current}% -> ${g.target}%)`).join(', ') || 'None logged'}
- Projects: ${ctx.projects.map((p) => `${p.title} [${p.status}, ${p.progressPercent}%]`).join(', ') || 'None yet'}
- Saved Opportunities & Deadlines: ${ctx.savedOpportunities.map((o) => `${o.title} (${o.category}, due ${o.deadline})`).join(', ') || 'None saved'}
- Active Job/Internship Applications: ${ctx.applications.map((a) => `${a.role} @ ${a.company} (${a.status})`).join(', ') || 'None yet'}
- Pending Weekly Goals: ${ctx.weeklyGoalsPending.join('; ') || 'None'}

Respond clearly, concisely, and practically (max 180 words unless asked for a detailed plan). Provide 2-3 actionable deep links into CareerOS modules using valid module keys: "dashboard", "discover", "roadmap", "learn", "build", "opportunities", "identity", "jobs". Also return one crisp "nextBestAction" sentence.`,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reply: { type: Type.STRING },
          nextBestAction: { type: Type.STRING },
          actionSuggestions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                module: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });

  return parseJson<{
    reply: string;
    nextBestAction: string;
    actionSuggestions: { label: string; module: string }[];
  }>(response.text, 'AI Career Agent');
}

export async function generateWeeklyCareerPlan(input: {
  careerGoal: string;
  skills: string[];
  skillGaps: string[];
  upcomingDeadlines: string[];
}) {
  const response = await getAiClient().models.generateContent({
    model: MODEL,
    contents: `Generate 4 concrete weekly career goals for a student targeting "${input.careerGoal}".
Current Skills: ${input.skills.join(', ')}
Skill Gaps: ${input.skillGaps.join(', ')}
Upcoming Deadlines: ${input.upcomingDeadlines.join(', ') || 'None'}

Each goal must map to one of: "roadmap", "learn", "build", "opportunities", "identity", "jobs" and specify a due day (Mon-Sun).`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            module: { type: Type.STRING },
            dueDay: { type: Type.STRING },
          },
        },
      },
    },
  });

  return parseJson<{ title: string; module: string; dueDay: string }[]>(
    response.text,
    'weekly career plan'
  );
}
