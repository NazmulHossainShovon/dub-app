# AI Video Dubbing Application

A comprehensive full-stack AI video dubbing web application that enables users to upload videos and receive professionally dubbed content in multiple languages with intelligent voice selection.

## 🚀 Key Features & Technical Achievements

### Core Application Development

- **Architected and developed a full-stack AI video dubbing web application** using Next.js 14, TypeScript, and Tailwind CSS, enabling users to upload videos and receive professionally dubbed content in multiple languages

- **Engineered a responsive video upload system** with real-time progress tracking, file validation, and S3 integration, supporting 12+ video formats (MP4, AVI, MOV, MKV, etc.) with drag-and-drop functionality

- **Built an intelligent language and voice selection interface** supporting 20+ languages with dynamic gender-based voice options, implementing conditional UI logic based on AWS Polly voice availability

- **Designed and implemented a multi-step user workflow** from video upload through AI processing to email delivery, with clear progress indicators and state management using React Context API

### Advanced UI/UX Features

- **Created a modern landing page with conversion-focused design** featuring hero sections, feature showcases, and step-by-step process explanations to drive user engagement

- **Developed a comprehensive pricing page** with FAQ sections and transparent billing model, implementing checkout integration for seamless payment processing

- **Built protected routing and authentication flow** ensuring secure access to premium features while providing 20 seconds of free trial content for new users

- **Implemented real-time upload progress tracking** with visual feedback, error handling, and file validation to enhance user experience during large video uploads

### Technical Implementation

- **Integrated complex voice mapping system** with AWS Polly voices, implementing dynamic UI updates based on language-gender combinations and voice availability constraints

- **Developed custom React hooks** for API communication, including video processing status tracking and asynchronous S3 upload handling with progress callbacks

- **Built responsive component architecture** with modular design patterns, separating concerns across upload, processing, selection, and navigation components for maintainability

- **Implemented comprehensive error handling and user feedback systems** with toast notifications, validation messages, and graceful failure recovery throughout the application flow

### Business Impact & Scale

- **Delivered a production-ready SaaS application** capable of processing user-uploaded videos through AI transcription, translation, and voice synthesis pipeline

- **Reduced video dubbing workflow from hours to minutes** by automating transcription, translation, and voice generation processes with AI-powered backend services

## 🛠️ Tech Stack

### Frontend

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type-safe development
- **Tailwind CSS** - Utility-first CSS framework
- **React Context API** - State management
- **Custom Hooks** - Reusable API communication logic

### Backend Integration

- **AWS S3** - Video file storage and management
- **AWS Polly** - Text-to-speech voice synthesis
- **AI Processing Pipeline** - Transcription and translation services
- **Email Delivery** - Automated result notification system

### Key Libraries & Tools

- **File Upload** - Multi-format video support with validation
- **Progress Tracking** - Real-time upload and processing status
- **Authentication** - Protected routes and user management
- **Payment Integration** - Checkout and billing system

## � Dub Video Processing Flow

The `/api/dub/s3` endpoint handles video dubbing by processing an uploaded S3 video URL. Below is the step-by-step code flow implemented in the backend:

**Route Definition (dubRouter.ts):**

Defines a POST route at `/s3` with authentication middleware (`isAuth`) and the controller handler (`processS3Url`).

**Authentication Check (utils.ts - isAuth middleware):**

Verifies the JWT token from request headers.
Decodes the token to extract user ID, name, and email.
Attaches user info to `req.user` for downstream use.

**Controller Handler (dubController.ts - processS3Url):**

Extracts `s3Url`, `targetLanguage` (default: 'en'), and `voiceGender` (default: 'female') from request body.
Validates user authentication and checks if `secondsLeft > 0` (throws 403 if insufficient).
Calls validation and processing helpers.

**S3 URL Validation (dubProcessingHelpers.ts - validateS3Url):**

Ensures `s3Url` is provided; throws error if missing.

**Video Processing (dubProcessingHelpers.ts - processVideo):**

Invokes `processS3Video` from `dubService.ts` to remove audio via AWS Lambda.
Extracts S3 bucket and key from URL.
Calls `invokeAudioRemovalLambda` to process the video asynchronously.

**Transcription (dubProcessingHelpers.ts - transcribeVideo):**

Calls `processVideoTranscription` from `dubService.ts`.
Uses AssemblyAI to transcribe the video, detect pauses, and save word timing data.
Translates transcription to target language using AWS Translate.
Generates dubbed audio via AWS Polly based on selected voice (from `voiceMapping.ts`).

**Audio Generation (audioHelpers.ts - createAudioFromTranslatedText):**

Reads translated text file.
Synthesizes speech with Polly, uploads audio stream to S3.
Returns S3 URL of generated audio file.

**Video-Audio Merging (dubProcessingHelpers.ts - mergeVideoAndAudioFiles):**

Calls `mergeVideoAndAudio` from `audioHelpers.ts`.
Invokes `invokeVideoMergeLambda` to merge processed video and dubbed audio via AWS Lambda.
Returns merged video S3 URL.

**Cleanup (dubProcessingHelpers.ts):**

Deletes local downloads folder (`deleteDownloadsFolder`).
Deletes original uploaded S3 object (`deleteS3Object`).

**Notification (dubController.ts):**

Sends email with merged video download link using `sendMergedVideoEmail` (via AhaSend API).

**Response (dubController.ts):**

Returns JSON with `success: true` and `mergedVideoS3Url`.

**Error Handling:** Catches and logs errors at each step, responding with appropriate HTTP status codes (e.g., 400 for validation, 403 for insufficient credits, 500 for server errors). Uses `handleS3ProcessingError` for consistent error responses.

## �📂 Project Structure

```
nextapp/app/dub/
├── layout.tsx                 # Dub app layout wrapper
├── page.tsx                   # Main dub application page
├── account/                   # User account management
├── dub-app/                   # Core dubbing interface
├── pricing/                   # Pricing and billing
└── README.md                  # This file

nextapp/components/dub/
├── Dub.tsx                    # Main dub component
├── ActionButtons.tsx          # Action controls
├── DubNav.tsx                 # Navigation component
├── LanguageVoiceSelection.tsx # Language/voice picker
├── ProgressSection.tsx        # Upload progress display
├── UploadSection.tsx          # File upload interface
├── DownloadButton.tsx         # Result download
├── ErrorMessage.tsx           # Error handling
└── SuccessMessage.tsx         # Success feedback

nextapp/components/dub-landing/
├── HeroSection.tsx            # Landing page hero
├── FeaturesSection.tsx        # Feature highlights
├── HowItWorksSection.tsx      # Process explanation
└── CallToActionSection.tsx    # Conversion elements
```

## 🎯 Key Features

### Video Upload & Processing

- Support for 12+ video formats (MP4, AVI, MOV, MKV, WEBM, etc.)
- Drag-and-drop file upload with progress tracking
- Real-time validation and error handling
- S3 integration for secure file storage

### AI-Powered Dubbing

- Automatic transcription of video content
- Multi-language translation capabilities
- AI voice synthesis with AWS Polly
- Gender-based voice selection options

### Language Support

- 20+ supported languages for dubbing
- Dynamic voice options based on language selection
- Intelligent voice mapping system
- Gender-specific voice availability

### User Experience

- Intuitive multi-step workflow
- Real-time progress indicators
- Email delivery of processed videos
- Free trial (20 seconds) for new users
- Premium subscription model

### Technical Features

- Responsive design for all devices
- Protected routing and authentication
- Comprehensive error handling
- Toast notifications for user feedback
- State management with React Context
- Custom hooks for API communication

## 🚀 Getting Started

1. Navigate to the dub application: `/dub`
2. Upload your video file using the drag-and-drop interface
3. Select target language and preferred voice gender
4. Submit for AI processing
5. Receive your dubbed video via email

## 💼 Business Value

This application transforms the traditional video dubbing process by:

- **Reducing processing time** from hours to minutes
- **Automating complex workflows** through AI integration
- **Providing multi-language support** for global content creation
- **Offering accessible pricing** with free trial options
- **Delivering professional quality** voice dubbing at scale

## 🔧 Development Highlights

### Performance Optimizations

- Efficient file upload with progress tracking
- Optimized component rendering with React best practices
- Responsive design for seamless cross-device experience

### Code Quality

- TypeScript implementation for type safety
- Modular component architecture
- Custom hook patterns for reusable logic
- Comprehensive error boundary implementation

### User-Centered Design

- Intuitive user interface with clear visual feedback
- Accessibility considerations throughout the application
- Mobile-responsive design patterns
- Progressive enhancement for better user experience

---

_This application represents a comprehensive full-stack development project showcasing modern web development practices, AI integration, and user-centered design principles._
