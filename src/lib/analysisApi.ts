import api from './api';
import type { Analysis, ApiResponse, CreateAnalysisPayload } from './types';

export function createAnalysis(payload: CreateAnalysisPayload) {
  return api.post<ApiResponse<{ analysis: Analysis }>>('/api/analysis', payload);
}

export function listAnalyses() {
  return api.get<ApiResponse<{ analyses: Analysis[] }>>('/api/analysis');
}

export function getAnalysis(id: string) {
  return api.get<ApiResponse<{ analysis: Analysis }>>(`/api/analysis/${encodeURIComponent(id)}`);
}
