import api from './api';
import type { ApiResponse, CreateJobPayload, CreatedJob, JobApplication } from './types';

export function listJobs() {
  return api.get<ApiResponse<{ jobs: JobApplication[] }>>('/api/jobs');
}

export function getJob(id: string) {
  return api.get<ApiResponse<{ job: JobApplication }>>(`/api/jobs/${encodeURIComponent(id)}`);
}

export function createJob(payload: CreateJobPayload) {
  return api.post<ApiResponse<CreatedJob>>('/api/jobs', payload);
}

export function deleteJob(id: string) {
  return api.delete<ApiResponse<{ id: string }>>(`/api/jobs/${encodeURIComponent(id)}`);
}
