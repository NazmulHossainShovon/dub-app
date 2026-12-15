import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';

interface S3DubRequest {
  s3Url: string;
  targetLanguage?: string;
  voiceGender?: string;
}

export type DubJobStatus = 'queued' | 'running' | 'done' | 'failed' | 'cancelled';

export interface DubJob {
  id: string;
  status: DubJobStatus;
  // Cancel was asked for while it ran; the server stops it within a few seconds
  cancelRequested?: boolean;
  targetLanguage: string;
  voiceGender: string;
  resultUrl?: string;
  error?: string;
  createdAt: string;
  finishedAt?: string;
  expiresAt?: string;
}

interface DubJobResponse {
  success: boolean;
  job: DubJob;
  secondsLeft?: number;
}

export const isFinished = (job?: DubJob) =>
  job?.status === 'done' || job?.status === 'failed' || job?.status === 'cancelled';

/** Saves a dub job; the backend runs it in the background */
export const useProcessS3Url = () => {
  return useMutation<DubJobResponse, Error, S3DubRequest>({
    mutationFn: async (data: S3DubRequest) => {
      const response = await apiClient.post<DubJobResponse>('/api/dub/s3', data);
      return response.data;
    },
  });
};

/** One dub job, asked for again every few seconds until it has finished */
export const useDubJob = (jobId?: string) => {
  return useQuery<DubJobResponse>({
    queryKey: ['dub-job', jobId],
    queryFn: async () => {
      const response = await apiClient.get<DubJobResponse>(
        `/api/dub/jobs/${jobId}`
      );
      return response.data;
    },
    enabled: !!jobId,
    refetchInterval: query => (isFinished(query.state.data?.job) ? false : 4000),
  });
};

interface RecentDubsResponse {
  jobs: DubJob[];
  secondsLeft: number;
}

/**
 * The user's most recent dub jobs, with their balance.
 * Asked for again every few seconds while any of them is unfinished,
 * so a dub started before a page reload still updates.
 */
export const useRecentDubs = () => {
  return useQuery<RecentDubsResponse>({
    queryKey: ['dub-jobs'],
    queryFn: async () => {
      const response = await apiClient.get<RecentDubsResponse>('/api/dub/jobs');
      return response.data;
    },
    refetchInterval: query =>
      query.state.data?.jobs.some(job => !isFinished(job)) ? 5000 : false,
  });
};

/** Cancels a waiting or running dub */
export const useCancelDub = () => {
  const queryClient = useQueryClient();
  return useMutation<DubJobResponse, Error, string>({
    mutationFn: async (jobId: string) => {
      const response = await apiClient.post<DubJobResponse>(`/api/dub/jobs/${jobId}/cancel`);
      return response.data;
    },
    onSettled: (_data, _error, jobId) => {
      queryClient.invalidateQueries({ queryKey: ['dub-jobs'] });
      queryClient.invalidateQueries({ queryKey: ['dub-job', jobId] });
    },
  });
};
