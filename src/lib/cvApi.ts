import api from './api';
import type {
  ApiResponse,
  CvPreviewHtml,
  TailoredCvDetail,
  CvVersion,
  TailoredCv,
} from './types';

export function listCvs() {
  return api.get<ApiResponse<{ resumes: CvVersion[] }>>('/api/cv');
}

export function listArchivedCvs() {
  return api.get<ApiResponse<{ resumes: CvVersion[] }>>('/api/cv/archived');
}

export function listTailoredCvs() {
  return api.get<ApiResponse<{ tailoredCvs: TailoredCv[] }>>('/api/cv/tailored');
}

export function getCv(id: string) {
  return api.get<ApiResponse<{ resume: CvVersion }>>(`/api/cv/${encodeURIComponent(id)}`);
}

export function uploadCv(file: File, onProgress?: (percent: number) => void) {
  const data = new FormData();
  data.append('file', file);
  return api.post<ApiResponse<Omit<CvVersion, 'isArchived'>>>(
    '/api/cv/upload',
    data,
    {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
      },
    },
  );
}

export function createManualCv(payload: { title: string; content: string }) {
  return api.post<ApiResponse<CvVersion>>('/api/cv', payload);
}

export function streamCv(id: string) {
  return api.get<Blob>(`/api/cv/${encodeURIComponent(id)}/stream`, {
    responseType: 'blob',
  });
}

export function getDocxPreview(id: string) {
  return api.get<ApiResponse<CvPreviewHtml>>(`/api/cv/${encodeURIComponent(id)}/preview-html`);
}

export function updateCvText(id: string, extractedText: string) {
  return api.put<ApiResponse<{ id: string; extractedText: string }>>(
    `/api/cv/${encodeURIComponent(id)}`,
    { extractedText },
  );
}

export function archiveCv(id: string) {
  return api.patch<ApiResponse<{ id: string; isArchived: true; archivedAt: string }>>(
    `/api/cv/${encodeURIComponent(id)}/archive`,
  );
}

export function restoreCv(id: string) {
  return api.patch<ApiResponse<{ id: string; isArchived: false; archivedAt: null }>>(
    `/api/cv/${encodeURIComponent(id)}/restore`,
  );
}

export function deleteCv(id: string) {
  return api.delete<ApiResponse<never>>(`/api/cv/${encodeURIComponent(id)}`);
}

export function getTailoredCv(id: string) {
  return api.get<ApiResponse<{ cvVersion: TailoredCvDetail }>>(
    `/api/cv/tailored/${encodeURIComponent(id)}`,
  );
}

export function deleteTailoredCv(id: string) {
  return api.delete<void>(`/api/cv/tailored/${encodeURIComponent(id)}`);
}

export function downloadTailoredCv(id: string, format: 'pdf' | 'docx') {
  return api.get<Blob>(`/api/cv/tailored/${encodeURIComponent(id)}/${format}`, {
    responseType: 'blob',
  });
}
