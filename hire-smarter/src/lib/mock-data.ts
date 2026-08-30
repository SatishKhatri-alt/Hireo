export type JobStatus = "active" | "paused" | "closed" | "draft";
export type Decision = "shortlist" | "review" | "borderline" | "reject";

export interface Job {
  id: string;
  role: string;
  company: string;
  department: string;
  status: JobStatus;
  candidates: number;
  avgScore: number;
  createdAt: string;
  workMode: "Remote" | "On-site" | "Hybrid";
  employmentType: "Full-time" | "Part-time" | "Contract" | "Internship";
  location?: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceMin: number;
  experienceMax: number;
  distribution: { platform: "LinkedIn" | "Discord" | "Twitter/X"; status: "Posted" | "Failed" | "Queued"; url?: string }[];
}

export interface Candidate {
  id: string;
  jobId: string;
  name: string;
  email: string;
  score: number;
  decision: Decision;
  scores: {
    skillMatch: number;
    experience: number;
    projects: number;
    github: number;
    domain: number;
    communication: number;
  };
  matchedSkills: string[];
  missingSkills: string[];
  semanticSkills: string[];
  strengths: string[];
  weaknesses: string[];
  redFlags: string[];
  reasoning: string;
  examScore?: number;
}

export const mockJobs: Job[] = [
  {
    id: "job-1",
    role: "Senior AI Engineer",
    company: "Hireo Labs",
    department: "Engineering",
    status: "active",
    candidates: 42,
    avgScore: 78,
    createdAt: "2025-05-12",
    workMode: "Remote",
    employmentType: "Full-time",
    description: "Build production LLM systems with retrieval, evaluation pipelines, and agent orchestration.",
    requiredSkills: ["Python", "PyTorch", "LLMs", "RAG", "Vector DBs"],
    preferredSkills: ["LangChain", "Ray", "AWS"],
    experienceMin: 5,
    experienceMax: 9,
    distribution: [
      { platform: "LinkedIn", status: "Posted", url: "#" },
      { platform: "Discord", status: "Posted", url: "#" },
      { platform: "Twitter/X", status: "Queued" },
    ],
  },
  {
    id: "job-2",
    role: "Product Designer",
    company: "Hireo Labs",
    department: "Design",
    status: "active",
    candidates: 28,
    avgScore: 71,
    createdAt: "2025-05-08",
    workMode: "Hybrid",
    employmentType: "Full-time",
    location: "Berlin, DE",
    description: "Own end-to-end product design for our review and decisioning surfaces.",
    requiredSkills: ["Figma", "Design Systems", "Prototyping"],
    preferredSkills: ["Motion", "User Research"],
    experienceMin: 4,
    experienceMax: 8,
    distribution: [
      { platform: "LinkedIn", status: "Posted", url: "#" },
      { platform: "Twitter/X", status: "Posted", url: "#" },
      { platform: "Discord", status: "Failed" },
    ],
  },
  {
    id: "job-3",
    role: "DevOps Lead",
    company: "Hireo Labs",
    department: "Platform",
    status: "paused",
    candidates: 17,
    avgScore: 64,
    createdAt: "2025-04-29",
    workMode: "On-site",
    employmentType: "Full-time",
    location: "San Francisco, US",
    description: "Lead infra reliability, CI/CD, and security posture.",
    requiredSkills: ["Kubernetes", "Terraform", "AWS", "Observability"],
    preferredSkills: ["Go", "Pulumi"],
    experienceMin: 6,
    experienceMax: 12,
    distribution: [
      { platform: "LinkedIn", status: "Posted", url: "#" },
      { platform: "Discord", status: "Queued" },
      { platform: "Twitter/X", status: "Queued" },
    ],
  },
];

export const mockCandidates: Candidate[] = [
  {
    id: "c-1", jobId: "job-1", name: "Amara Okafor", email: "amara@example.com",
    score: 92, decision: "shortlist", examScore: 88,
    scores: { skillMatch: 95, experience: 90, projects: 92, github: 88, domain: 94, communication: 89 },
    matchedSkills: ["Python", "PyTorch", "LLMs", "RAG"], missingSkills: [], semanticSkills: ["Vector DBs"],
    strengths: ["Strong RAG production experience", "Open-source LLM contributions", "Clear technical writing"],
    weaknesses: ["Limited public-cloud certifications"], redFlags: [],
    reasoning: "Amara demonstrates exceptional alignment with the role. Her recent work on retrieval pipelines at scale, paired with measurable impact (3x latency improvements), strongly suggests senior-level competence."
  },
  {
    id: "c-2", jobId: "job-1", name: "Daniel Reyes", email: "daniel@example.com",
    score: 84, decision: "shortlist", examScore: 79,
    scores: { skillMatch: 88, experience: 80, projects: 85, github: 82, domain: 86, communication: 80 },
    matchedSkills: ["Python", "PyTorch", "LLMs"], missingSkills: ["Vector DBs"], semanticSkills: ["RAG"],
    strengths: ["Strong fundamentals", "Production deploys"], weaknesses: ["Less RAG-specific experience"], redFlags: [],
    reasoning: "Solid generalist with adjacent experience. Recommend technical exam to validate retrieval-system depth."
  },
  {
    id: "c-3", jobId: "job-1", name: "Priya Shankar", email: "priya@example.com",
    score: 76, decision: "review", examScore: 72,
    scores: { skillMatch: 78, experience: 72, projects: 80, github: 70, domain: 75, communication: 80 },
    matchedSkills: ["Python", "LLMs"], missingSkills: ["PyTorch"], semanticSkills: ["RAG", "Vector DBs"],
    strengths: ["Clear communication", "Strong product instincts"], weaknesses: ["Framework gap on PyTorch"], redFlags: [],
    reasoning: "Borderline strong on systems but mixed on framework specifics. Worth a panel review."
  },
  {
    id: "c-4", jobId: "job-1", name: "Jonas Berg", email: "jonas@example.com",
    score: 61, decision: "borderline",
    scores: { skillMatch: 60, experience: 65, projects: 60, github: 55, domain: 62, communication: 70 },
    matchedSkills: ["Python"], missingSkills: ["LLMs", "RAG", "Vector DBs"], semanticSkills: ["PyTorch"],
    strengths: ["Strong engineering fundamentals"], weaknesses: ["No applied LLM work"], redFlags: ["Self-assessed skills disagree with resume evidence"],
    reasoning: "Pivoting candidate. Strong engineering base but role-specific gaps."
  },
  {
    id: "c-5", jobId: "job-1", name: "Mei Lin", email: "mei@example.com",
    score: 43, decision: "reject",
    scores: { skillMatch: 40, experience: 35, projects: 45, github: 38, domain: 42, communication: 55 },
    matchedSkills: [], missingSkills: ["Python", "PyTorch", "LLMs", "RAG"], semanticSkills: [],
    strengths: ["Eager learner"], weaknesses: ["Significant skill gap"], redFlags: ["Resume inconsistencies in employment dates"],
    reasoning: "Significant misalignment with senior role requirements."
  },
  {
    id: "c-6", jobId: "job-2", name: "Sofia Mendes", email: "sofia@example.com",
    score: 89, decision: "shortlist",
    scores: { skillMatch: 92, experience: 86, projects: 90, github: 70, domain: 88, communication: 95 },
    matchedSkills: ["Figma", "Design Systems", "Prototyping"], missingSkills: [], semanticSkills: ["Motion"],
    strengths: ["Award-winning case studies", "Systems thinking"], weaknesses: [], redFlags: [],
    reasoning: "Excellent portfolio with deep systems work and measurable product outcomes."
  },
  {
    id: "c-7", jobId: "job-2", name: "Tom Becker", email: "tom@example.com",
    score: 74, decision: "review",
    scores: { skillMatch: 76, experience: 70, projects: 78, github: 60, domain: 72, communication: 88 },
    matchedSkills: ["Figma", "Prototyping"], missingSkills: ["Design Systems"], semanticSkills: [],
    strengths: ["Strong craft", "Fast iterator"], weaknesses: ["Limited systems work"], redFlags: [],
    reasoning: "Strong individual contributor; needs validation on systems-scale work."
  },
  {
    id: "c-8", jobId: "job-3", name: "Wei Zhao", email: "wei@example.com",
    score: 81, decision: "shortlist",
    scores: { skillMatch: 84, experience: 82, projects: 80, github: 78, domain: 82, communication: 78 },
    matchedSkills: ["Kubernetes", "Terraform", "AWS"], missingSkills: [], semanticSkills: ["Observability"],
    strengths: ["Multi-region production experience"], weaknesses: [], redFlags: [],
    reasoning: "Strong DevOps generalist with team-lead signals."
  },
];

export const mockActivity = [
  { id: 1, type: "application", text: "New application from Amara Okafor for Senior AI Engineer", time: "2m ago" },
  { id: 2, type: "exam", text: "Daniel Reyes completed Level 3 exam (score 79)", time: "21m ago" },
  { id: 3, type: "decision", text: "You approved Sofia Mendes for Product Designer", time: "1h ago" },
  { id: 4, type: "application", text: "12 new applications for DevOps Lead", time: "3h ago" },
  { id: 5, type: "system", text: "AI scoring model updated to v2.1.4", time: "Yesterday" },
];

export const mockAudit = [
  { id: 1, ts: "2025-05-21 14:32", actor: "Maya Chen", role: "Hiring Manager", action: "approved", details: { candidate: "Amara Okafor", note: "Strong exam performance" } },
  { id: 2, ts: "2025-05-21 12:10", actor: "AI Layer 4", role: "System", action: "recommended", details: { candidate: "Amara Okafor", recommendation: "shortlist", confidence: 0.92 } },
  { id: 3, ts: "2025-05-21 09:45", actor: "Maya Chen", role: "Hiring Manager", action: "override", details: { candidate: "Priya Shankar", type: "promote", justification: "Exam revealed strong systems thinking not in resume" } },
  { id: 4, ts: "2025-05-20 16:00", actor: "AI Layer 2", role: "System", action: "scored", details: { candidate: "Priya Shankar", score: 76 } },
];
