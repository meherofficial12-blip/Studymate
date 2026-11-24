import {
  Conversation,
  CustomPersona,
  LibraryItem,
  ProjectItem,
  ScheduledTask,
  UserSettings,
} from './types';

export const APP_NAME = 'Sovix AI';

// Exact class + board so the AI follows the right syllabus
export const CLASS_OPTIONS: string[] = [
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11 Science',
  'Class 11 Commerce',
  'Class 11 Arts',
  'Class 12 Science',
  'Class 12 Commerce',
  'Class 12 Arts',
  'College / University',
  'JEE Main / Advanced',
  'NEET',
  'Other competitive exam (OPSC/SSC/UPSC)',
];

export const BOARD_OPTIONS: { value: string; label: string }[] = [
  { value: 'CBSE', label: 'CBSE / NCERT' },
  { value: 'ICSE / ISC', label: 'ICSE / ISC' },
  { value: 'BSE Odisha', label: 'BSE Odisha (Matric, Class 1-10)' },
  { value: 'CHSE Odisha', label: 'CHSE Odisha (+2)' },
  { value: 'West Bengal Board', label: 'West Bengal (WBBSE / WBCHSE)' },
  { value: 'Bihar Board', label: 'Bihar (BSEB)' },
  { value: 'Jharkhand Board', label: 'Jharkhand (JAC)' },
  { value: 'Uttar Pradesh Board', label: 'Uttar Pradesh (UP Board)' },
  { value: 'Maharashtra Board', label: 'Maharashtra (MSBSHSE)' },
  { value: 'Gujarat Board', label: 'Gujarat (GSEB)' },
  { value: 'Rajasthan Board', label: 'Rajasthan (RBSE)' },
  { value: 'Madhya Pradesh Board', label: 'Madhya Pradesh (MPBSE)' },
  { value: 'Chhattisgarh Board', label: 'Chhattisgarh (CGBSE)' },
  { value: 'Andhra Pradesh Board', label: 'Andhra Pradesh (BSEAP)' },
  { value: 'Telangana Board', label: 'Telangana (BSE / TSBIE)' },
  { value: 'Karnataka Board', label: 'Karnataka (KSEEB / PUC)' },
  { value: 'Tamil Nadu Board', label: 'Tamil Nadu (TN State Board)' },
  { value: 'Kerala Board', label: 'Kerala (SCERT / DHSE)' },
  { value: 'Assam Board', label: 'Assam (SEBA / AHSEC)' },
  { value: 'Punjab Board', label: 'Punjab (PSEB)' },
  { value: 'Haryana Board', label: 'Haryana (HBSE)' },
  { value: 'Himachal Board', label: 'Himachal (HPBOSE)' },
  { value: 'Uttarakhand Board', label: 'Uttarakhand (UBSE)' },
  { value: 'Jammu & Kashmir Board', label: 'Jammu & Kashmir (JKBOSE)' },
  { value: 'State Board', label: 'Other State Board' },
  { value: 'University / Competitive', label: 'University / Competitive exam' },
];

export const DEFAULT_SETTINGS: UserSettings = {
  userName: 'Student',
  userOccupation: 'Class 10',
  studentBoard: 'CBSE',
  answerStyle: 'step-by-step',
  theme: 'dark',
  language: 'en',
  voice: 'Sol',
  autoReadAloud: false,
  alwaysShowCode: false,
  showFollowUpSuggestions: true,
  customInstructionsEnabled: true,
  customInstructionsAboutUser: '',
  customInstructionsResponseStyle: '',
  memoryEnabled: true,
  memories: [
    'Prefers clear, step-by-step student-friendly explanations',
    'Communicates comfortably in English, Hindi, Odia, and Hinglish',
  ],
  improveModelForEveryone: true,
  notifyResponsesPush: true,
  notifyTasksPush: true,
  notifyTasksEmail: false,
  connectedGoogleDrive: false,
  connectedOneDrive: false,
  connectedGitHub: false,
  mfaEnabled: false,
};

export const MODEL_OPTIONS = [
  {
    id: '4o' as const,
    name: 'Sovix AI Fast',
    badge: 'Great for daily study',
    description: 'Fast multimodal helper for notes, homework, and quick concepts',
  },
  {
    id: 'o3-mini-high' as const,
    name: 'Sovix AI Think',
    badge: 'Deep Reasoning',
    description: 'Step-by-step reasoning for tough Math, Physics, and Coding problems',
  },
  {
    id: '4o-mini' as const,
    name: 'Sovix AI Lite',
    badge: 'Fastest',
    description: 'Quick summaries, flashcards, and instant definitions',
  },
];

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-math-science',
    name: 'Math & Science Notes',
    description: 'Step-by-step formulas, NCERT/board derivations, and solved numericals.',
    customInstructions:
      'Explain every problem step-by-step like a patient tutor, highlight key formulas, and verify final answers clearly.',
    color: '#4D6BFE',
    files: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
  },
  {
    id: 'proj-exam-prep',
    name: 'Exam Prep & Coding Lab',
    description: 'Revision summaries, mock MCQs, and computer science lab programs.',
    customInstructions:
      'Provide concise revision bullet points, exam-ready examples, and clean well-commented code when asked.',
    color: '#10A37F',
    files: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 36,
  },
];

export const INITIAL_SCHEDULED_TASKS: ScheduledTask[] = [
  {
    id: 'sched-1',
    title: 'Daily Study Revision',
    prompt: 'Give me 3 quick revision concepts and 3 practice questions to test my knowledge today.',
    frequency: 'daily',
    time: '19:00',
    active: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 24,
  },
  {
    id: 'sched-2',
    title: 'Weekly Mock Quiz',
    prompt: 'Create a short 5-question mixed practice quiz with step-by-step answer explanations.',
    frequency: 'weekly',
    time: '10:00',
    active: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
  },
];

export const INITIAL_LIBRARY_ITEMS: LibraryItem[] = [];

export const CUSTOM_PERSONAS: CustomPersona[] = [];

export const INITIAL_CONVERSATIONS: Conversation[] = [];
