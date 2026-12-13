import React from 'react';
import { DubJob, useRecentDubs } from '@/hooks/dubHooks';
import { POPULAR_LANGUAGES } from '@/lib/voice-mapping';

const languageName = (code: string) =>
  POPULAR_LANGUAGES.find(l => l.code === code)?.name ?? code;

const StatusText = ({ job }: { job: DubJob }) => {
  if (job.status === 'queued') return <span className="text-gray-500">Waiting in line</span>;
  if (job.status === 'running') return <span className="text-blue-600">Dubbing…</span>;
  if (job.status === 'failed')
    return <span className="text-red-600">{job.error || 'Failed'}</span>;

  const expired = job.expiresAt && new Date(job.expiresAt) < new Date();
  if (expired || !job.resultUrl) return <span className="text-gray-500">Link expired</span>;
  return (
    <a
      href={job.resultUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="text-blue-600 hover:underline"
    >
      Download
      {job.expiresAt &&
        ` (until ${new Date(job.expiresAt).toLocaleDateString()})`}
    </a>
  );
};

/** The user's last dubs, so a result isn't lost when the tab is closed */
const RecentDubs = () => {
  const { data: jobs } = useRecentDubs();
  if (!jobs || jobs.length === 0) return null;

  return (
    <div className="w-full max-w-2xl bg-white rounded-lg shadow-md p-6 mt-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-3">Recent dubs</h2>
      <ul className="divide-y divide-gray-100">
        {jobs.map(job => (
          <li key={job.id} className="py-2 flex justify-between gap-4 text-sm">
            <span className="text-gray-700 shrink-0">
              {new Date(job.createdAt).toLocaleString()} ·{' '}
              {languageName(job.targetLanguage)}, {job.voiceGender}
            </span>
            <span className="text-right">
              <StatusText job={job} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RecentDubs;
