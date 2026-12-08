export type UserRole = 'WORKER' | 'EMPLOYER' | 'ADMIN';

export type LanguageCode = 'en' | 'hi' | 'te' | 'ta' | 'mr' | 'bn' | 'kn' | 'gu' | 'or' | 'pa' | 'ml' | 'as';

export interface User {
  id: string;
  phone: string;
  email?: string;
  role: UserRole;
  name?: string;
  profile_id?: string;
  preferred_language: LanguageCode;
  is_verified: boolean;
}

export interface WorkerProfile {
  id: string;
  user_id: string;
  full_name: string;
  photo_url?: string;
  bio?: string;
  village?: string;
  district?: string;
  state?: string;
  pincode?: string;
  preferred_work_location?: string;
  experience_years: number;
  daily_wage_expected: number;
  primary_trade?: string;
  id_proof_type: string;
  id_proof_status: string;
  availability_status: 'AVAILABLE' | 'AVAILABLE_FROM' | 'BUSY' | 'NOT_AVAILABLE';
  available_from_date?: string;
  languages?: string;
  previous_work_summary?: string;
  profile_completion_percentage: number;
  created_at: string;
}

export interface WorkerSkill {
  id: string;
  worker_id: string;
  skill_id: string;
  skill_name?: string;
  skill_category?: string;
  proficiency_level: string;
  years_experience: number;
  verified_status: string;
  custom_skill_name?: string;
}

export interface TrustScoreBreakdownItem {
  weight_pct: number;
  score: number;
  max: number;
  status: string;
  detail: string;
}

export interface TrustScore {
  id: string;
  worker_id: string;
  overall_score: number;
  assessment_score: number;
  evidence_score: number;
  work_history_score: number;
  peer_score: number;
  rating_score: number;
  profile_completion_score: number;
  badge_level: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  confidence_level: number;
  breakdown_json: Record<string, TrustScoreBreakdownItem>;
  strengths_json: string[];
  missing_evidence_json: string[];
  improvement_recommendations_json: string[];
  last_calculated_at: string;
}

export interface TrustCard {
  worker_name: string;
  worker_id: string;
  primary_skills: string[];
  experience_years: number;
  village_district: string;
  state: string;
  verification_status: string;
  trust_score: number;
  badge_level: string;
  completed_jobs_count: number;
  average_rating: number;
  knowledge_verified: boolean;
  documents_verified_count: number;
  peer_references_count: number;
  work_history_verified_count: number;
  member_since: string;
  simulation_notice: string;
}

export interface EvidenceItem {
  id: string;
  worker_id: string;
  skill_id?: string;
  type: string;
  title: string;
  description?: string;
  file_url: string;
  file_type: string;
  file_size_bytes: number;
  status: 'PENDING' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED' | 'REQUIRES_REVIEW';
  ai_flagged_for_review: boolean;
  ai_anomaly_note?: string;
  submitted_at: string;
  reviewed_at?: string;
  reviewer?: string;
  review_comment?: string;
}

export interface PeerReference {
  id: string;
  worker_id: string;
  referee_name: string;
  referee_phone: string;
  referee_relation: string;
  referee_village?: string;
  skill_endorsed: string;
  rating: number;
  comment?: string;
  status: 'REQUESTED' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED';
  is_verified: boolean;
  created_at: string;
}

export interface WorkHistoryItem {
  id: string;
  worker_id: string;
  project_title: string;
  employer_name: string;
  employer_contact?: string;
  skill_used: string;
  location?: string;
  duration: string;
  payment_received: number;
  rating_score: number;
  completion_date: string;
  verified: boolean;
  verification_source: string;
}

export interface Job {
  id: string;
  employer_id: string;
  employer_name?: string;
  title: string;
  description: string;
  trade_category: string;
  required_skills: string[];
  location_village?: string;
  location_district: string;
  location_state: string;
  wage_amount: number;
  wage_type: string;
  vacancies: number;
  duration_days: number;
  start_date: string;
  status: string;
  escrow_funded: boolean;
  escrow_amount: number;
  recommended_wage_min?: number;
  recommended_wage_max?: number;
  is_below_benchmark?: boolean;
  ai_match_score?: number;
  ai_match_reasons?: string[];
  created_at: string;
}

export interface JobApplication {
  id: string;
  job_id: string;
  worker_id: string;
  job_title?: string;
  employer_name?: string;
  proposed_wage?: number;
  cover_note?: string;
  status: string;
  ai_match_score: number;
  ai_match_reasons: string[];
  created_at: string;
}

export interface Agreement {
  id: string;
  job_id: string;
  job_title?: string;
  worker_id: string;
  worker_name?: string;
  employer_id: string;
  employer_name?: string;
  agreed_wage: number;
  wage_type: string;
  start_date: string;
  expected_end_date?: string;
  terms_text: string;
  terms_audio_url?: string;
  worker_signed: boolean;
  employer_signed: boolean;
  worker_signed_at?: string;
  employer_signed_at?: string;
  status: string;
  escrow_amount: number;
  escrow_status: string;
  created_at: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  entity_type?: string;
  entity_id?: string;
  is_read: boolean;
  action_url?: string;
  created_at: string;
}

export interface AssessmentQuestion {
  id: string;
  assessment_id: string;
  skill: string;
  language: string;
  difficulty: string;
  question_text: string;
  question_audio_url?: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  expected_concepts: string[];
}
