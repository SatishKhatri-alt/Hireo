const BASE = "/api";

// ─── Token storage ────────────────────────────────────────────

const TOKEN_KEY = "hireo_access_token";
const REFRESH_KEY = "hireo_refresh_token";

export const tokenStore = {
  getAccess: (): string | null => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  getRefresh: (): string | null => {
    try { return localStorage.getItem(REFRESH_KEY); } catch { return null; }
  },
  set: (access: string, refresh: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, access);
      localStorage.setItem(REFRESH_KEY, refresh);
    } catch { /* noop */ }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
    } catch { /* noop */ }
  },
};

// ─── Core request helper ──────────────────────────────────────

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const isServer = typeof window === "undefined";
  const token = isServer ? null : tokenStore.getAccess();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(opts?.headers as Record<string, string>),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const base = isServer ? "http://localhost:8000" : BASE;
  const res = await fetch(`${base}${path}`, { ...opts, headers });

  if (!res.ok) {
    const text = await res.text();
    let detail = text;
    try { detail = JSON.parse(text)?.detail ?? text; } catch { /* noop */ }
    throw new Error(detail || `API ${res.status}`);
  }
  return res.json();
}

// ─── Auth API ─────────────────────────────────────────────────

export interface AuthUser {
  id: string;
  full_name: string;
  company: string | null;
  email: string;
  role: string;
  is_active: boolean;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: AuthUser;
}

export const authApi = {
  register: async (data: {
    full_name: string;
    company?: string;
    email: string;
    password: string;
    role?: string;
  }): Promise<AuthTokens> => {
    const result = await request<AuthTokens>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    tokenStore.set(result.access_token, result.refresh_token);
    return result;
  },

  login: async (email: string, password: string): Promise<AuthTokens> => {
    const result = await request<AuthTokens>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    tokenStore.set(result.access_token, result.refresh_token);
    return result;
  },

  logout: async (): Promise<void> => {
    try { await request("/auth/logout", { method: "POST" }); } catch { /* noop */ }
    tokenStore.clear();
  },

  me: (): Promise<AuthUser> => request<AuthUser>("/auth/me"),

  refresh: async (): Promise<AuthTokens> => {
    const refresh_token = tokenStore.getRefresh();
    if (!refresh_token) throw new Error("No refresh token");
    const result = await request<AuthTokens>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token }),
    });
    tokenStore.set(result.access_token, result.refresh_token);
    return result;
  },
};

// ─── Layer 1: Jobs ───────────────────────────────────────────

export interface HiringRequest {
  id: string;
  company_name: string;
  role_title: string;
  department: string | null;
  experience_min: number;
  experience_max: number;
  required_skills: string[];
  preferred_skills: string[];
  raw_job_description: string;
  optimized_job_description: string | null;
  employment_type: string;
  work_mode: string;
  location: string | null;
  salary_min: number | null;
  salary_max: number | null;
  hiring_urgency: string;
  status: string;
  posting_config: Record<string, unknown>;
  created_at: string;
}

export interface JobStatusResponse {
  request_id: string;
  role_title: string;
  company_name: string;
  status: string;
  optimized_job_description: string | null;
  distributions: { platform: string; status: string }[];
}

export const api = {
  // Layer 1
  createJob: (data: Record<string, unknown>) =>
    request<{ status: string; request_id: string }>("/hiring-request/create", { method: "POST", body: JSON.stringify(data) }),

  getJob: (id: string) => request<JobStatusResponse>(`/hiring-request/${id}`),

  getJobs: () => request<HiringRequest[]>("/hiring-request/list"),

  updateJobStatus: (id: string, status: string) =>
    request<{ status: string }>(`/hiring-request/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),

  updateJob: (id: string, data: Record<string, unknown>) =>
    request<{ status: string }>(`/hiring-request/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  // Layer 2
  getCandidatesForJob: (jobId: string) =>
    request<{ job_id: string; total_candidates: number; shortlisted: number; candidates: CandidateScore[] }>(`/candidates/job/${jobId}/shortlist`),

  getCandidate: (id: string) => request<CandidateScore>(`/candidates/${id}`),

  getCandidateInterview: (id: string) =>
    request<{ has_interview: boolean; interview: { id: string; status: string; scheduled_at: string | null; completed_at: string | null } | null }>(`/candidates/${id}/interview`),

  markInterviewComplete: (id: string) =>
    request<{ status: string; message: string }>(`/candidates/${id}/interview/complete`, { method: "PATCH" }),

  getInterviews: () =>
    request<{ interviews: InterviewItem[]; total: number }>("/candidates/interviews/list"),

  // Layer 3
  startExam: (candidateId: string, jobId: string) =>
    request<{ session_id: string; blueprint: Record<string, unknown> }>("/exam/start", { method: "POST", body: JSON.stringify({ candidate_id: candidateId, job_id: jobId }) }),

  beginExam: (sessionId: string) =>
    request<{ status: string; session_id: string }>(`/exam/${sessionId}/begin`, { method: "POST" }),

  getExamQuestions: (sessionId: string, level: number) =>
    request<{ questions: ExamQuestion[] }>(`/exam/${sessionId}/level/${level}`),

  submitExamLevel: (sessionId: string, level: number, answers: { question_id: string; response: string }[]) =>
    request<LevelResult>(`/exam/${sessionId}/submit`, { method: "POST", body: JSON.stringify({ session_id: sessionId, level, answers }) }),

  getExamResult: (sessionId: string) => request<ExamResult>(`/exam/${sessionId}/result`),

  // Layer 4
  getReviewQueue: (jobId: string) =>
    request<ReviewQueue>(`/decisions/job/${jobId}/queue`),

  getDossier: (candidateId: string, jobId: string) =>
    request<CandidateDossier>(`/decisions/candidate/${candidateId}/dossier?job_id=${jobId}`),

  submitReview: (data: ReviewAction) =>
    request<{ status: string; message: string }>("/decisions/review", { method: "POST", body: JSON.stringify(data) }),

  getAuditTrail: (candidateId: string) =>
    request<AuditEntry[]>(`/decisions/candidate/${candidateId}/audit`),

  getAllAuditLogs: () =>
    request<AuditEntry[]>("/decisions/audit"),

  getActivityFeed: (limit = 30) =>
    request<ActivityEvent[]>(`/activity/feed?limit=${limit}`),
};

// ─── Types ───────────────────────────────────────────────────

export interface CandidateScore {
  candidate_id: string;
  job_id: string;
  name: string;
  email: string;
  final_score: number | null;
  skill_match_score: number | null;
  experience_depth_score: number | null;
  project_quality_score: number | null;
  github_activity_score: number | null;
  domain_alignment_score: number | null;
  communication_score: number | null;
  decision: string | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  skills_matched: string[] | null;
  skills_missing: string[] | null;
  red_flags: string[] | null;
  ai_reasoning: string | null;
  confidence: number | null;
}

export interface ExamQuestion {
  question_id: string;
  level: number;
  question_type: string;
  question_text: string;
  options: string[] | null;
  time_limit_minutes: number;
}

export interface LevelResult {
  session_id: string;
  level: number;
  score: number;
  cutoff: number;
  passed: boolean;
  can_proceed: boolean;
  message: string;
}

export interface ExamResult {
  candidate_id: string;
  job_id: string;
  session_id: string;
  exam_completed: boolean;
  highest_level_reached: number;
  final_exam_score: number;
  level_results: Record<string, unknown>;
  scores_breakdown: Record<string, number>;
  skill_performance_map: Record<string, number>;
  hire_recommendation: string;
  ai_evaluation_summary: string;
  strengths: string[];
  weaknesses: string[];
  confidence: number;
}

export interface ReviewQueue {
  job_id: string;
  role_title: string;
  total_candidates: number;
  pending_review: number;
  approved: number;
  rejected: number;
  candidates: CandidateDossier[];
}

export interface CandidateDossier {
  candidate_id: string;
  job_id: string;
  name: string;
  email: string;
  layer2_summary: {
    final_score: number | null;
    decision: string | null;
    strengths: string[];
    weaknesses: string[];
    skills_matched: string[];
    skills_missing: string[];
    ai_reasoning: string | null;
    confidence: number | null;
    score_breakdown: Record<string, number | null> | null;
  } | null;
  layer3_summary: {
    final_exam_score: number | null;
    highest_level_reached: number | null;
    hire_recommendation: string | null;
    skill_performance_map: Record<string, number>;
    ai_evaluation_summary: string | null;
    level_results: Record<string, { score: number | null; passed: boolean | null; cutoff?: number }>;
  } | null;
  combined_recommendation: string | null;
  combined_confidence: number | null;
  review_status: string;
  interview_status: string | null;
  interview_email_sent: boolean | null;
}

export interface ReviewAction {
  candidate_id: string;
  job_id: string;
  action: "approve" | "reject" | "override" | "escalate";
  reviewer_role: string;
  reviewer_user_id?: string;
  notes?: string;
  override_type?: string;
  override_justification?: string;
}

export interface AuditEntry {
  id: string;
  event_type: string;
  candidate_id: string;
  job_id: string;
  actor_role: string | null;
  event_data: Record<string, unknown>;
  created_at: string | null;
}


export interface InterviewItem {
  interview_id: string;
  job_id: string;
  role_title: string;
  company_name: string;
  status: string;
  candidates: InterviewCandidateItem[];
  total_candidates: number;
  created_at: string | null;
}

export interface InterviewCandidateItem {
  candidate_id: string;
  name: string;
  email: string;
  status: string;
  email_sent: boolean;
  webhook_status: number | null;
  final_score: number | null;
  invited_at: string | null;
  session_id: string | null;
}

export interface ActivityEvent {
  id: string;
  event: string;
  stage: string;
  message: string;
  metadata: Record<string, unknown> | null;
  created_at: string | null;
}