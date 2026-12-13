import apiClient from '@/lib/api-client';

// Video type from the file extension, for files the browser gives no type (often MKV, FLV...)
const VIDEO_TYPES: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
  webm: 'video/webm',
  avi: 'video/x-msvideo',
  wmv: 'video/x-ms-wmv',
  flv: 'video/x-flv',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  '3gp': 'video/3gpp',
  '3g2': 'video/3gpp2',
};

/** The file's type, or one guessed from its extension; '' if unknown */
export const fileContentType = (file: File): string =>
  file.type || VIDEO_TYPES[file.name.split('.').pop()?.toLowerCase() ?? ''] || '';

// Video duration in seconds, or undefined if the browser can't read this format.
// That's fine: the server measures the real duration before charging.
const getVideoDuration = (file: File): Promise<number | undefined> => {
  return new Promise(resolve => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    const done = (duration?: number) => {
      URL.revokeObjectURL(url);
      resolve(duration !== undefined && Number.isFinite(duration) ? duration : undefined);
    };
    video.preload = 'metadata';
    video.onloadedmetadata = () => done(video.duration);
    video.onerror = () => done();
    // Some formats never fire either event
    setTimeout(() => done(), 5000);
    video.src = url;
  });
};

export type UploadResult = {
  imageUrl: string;
  secondsLeft?: number;
};

export const uploadToS3 = async (
  file: File, 
  userName: string, 
  onProgress?: (progress: number) => void
): Promise<UploadResult> => {
  const contentType = fileContentType(file);
  const isVideo = contentType.startsWith('video/');
  const videoDuration = isVideo ? await getVideoDuration(file) : undefined;

  // Videos send their size: the upload link only accepts a file of exactly that size
  let url = `/api/s3/signed-url?contentType=${encodeURIComponent(contentType)}&userName=${encodeURIComponent(userName)}`;
  if (isVideo) url += `&fileSize=${file.size}`;
  if (videoDuration !== undefined) {
    url += `&videoDuration=${Math.round(videoDuration)}`;
  }
  
  try {
    const response = await apiClient.get(url);
    const { uploadUrl, imageUrl, secondsLeft } = response.data;

    // Upload file to S3 with progress tracking
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      
      // Track upload progress
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable && onProgress) {
          const progress = Math.round((event.loaded / event.total) * 100);
          onProgress(progress);
        }
      });
      
      // Handle upload completion
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      });
      
      // Handle upload errors
      xhr.addEventListener('error', () => {
        reject(new Error('Upload failed'));
      });
      
      // Handle upload abort
      xhr.addEventListener('abort', () => {
        reject(new Error('Upload aborted'));
      });
      
      // Start the upload
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', contentType);
      xhr.send(file);
    });

    return { imageUrl, secondsLeft };
  } catch (error: any) {
    // Re-throw the error with additional context
    throw error;
  }
};
