import { useMutation, useQuery } from '@tanstack/react-query';
import apiClient from '@/lib/api-client';

interface S3DubRequest {
  s3Url: string;
  targetLanguage?: string;
  voiceGender?: string;
}

export type DubJobStatus = 'queued' | 'running' | 'done' | 'failed';

export interface DubJob {
  id: string;
  status: DubJobStatus;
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

const isFinished = (job?: DubJob) =>
  job?.status === 'done' || job?.status === 'failed';

/** Saves a dub job; the backend runs it in the background */
export const useProcessS3Url = () => {
  return useMutation<DubJobResponse, Error, S3DubRequest>({
    mutationFn: async (data: S3DubRequest) => {
      const response = await apiClient.post<DubJobResponse>('/api/dub/s3', data);
      return response.data;
    },
  });
};

/** One dub job, asked for again every few seconds until it's done or failed */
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

/** The user's most recent dub jobs */
export const useRecentDubs = () => {
  return useQuery<DubJob[]>({
    queryKey: ['dub-jobs'],
    queryFn: async () => {
      const response = await apiClient.get<{ jobs: DubJob[] }>('/api/dub/jobs');
      return response.data.jobs;
    },
  });
};
