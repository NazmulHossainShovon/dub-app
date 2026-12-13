'use client';

import React, { useState, useRef, useContext } from 'react';
import { useProcessS3Url } from '@/hooks/dubHooks';
import { uploadToS3 } from 'utils/uploadToS3';
import { isGenderSupportedForLanguage } from '@/lib/voice-mapping';
import { Store } from '@/lib/store';
import UploadSection from './UploadSection';
import ProgressSection from './ProgressSection';
import ActionButtons from './ActionButtons';
import LanguageVoiceSelection from './LanguageVoiceSelection';
import SuccessMessage from './SuccessMessage';
import ErrorMessage from './ErrorMessage';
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
  const dubMutation = useProcessS3Url();
  // The form hides while dubbing and after success; after an error it comes back to retry
  const processingStarted = dubMutation.isPending || dubMutation.isSuccess;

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
    dubMutation.mutate(data, {
      onSuccess: result => updateSecondsLeft(result.secondsLeft),
      onError: (err: any) =>
        updateSecondsLeft(err?.response?.data?.secondsLeft),
    });
  };

  const dubErrorMessage = (err: any): string =>
    err?.response?.data?.message ||
    (err?.code === 'ERR_NETWORK'
      ? 'Could not reach the server. Check your connection and try again.'
      : err?.message) ||
    'An error occurred while processing the video';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = [
      'video/mp4',
      'video/mpeg',
      'video/quicktime',
      'video/x-msvideo',
      'video/x-matroska',
      'video/webm',
      'video/avi',
      'video/wmv',
      'video/mov',
      'video/flv',
      'video/3gp',
      'video/3g2',
    ];

    if (!allowedTypes.includes(file.type)) {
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
        ) : dubMutation.isSuccess ? (
          <SuccessMessage
            mergedVideoUrl={dubMutation.data?.mergedVideoS3Url ?? ''}
            handleDownload={() =>
              window.open(dubMutation.data?.mergedVideoS3Url, '_blank')
            }
          />
        ) : (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
            <p className="text-blue-800">
              Dubbing your video. This usually takes 1 to 3 minutes. You can
              leave this page: we will also email you the download link.
            </p>
          </div>
        )}
        {dubMutation.isError && (
          <ErrorMessage
            error={{ message: dubErrorMessage(dubMutation.error) }}
          />
        )}
        <ActionButtons
          handleReset={handleReset}
          s3Url={s3Url}
          processS3Url={startProcessing}
          selectedLanguage={selectedLanguage}
          selectedGender={selectedGender}
          processingStarted={processingStarted}
        />
      </div>
    </div>
  );
};

export default Dub;
