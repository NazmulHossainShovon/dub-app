'use client';

import React, { useState, useRef, useContext, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queueText, useDubJob, useProcessS3Url } from '@/hooks/dubHooks';
import { fileContentType, uploadToS3 } from 'utils/uploadToS3';
import { isGenderSupportedForLanguage } from '@/lib/voice-mapping';
import { Store } from '@/lib/store';
import UploadSection from './UploadSection';
import ProgressSection from './ProgressSection';
import ActionButtons from './ActionButtons';
import LanguageVoiceSelection from './LanguageVoiceSelection';
import SuccessMessage from './SuccessMessage';
import ErrorMessage from './ErrorMessage';
import RecentDubs, { CancelDubButton } from './RecentDubs';
import { useToast } from '@/hooks/use-toast';

const Dub = () => {
  const { state, dispatch } = useContext(Store);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [s3Url, setS3Url] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [selectedGender, setSelectedGender] = useState<'male' | 'female'>(
    'female'
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const dubMutation = useProcessS3Url();
  // The saved dub job, polled until it's done or failed
  const [jobId, setJobId] = useState<string>();
  const jobQuery = useDubJob(jobId);
  const job = jobQuery.data?.job;
  const jobDone = job?.status === 'done';
  // A cancelled dub ends like a failed one: the form comes back with the reason
  const jobFailed = job?.status === 'failed' || job?.status === 'cancelled';
  const isWorking =
    dubMutation.isPending ||
    (!!jobId && !jobDone && !jobFailed && !jobQuery.isError);
  // The form hides while dubbing and after success; after an error it comes back to retry
  const processingStarted = isWorking || jobDone;

  const updateSecondsLeft = (secondsLeft?: number) => {
    if (secondsLeft === undefined) return;
    dispatch({
      type: 'sign-in',
      payload: { ...state.userInfo, secondsLeft },
    });
  };

  const startProcessing = (data: {
    s3Url: string;
    targetLanguage?: string;
    voiceGender?: string;
  }) => {
    setJobId(undefined);
    dubMutation.mutate(data, {
      onSuccess: result => {
        setJobId(result.job.id);
        queryClient.invalidateQueries({ queryKey: ['dub-jobs'] });
      },
      onError: (err: any) =>
        updateSecondsLeft(err?.response?.data?.secondsLeft),
    });
  };

  // When the job finishes: show the new balance and refresh the recent dubs list
  useEffect(() => {
    if (!jobDone && !jobFailed) return;
    updateSecondsLeft(jobQuery.data?.secondsLeft);
    queryClient.invalidateQueries({ queryKey: ['dub-jobs'] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobDone, jobFailed]);

  const dubErrorMessage = (err: any): string =>
    err?.response?.data?.message ||
    (err?.code === 'ERR_NETWORK'
      ? 'Could not reach the server. Check your connection and try again.'
      : err?.message) ||
    'An error occurred while processing the video';

  const errorMessage = dubMutation.isError
    ? dubErrorMessage(dubMutation.error)
    : jobFailed
      ? job?.error || 'An error occurred while processing the video'
      : jobQuery.isError
        ? 'Could not check on your dub. See Recent dubs below for its status.'
        : '';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type (guessed from the extension when the browser gives none)
    if (!fileContentType(file).startsWith('video/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please select a video file (MP4, AVI, MOV, MKV, etc.)',
        variant: 'destructive',
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    setUploadedFileName(file.name);

    try {
      // Upload to S3 with progress tracking
      const { imageUrl, secondsLeft } = await uploadToS3(
        file,
        'user',
        progress => setUploadProgress(progress)
      );

      setS3Url(imageUrl);

      // Update user's secondsLeft in the global store if available
      updateSecondsLeft(secondsLeft);

      // Don't automatically process the video - user will click the "Start Processing" button
    } catch (err: any) {
      console.error('Upload failed:', err);
      // Show error message in toast
      let errorMessage = 'Upload failed';
      if (err.response && err.response.data && err.response.data.message) {
        errorMessage = err.response.data.message;
      } else if (err.message) {
        errorMessage = err.message;
      }
      toast({
        title: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleReset = () => {
    setS3Url('');
    setUploadedFileName('');
    setUploadProgress(0);
    setSelectedLanguage('en');
    setSelectedGender('female');
    dubMutation.reset();
    setJobId(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Handle language change and update gender if not supported
  const handleLanguageChange = (languageCode: string) => {
    setSelectedLanguage(languageCode);

    // If current gender is not supported for the new language, switch to supported one
    if (!isGenderSupportedForLanguage(languageCode, selectedGender)) {
      const supportedGender = isGenderSupportedForLanguage(
        languageCode,
        'female'
      )
        ? 'female'
        : 'male';
      setSelectedGender(supportedGender);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-2xl bg-white rounded-lg shadow-md p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4 text-center">
          Upload Video
        </h1>

        {/* Conditionally show form sections or processing message */}
        {!processingStarted ? (
          <>
            <LanguageVoiceSelection
              selectedLanguage={selectedLanguage}
              selectedGender={selectedGender}
              isUploading={isUploading}
              isPending={false}
              handleLanguageChange={handleLanguageChange}
              setSelectedGender={setSelectedGender}
            />

            {/* Upload section */}
            <div className="flex flex-col mb-6 space-y-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="video/*"
                className="hidden"
                disabled={isUploading}
              />

              <UploadSection
                isUploading={isUploading}
                isPending={false}
                handleFileUpload={handleFileUpload}
              />

              <ProgressSection
                isUploading={isUploading}
                uploadProgress={uploadProgress}
                uploadedFileName={uploadedFileName}
              />
            </div>
          </>
        ) : jobDone ? (
          <>
            <SuccessMessage
              mergedVideoUrl={job?.resultUrl ?? ''}
              handleDownload={() => window.open(job?.resultUrl, '_blank')}
            />
            {job?.expiresAt && (
              <p className="mb-4 text-sm text-gray-500">
                The download link works until{' '}
                {new Date(job.expiresAt).toLocaleDateString()}.
              </p>
            )}
          </>
        ) : (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <p className="text-blue-800">
              {job?.cancelRequested
                ? 'Cancelling your dub…'
                : job?.status === 'queued'
                  ? `Your video is waiting to be dubbed${queueText(job) ? ` (${queueText(job)})` : ''}.`
                  : 'Dubbing your video. This usually takes 1 to 3 minutes.'}{' '}
              {!job?.cancelRequested &&
                'You can leave this page: we will also email you the download link, and it will be under Recent dubs.'}
            </p>
            {job && (
              <p className="mt-2 text-sm">
                <CancelDubButton job={job} />
              </p>
            )}
          </div>
        )}
        {errorMessage && <ErrorMessage error={{ message: errorMessage }} />}
        <ActionButtons
          handleReset={handleReset}
          s3Url={s3Url}
          processS3Url={startProcessing}
          selectedLanguage={selectedLanguage}
          selectedGender={selectedGender}
          processingStarted={processingStarted}
        />
      </div>
      <RecentDubs />
    </div>
  );
};

export default Dub;
