import api from './api';
import type { ApiResponse, GeneratedTailoredCv, TiptapDocument } from './types';

export function generateTailoredCv(cvId: string, jobApplicationId: string) {
  return api.post<ApiResponse<{ cvVersion: GeneratedTailoredCv }>>(
    `/api/cv/${encodeURIComponent(cvId)}/tailor`,
    { jobApplicationId },
  );
}

export function updateTailoredCv(id: string, content: TiptapDocument) {
  return api.put<ApiResponse<{ cvVersion: GeneratedTailoredCv & { content: TiptapDocument } }>>(
    `/api/cv/tailored/${encodeURIComponent(id)}`,
    { content },
  );
}
