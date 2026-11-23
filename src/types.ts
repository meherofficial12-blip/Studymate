export type ModelMode =
  | 'deepseek-r1'
  | 'deepseek-v3'
  | 'deepseek-coder'
  | '4o'
  | 'o3-mini-high'
  | '4o-mini';

export type VoiceName =
  | 'Sol'
  | 'Juniper'
  | 'Vale'
  | 'Spruce'
  | 'Maple'
  | 'Breeze'
  | 'Cove'
  | 'Ember'
  | 'Arbor'
  | 'Kore'
  | 'Zephyr'
  | 'Aoede'
  | 'Puck'
  | 'Charon';

export type SettingsTabId = 'general' | 'data';

export type SettingsSectionId =
  | 'class-board'
  | 'language'
  | 'answer-style'
  | 'appearance'
  | 'notifications'
  | 'privacy-data'
  | 'help-feedback'
  | 'about';

export type AnswerStyleId =
  | 'step-by-step'
  | 'short-exam'
  | 'simple'
  | 'detailed';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  data: string; // base64 or data URL
  size?: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  attachments?: Attachment[];
  sources?: GroundingSource[];
  feedback?: 'up' | 'down';
  bookmarked?: boolean;
  mode?: ModelMode;
  thought?: string;
  thoughtDuration?: number;
  isThinking?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
  pinned?: boolean;
  archived?: boolean;
  bookmarked?: boolean;
  personaId?: string;
  projectId?: string;
}

export interface CustomPersona {
  id: string;
  name: string;
  tagline: string;
  category:
    | 'Writing'
    | 'Productivity'
    | 'Programming'
    | 'Education'
    | 'Lifestyle';
  systemInstruction: string;
  starterPrompts: string[];
  author: string;
  conversationsCount: string;
}

export interface UserSettings {
  userName: string;
  userOccupation?: string;
  studentBoard?: string;
  answerStyle?: AnswerStyleId;
  theme: 'dark' | 'light';
  language?: 'en' | 'hi' | 'or';
  voice: VoiceName;
  autoReadAloud?: boolean;
  alwaysShowCode?: boolean;
  showFollowUpSuggestions?: boolean;
  customInstructionsEnabled?: boolean;
  customInstructionsAboutUser: string;
  customInstructionsResponseStyle: string;
  memoryEnabled: boolean;
  memories: string[];
  improveModelForEveryone?: boolean;
  notifyResponsesPush?: boolean;
  notifyTasksPush?: boolean;
  notifyTasksEmail?: boolean;
  connectedGoogleDrive?: boolean;
  connectedOneDrive?: boolean;
  connectedGitHub?: boolean;
  mfaEnabled?: boolean;
}

export interface CanvasArtifact {
  title: string;
  language: string;
  code: string;
  messageId: string;
}

export interface LibraryItem {
  id: string;
  name: string;
  type: 'image' | 'video' | 'file';
  mimeType: string;
  dataUrl: string;
  createdAt: number;
  conversationId?: string;
  conversationTitle?: string;
  size?: number;
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  customInstructions: string;
  color: string;
  files: Attachment[];
  createdAt: number;
}

export interface ScheduledTask {
  id: string;
  title: string;
  prompt: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'once';
  time: string;
  active: boolean;
  lastRunAt?: number;
  createdAt: number;
}
