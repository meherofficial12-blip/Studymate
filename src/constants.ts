import {
  Conversation,
  CustomPersona,
  LibraryItem,
  ProjectItem,
  ScheduledTask,
  UserSettings,
} from './types';

export const APP_NAME = 'StudyMate';

export const DEFAULT_SETTINGS: UserSettings = {
  userName: 'Student',
  userOccupation: 'Class 11–12 / +2',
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
    name: 'StudyMate Fast',
    badge: 'Great for daily study',
    description: 'Fast multimodal helper for notes, homework, and quick concepts',
  },
  {
    id: 'o3-mini-high' as const,
    name: 'StudyMate Think',
    badge: 'Deep Reasoning',
    description: 'Step-by-step reasoning for tough Math, Physics, and Coding problems',
  },
  {
    id: '4o-mini' as const,
    name: 'StudyMate Lite',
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
