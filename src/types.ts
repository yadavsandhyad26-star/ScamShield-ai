export type RiskCategory = 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
export type ConfidenceLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type FlagSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type FlagCategory =
  | 'PAYMENT_RISK'
  | 'IDENTITY_RISK'
  | 'COMMUNICATION_RISK'
  | 'JOB_AUTHENTICITY_RISK'
  | 'DATA_PRIVACY_RISK'
  | 'LINK_RISK';

export type AnalysisType =
  | 'AUTOMATIC'
  | 'INTERNSHIP_SCAM_CHECK'
  | 'JOB_OFFER_VERIFICATION'
  | 'RECRUITMENT_EMAIL_ANALYSIS'
  | 'PAYMENT_SCAM_DETECTION'
  | 'PHISHING_DETECTION';

export type InputMethod = 'TEXT' | 'DOCUMENT' | 'DETAILS';

export interface DetectedFlag {
  title: string;
  severity: FlagSeverity;
  evidence: string;
  why_suspicious: string;
  explanation: string;
  category: FlagCategory;
}

export interface CategoryBreakdown {
  payment_risk: number;
  identity_risk: number;
  communication_risk: number;
  job_authenticity_risk: number;
  data_privacy_risk: number;
  link_risk: number;
}

export interface VerificationNotes {
  extracted_from_message: string[];
  independently_checked: string[];
  could_not_be_verified: string[];
}

export interface JobDetailsInput {
  company_name?: string;
  recruiter_name?: string;
  recruiter_email?: string;
  website_url?: string;
  job_title?: string;
  job_location?: string;
  salary_or_stipend?: string;
  application_source?: string;
}

export interface AnalysisRecord {
  id: string;
  user_id: string | null;
  input_type: InputMethod;
  analysis_type: AnalysisType;
  company_name: string;
  job_title: string;
  recruiter_email: string;
  website_url: string;
  submitted_content: string;
  risk_score: number;
  risk_category: RiskCategory;
  confidence_level: ConfidenceLevel;
  ai_verdict: string;
  summary: string;
  most_important_warning: string;
  detected_flags: DetectedFlag[];
  positive_indicators: string[];
  category_breakdown: CategoryBreakdown;
  recommendations: string[];
  next_steps: string[];
  limitations: string[];
  verification_notes: VerificationNotes;
  share_id: string;
  created_at: string;
}

export interface SharedAnalysisPublic {
  share_id: string;
  analysis_type: AnalysisType;
  company_name: string;
  job_title: string;
  risk_score: number;
  risk_category: RiskCategory;
  confidence_level: ConfidenceLevel;
  ai_verdict: string;
  summary: string;
  most_important_warning: string;
  detected_flags: DetectedFlag[];
  positive_indicators: string[];
  category_breakdown: CategoryBreakdown;
  recommendations: string[];
  next_steps: string[];
  limitations: string[];
  created_at: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  email_verified: boolean;
  created_at: string;
}

export interface UserSettings {
  theme: 'light' | 'dark';
  notification_preferences: {
    high_risk_alerts: boolean;
    awareness_digest: boolean;
    report_updates: boolean;
  };
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface AwarenessArticle {
  id: string;
  slug: string;
  title: string;
  category: string;
  read_time: string;
  summary: string;
  content: string[];
  example_scam: string;
  warning_signs: string[];
  prevention_tips: string[];
  quiz: QuizQuestion;
  created_at: string;
}

export interface ScamReportPayload {
  company_name: string;
  job_title: string;
  website_url?: string;
  recruiter_contact?: string;
  scam_category: string;
  description: string;
  evidence?: string;
  is_anonymous: boolean;
  consent_accepted: boolean;
}
