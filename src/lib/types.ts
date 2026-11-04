import type { ComponentType } from 'react';

export interface User {
  id: string;
  email: string;
  name: string;
  isVerified: boolean;
  avatar?: string;
  profile?: UserProfile;
}

export interface UserProfile {
  skills: string[];
  education: unknown[];
  experience: unknown[];
}

export interface UpdateProfileData {
  name?: string;
  skills?: string[];
  education?: unknown[];
  experience?: unknown[];
}

export interface AuthTokens {
  token: string;
  user: User;
}

export type ApiResponse<T = never> =
  | { success: true; data?: T; message?: string }
  | { success: false; error: string };

export interface CvVersion {
  id: string;
  title: string;
  filename: string;
  format: 'pdf' | 'docx' | 'text';
  fileSize?: number;
  createdAt: string;
  isTailored?: boolean;
  isArchived?: boolean;
  archivedAt?: string | null;
  extractedText?: string;
  originalCvVersionId?: string;
  jobApplicationId?: string;
  tailoringAnalysisId?: string | null;
  tailoredAt?: string;
}

export interface CvPreviewHtml {
  html: string;
}

export interface CreateJobPayload {
  cvVersionId: string;
  jobTitle: string;
  company?: string;
  jobDescription: string;
}

export interface CreatedJob {
  id: string;
  cvVersionId: string;
  jobTitle: string;
  company: string;
  status: 'draft' | 'analyzed';
  createdAt: string;
}

export interface JobApplication {
  id: string;
  cvVersionId: string;
  jobTitle: string;
  company: string;
  jobDescription?: string;
  status: 'draft' | 'analyzed';
  isAnalyzing?: boolean;
  createdAt: string;
}

export interface Analysis {
  id: string;
  jobApplicationId: string;
  overallMatchScore: number;
  hardSkillsMatchScore: number | null;
  softSkillsMatchScore: number | null;
  experienceRelevanceScore: number;
  matchingKeywords: string[];
  missingKeywords: string[];
  executiveSummary: string;
  tailoredSummaries: string[];
  bulletOptimizations: Array<{
    originalBullet: string;
    improvedBullet: string;
    rationale: string;
  }>;
  createdAt: string;
}

export interface CreateAnalysisPayload {
  jobApplicationId: string;
}

export interface CoverLetter {
  id: string;
  jobApplicationId: string;
  content?: string;
  generatedFromAnalysisId: string | null;
  createdAt: string;
  updatedAt: string;
  job?: {
    id: string;
    jobTitle: string;
    company: string;
  } | null;
}

export type TiptapMark = { type: 'bold' | 'italic' };
export type TiptapTextNode = { type: 'text'; text: string; marks?: TiptapMark[] };
export type TiptapParagraph = { type: 'paragraph'; content?: TiptapTextNode[] };
export type TiptapHeading = {
  type: 'heading';
  attrs?: { level?: 1 | 2 | 3 | 4 | 5 | 6 };
  content?: TiptapTextNode[];
};
export type TiptapTextBlock = TiptapParagraph | TiptapHeading;
export type TiptapListItem = { type: 'listItem'; content: TiptapParagraph[] };
export type TiptapBulletList = { type: 'bulletList'; content: TiptapListItem[] };
export type TiptapOrderedList = {
  type: 'orderedList';
  attrs?: { start?: number; type?: '1' | 'a' | 'A' | 'i' | 'I' | null };
  content: TiptapListItem[];
};
export type TiptapListNode = TiptapBulletList | TiptapOrderedList;
export interface TiptapDocument {
  type: 'doc';
  content: Array<TiptapTextBlock | TiptapListNode>;
}

export interface TailoredCvDetail extends TailoredCv {
  content: TiptapDocument;
  job?: { id: string; jobTitle: string; company: string } | null;
}

export interface GeneratedTailoredCv {
  id: string;
  originalCvVersionId: string;
  jobApplicationId: string;
  isTailored: true;
  tailoredAt: string;
  title: string;
  format: 'pdf' | 'docx' | 'text';
}

export interface TailoredCv {
  id: string;
  originalCvVersionId: string;
  jobApplicationId: string;
  tailoringAnalysisId: string | null;
  title: string;
  format: string;
  fileSize: number;
  createdAt: string;
  tailoredAt: string;
}

export interface NavItem {
  title: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
}
