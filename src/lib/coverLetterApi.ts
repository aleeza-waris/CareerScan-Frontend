import api from './api';
import type { ApiResponse, CoverLetter } from './types';

export function listCoverLetters() {
  return api.get<ApiResponse<{ coverLetters: CoverLetter[] }>>('/api/cover-letters');
}

export function generateCoverLetter(jobApplicationId: string) {
  return api.post<ApiResponse<{ coverLetter: CoverLetter & { content: string } }>>(
    '/api/cover-letters',
    { jobApplicationId },
  );
}

export function getCoverLetterById(id: string) {
  return api.get<ApiResponse<{ coverLetter: CoverLetter & { content: string } }>>(
    `/api/cover-letters/${encodeURIComponent(id)}`,
  );
}

export function downloadCoverLetter(id: string, format: 'pdf' | 'docx') {
  return api.get<Blob>(`/api/cover-letters/${encodeURIComponent(id)}/${format}`, {
    responseType: 'blob',
  });
}

export function updateCoverLetter(id: string, content: string) {
  return api.put<ApiResponse<{ coverLetter: CoverLetter & { content: string } }>>(
    `/api/cover-letters/${encodeURIComponent(id)}`,
    { content },
  );
}

export function deleteCoverLetter(id: string) {
  return api.delete<void>(`/api/cover-letters/${encodeURIComponent(id)}`);
}
