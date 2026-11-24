import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Atom,
  Bell,
  Bookmark,
  Brain,
  CalendarClock,
  Camera,
  Check,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  Forward,
  Globe,
  ImagePlus,
  Images,
  Loader2,
  Maximize2,
  MessageCirclePlus,
  Mic,
  MessageSquare,
  MoreHorizontal,
  MoreVertical,
  Pin,
  Play,
  Plus,
  RotateCw,
  Search,
  Share2,
  SlidersHorizontal,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  APP_NAME,
  BOARD_OPTIONS,
  CLASS_OPTIONS,
  CUSTOM_PERSONAS,
  DEFAULT_SETTINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_LIBRARY_ITEMS,
  INITIAL_PROJECTS,
  INITIAL_SCHEDULED_TASKS,
} from './constants';
import {
  Attachment,
  CanvasArtifact,
  Conversation,
  CustomPersona,
  GroundingSource,
  LibraryItem,
  Message,
  ProjectItem,
  ScheduledTask,
  SettingsSectionId,
  UserSettings,
} from './types';
import { Sidebar, MainViewMode } from './components/Sidebar';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import { CanvasPanel } from './components/CanvasPanel';
import { SettingsModal } from './components/SettingsModal';
import { LibraryModal } from './components/LibraryModal';
import { ProjectsModal } from './components/ProjectsModal';
import { ScheduleModal } from './components/ScheduleModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { ShareModal } from './components/ShareModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OpenAILogo } from './components/OpenAILogo';
import {
  HomeworkHelpView,
  NotesSummariesView,
  ProgressView,
  QuizPracticeView,
  SavedBookmarksView,
} from './components/StudentToolsViews';
import {
  KeyboardShortcutsModal,
  SearchChatsModal,
} from './components/ExploreGptsView';
import {
  formatTextForSpeech,
  playNeuralOrBrowserVoice,
  soundEffects,
  stopSpeakingFast,
} from './utils/soundEffects';
import { formatFileSize, processUploadedFiles } from './utils/fileUpload';

const isSafeHttpUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

const STORAGE_CONVS_KEY = 'yourgpt_conversations_v3';
const STORAGE_SETTINGS_KEY = 'yourgpt_settings_v3';
const STORAGE_LIBRARY_KEY = 'yourgpt_library_v3';
const STORAGE_PROJECTS_KEY = 'yourgpt_projects_v2';
const STORAGE_SCHEDULE_KEY = 'yourgpt_schedule_v2';

const timeGreeting = (n: string) => {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return `${part}, ${n}`;
};

// A different line each time the app opens
const HOME_GREETINGS: ((n: string) => string)[] = [
  (n) => `What's up, ${n}?`,
  (n) => `${n}, Sovix AI is ready`,
  (n) => `Ready to learn something new, ${n}?`,
  (n) => `What are we studying today, ${n}?`,
  (n) => `Hey ${n}, let's ace it`,
  (n) => `Got homework, ${n}? I'm ready`,
  (n) => `${n}, let's make today count`,
  (n) => `Exam coming up, ${n}? Let's prepare`,
  (n) => `Welcome back, ${n}`,
  (n) => `Any doubt, ${n}? Ask away`,
  (n) => `Time to level up, ${n}`,
  (n) => `Let's crack it together, ${n}`,
  (n) => `Notes, quiz or homework, ${n}?`,
  (n) => `Smart study starts here, ${n}`,
  timeGreeting,
  (n) => `${timeGreeting(n)} - what shall we learn?`,
];

const pickGreetingIndex = (): number => {
  let last = -1;
  try {
    last = parseInt(localStorage.getItem('studymate_last_greet') || '-1', 10);
  } catch {}
  let idx = Math.floor(Math.random() * HOME_GREETINGS.length);
  if (idx === last) idx = (idx + 1) % HOME_GREETINGS.length;
  try {
    localStorage.setItem('studymate_last_greet', String(idx));
  } catch {}
  return idx;
};

export default function App() {
  // Persistent Settings
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const legacyVoiceMap: Record<string, string> = {
          Fenrir: 'Cove',
          Kore: 'Sol',
          Zephyr: 'Juniper',
          Aoede: 'Vale',
          Puck: 'Cove',
          Charon: 'Spruce',
        };
        if (parsed.voice && legacyVoiceMap[parsed.voice]) {
          parsed.voice = legacyVoiceMap[parsed.voice];
        }
        const allowedLangs = new Set(['en', 'hi', 'or']);
        if (!allowedLangs.has(parsed.language)) {
          parsed.language = 'en';
        }
        if (
          typeof parsed.userName === 'string' &&
          parsed.userName.trim().toLowerCase() === 'creator'
        ) {
          parsed.userName = 'Student';
        }
        return { ...DEFAULT_SETTINGS, ...parsed, autoReadAloud: false };
      }
      return DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  // Persistent Conversations
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CONVS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_CONVERSATIONS;
    } catch {
      return INITIAL_CONVERSATIONS;
    }
  });

  // Persistent Library (Images, Videos, Files)
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LIBRARY_KEY);
      return saved ? JSON.parse(saved) : INITIAL_LIBRARY_ITEMS;
    } catch {
      return INITIAL_LIBRARY_ITEMS;
    }
  });

  // Persistent Projects
  const [projects, setProjects] = useState<ProjectItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROJECTS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
    } catch {
      return INITIAL_PROJECTS;
    }
  });

  // Persistent Scheduled Tasks
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_SCHEDULE_KEY);
      return saved ? JSON.parse(saved) : INITIAL_SCHEDULED_TASKS;
    } catch {
      return INITIAL_SCHEDULED_TASKS;
    }
  });

  const [activeId, setActiveId] = useState<string>('');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [mainView, setMainView] = useState<MainViewMode>('chat');
  const [editingProjInstructions, setEditingProjInstructions] =
    useState<boolean>(false);
  const [projInstDraft, setProjInstDraft] = useState<string>('');
  const projFileInputRef = useRef<HTMLInputElement>(null);
  // Keep sidebar CLOSED by default on mobile phones (< 768px) so only the top icon is shown
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return false;
  });
  const [thinkHarder, setThinkHarder] = useState<boolean>(false);
  const [soundMuted, setSoundMuted] = useState<boolean>(true);

  // Composer states & Attachment Menu
  const [input, setInput] = useState<string>('');
  const [greetIdx] = useState<number>(() => pickGreetingIndex());

  // ---- Drafts: unsent text stays safe per chat (and for New Chat) ----
  const DRAFTS_KEY = 'studymate_drafts_v1';
  const [drafts] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(localStorage.getItem(DRAFTS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  });
  const draftKeyRef = useRef<string>('new');
  const persistDrafts = () => {
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
    } catch {}
  };
  const handleInputChange = (value: string) => {
    setInput(value);
    const key = draftKeyRef.current;
    if (value) drafts[key] = value;
    else delete drafts[key];
    persistDrafts();
  };
  const clearCurrentDraft = () => {
    delete drafts[draftKeyRef.current];
    persistDrafts();
  };

  // ---- Hold-to-speak voice input ----
  const recognitionRef = useRef<any>(null);
  const voiceBaseRef = useRef<string>('');
  const [isListening, setIsListening] = useState(false);
  const [voiceMsg, setVoiceMsg] = useState('');

  const startVoice = () => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setVoiceMsg('Voice input is not supported in this browser. Please use Chrome.');
      setTimeout(() => setVoiceMsg(''), 3500);
      return;
    }
    try {
      recognitionRef.current?.stop();
    } catch {}
    const rec = new SR();
    rec.lang =
      settings.language === 'hi' ? 'hi-IN' : settings.language === 'or' ? 'or-IN' : 'en-IN';
    rec.interimResults = true;
    rec.continuous = true;
    voiceBaseRef.current = input.trim() ? input.trim() + ' ' : '';
    rec.onresult = (e: any) => {
      let t = '';
      for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
      handleInputChange(voiceBaseRef.current + t);
    };
    rec.onerror = (e: any) => {
      setIsListening(false);
      if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') {
        setVoiceMsg('Microphone permission is blocked. Allow it in browser settings.');
        setTimeout(() => setVoiceMsg(''), 4000);
      }
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  };

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {}
  };

  // ---- Feedback box (sent to the team by email) ----
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackState, setFeedbackState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  const submitFeedback = async () => {
    const message = feedbackText.trim();
    if (!message || feedbackState === 'sending') return;
    setFeedbackState('sending');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          name: settings.userName || '',
          studentClass: settings.userOccupation || '',
          board: settings.studentBoard || '',
        }),
      });
      if (!res.ok) throw new Error('failed');
      setFeedbackState('sent');
      setFeedbackText('');
      setTimeout(() => {
        setFeedbackOpen(false);
        setFeedbackState('idle');
      }, 1800);
    } catch {
      setFeedbackState('error');
    }
  };

  // ---- First-open welcome (asks the student's name) + permissions ----
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return !localStorage.getItem('studymate_onboarded_v1');
    } catch {
      return false;
    }
  });
  const [onboardName, setOnboardName] = useState<string>('');
  const [onboardClass, setOnboardClass] = useState<string>('Class 10');
  const [onboardBoard, setOnboardBoard] = useState<string>('CBSE');

  const requestStartupPermissions = async () => {
    try {
      if (localStorage.getItem('studymate_perms_v1')) return;
      localStorage.setItem('studymate_perms_v1', '1');
    } catch {}
    const tryMedia = async (constraints: MediaStreamConstraints) => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        stream.getTracks().forEach((t) => t.stop());
      } catch {}
    };
    if (navigator.mediaDevices?.getUserMedia) {
      await tryMedia({ audio: true });
      await tryMedia({ video: true });
    }
    try {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch {}
  };

  const finishOnboarding = (name: string, saveClassBoard = true) => {
    const n = name.trim();
    setSettings((prev) => ({
      ...prev,
      ...(n ? { userName: n } : {}),
      ...(saveClassBoard
        ? { userOccupation: onboardClass, studentBoard: onboardBoard }
        : {}),
    }));
    try {
      localStorage.setItem('studymate_onboarded_v1', '1');
    } catch {}
    setShowOnboarding(false);
    requestStartupPermissions();
  };
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState<boolean>(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState<boolean>(false);
  const [streamingConvIds, setStreamingConvIds] = useState<string[]>([]);
  const [bgReplyNotification, setBgReplyNotification] = useState<{
    convId: string;
    title: string;
    preview: string;
  } | null>(null);
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    name: string;
  } | null>(null);

  // Message editing & actions
  const [activeActionMessageId, setActiveActionMessageId] = useState<
    string | null
  >(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<string>('');
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(
    null
  );
  const [loadingTtsId, setLoadingTtsId] = useState<string | null>(null);
  const [shareModalData, setShareModalData] = useState<{
    isOpen: boolean;
    title: string;
    text: string;
  } | null>(null);
  const [expandedThoughtIds, setExpandedThoughtIds] = useState<
    Record<string, boolean>
  >({});
  const [chatMenuOpen, setChatMenuOpen] = useState<boolean>(false);
  const [projectSubmenuOpen, setProjectSubmenuOpen] = useState<boolean>(false);
  const [findInChatOpen, setFindInChatOpen] = useState<boolean>(false);
  const [findInChatQuery, setFindInChatQuery] = useState<string>('');
  type ToastType =
    | 'success'
    | 'delete'
    | 'copy'
    | 'archive'
    | 'pin'
    | 'download'
    | 'feedback'
    | 'info';

  interface ToastItem {
    id: number;
    message: string;
    type: ToastType;
  }

  const [toast, setToast] = useState<ToastItem | null>(null);
  const toastTimerRef = useRef<any>(null);

  const triggerToast = (message: string, type: ToastType = 'success') => {
    // Only feedback (thumbs up/down) shows a notification
    if (type !== 'feedback') return;
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2500);
  };

  const triggerActionToast = (msg: string, type: ToastType = 'success') => {
    triggerToast(msg, type);
  };

  const [showScrollBottomBtn, setShowScrollBottomBtn] =
    useState<boolean>(false);

  // Delete Confirmation Modal State (for conversations and subject folders)
  const [deleteConfirmState, setDeleteConfirmState] = useState<{
    isOpen: boolean;
    targetType: 'conversation' | 'project';
    targetId: string;
    title: string;
    description: string;
  } | null>(null);

  // Rename Chat Modal State (top-visible)
  const [renameChatState, setRenameChatState] = useState<{
    id: string;
    title: string;
  } | null>(null);

  // Feature Modals & Panels
  const [canvasArtifact, setCanvasArtifact] = useState<CanvasArtifact | null>(
    null
  );
  const [settingsSection, setSettingsSection] = useState<
    SettingsSectionId | undefined
  >(undefined);
  const [libraryModalOpen, setLibraryModalOpen] = useState<boolean>(false);
  const [projectsModalOpen, setProjectsModalOpen] = useState<boolean>(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState<boolean>(false);
  const [searchChatsModalOpen, setSearchChatsModalOpen] =
    useState<boolean>(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState<boolean>(false);
  const [personas, setPersonas] = useState<CustomPersona[]>(() => {
    try {
      const saved = localStorage.getItem('yourgpt_custom_personas_v1');
      return saved ? JSON.parse(saved) : CUSTOM_PERSONAS;
    } catch {
      return CUSTOM_PERSONAS;
    }
  });
  const [pinnedPersonaIds, setPinnedPersonaIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('yourgpt_pinned_personas_v1');
      return saved ? JSON.parse(saved) : ['code-architect', 'hinglish-buddy'];
    } catch {
      return ['code-architect', 'hinglish-buddy'];
    }
  });
  const [activePersona, setActivePersona] = useState<CustomPersona | null>(
    null
  );
  const [dueScheduleNotifications, setDueScheduleNotifications] = useState<
    Array<{
      id: string;
      task: ScheduledTask;
      triggeredAt: number;
    }>
  >([]);

  // Refs
  const triggeredScheduleKeysRef = useRef<Set<string>>(new Set());
  const chatScrollContainerRef = useRef<HTMLDivElement>(null);
  const userScrolledUpRef = useRef<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const abortControllersRef = useRef<Record<string, AbortController>>({});
  const activeIdRef = useRef<string>(activeId);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const currentStreamKey = activeId;
  const isStreaming = Boolean(
    currentStreamKey && streamingConvIds.includes(currentStreamKey)
  );

  // Sync to localStorage with automatic QuotaExceededError protection (strips large base64 attachments if needed so storage never overflows or causes a white screen)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    if (streamingConvIds.length > 0) return;
    try {
      localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(conversations));
    } catch {
      try {
        const lightConvs = conversations.slice(0, 30).map((c) => ({
          ...c,
          messages: c.messages.slice(-40).map((m) => ({
            ...m,
            attachments: m.attachments?.map((a) => ({
              ...a,
              data: a.data.length > 120000 ? '' : a.data,
            })),
          })),
        }));
        localStorage.setItem(STORAGE_CONVS_KEY, JSON.stringify(lightConvs));
      } catch {}
    }
  }, [conversations, streamingConvIds.length]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIBRARY_KEY, JSON.stringify(libraryItems));
    } catch {
      try {
        const lightLib = libraryItems.slice(0, 15);
        localStorage.setItem(STORAGE_LIBRARY_KEY, JSON.stringify(lightLib));
      } catch {}
    }
  }, [libraryItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
    } catch {}
  }, [projects]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCHEDULE_KEY, JSON.stringify(scheduledTasks));
    } catch {}
  }, [scheduledTasks]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'yourgpt_custom_personas_v1',
        JSON.stringify(personas)
      );
    } catch {}
  }, [personas]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'yourgpt_pinned_personas_v1',
        JSON.stringify(pinnedPersonaIds)
      );
    } catch {}
  }, [pinnedPersonaIds]);

  // Global Keyboard Shortcuts (Ctrl+K, Ctrl+Shift+O, Ctrl+Shift+S, Ctrl+/)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchChatsModalOpen((prev) => !prev);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === 's'
      ) {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '/') {
        e.preventDefault();
        setShortcutsModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Keep sidebar hidden on mobile viewports (< 768px) when resizing or loading on mobile
  useEffect(() => {
    let wasMobile = window.innerWidth < 768;
    if (wasMobile) {
      setSidebarOpen(false);
    }
    const handleResize = () => {
      const isNowMobile = window.innerWidth < 768;
      if (isNowMobile && !wasMobile) {
        setSidebarOpen(false);
      }
      wasMobile = isNowMobile;
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Auto-resize composer textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [input]);

  const activeConversation = conversations.find((c) => c.id === activeId);
  const activeProject = projects.find((p) => p.id === activeProjectId);
  const displayedMessages: Message[] = activeConversation?.messages || [];

  const lastMessageContent =
    displayedMessages.length > 0
      ? displayedMessages[displayedMessages.length - 1]?.content
      : '';

  const handleChatScroll = () => {
    const el = chatScrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isUp = distanceFromBottom > 140;
    userScrolledUpRef.current = isUp;
    setShowScrollBottomBtn(isUp);
  };

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    userScrolledUpRef.current = false;
    setShowScrollBottomBtn(false);
    if (chatScrollContainerRef.current) {
      chatScrollContainerRef.current.scrollTo({
        top: chatScrollContainerRef.current.scrollHeight,
        behavior,
      });
    }
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (!userScrolledUpRef.current) {
      messagesEndRef.current?.scrollIntoView({
        behavior: isStreaming ? 'auto' : 'smooth',
      });
    }
  }, [displayedMessages.length, lastMessageContent, isStreaming]);

  useEffect(() => {
    const nextKey = activeId || 'new';
    if (draftKeyRef.current === nextKey) return;
    draftKeyRef.current = nextKey;
    setInput(drafts[nextKey] || '');
  }, [activeId]);

  useEffect(() => {
    if (drafts['new']) setInput(drafts['new']);
    if (!showOnboarding) requestStartupPermissions();
  }, []);

  // While the AI is replying, keep the screen pinned to the newest text
  useEffect(() => {
    if (!isStreaming) return;
    const t = setInterval(() => {
      const el = chatScrollContainerRef.current;
      if (el && !userScrolledUpRef.current) {
        el.scrollTop = el.scrollHeight;
      }
    }, 50);
    return () => clearInterval(t);
  }, [isStreaming]);

  useEffect(() => {
    userScrolledUpRef.current = false;
    setShowScrollBottomBtn(false);
    stopSpeakingFast();
    setSpeakingMessageId(null);
    setLoadingTtsId(null);
  }, [activeId]);

  const isDark = settings.theme === 'dark';

  // Create a fresh chat WITHOUT aborting any background chat that is still generating its reply!
  const handleNewChat = () => {
    setMainView('chat');
    setActiveId('');
    activeIdRef.current = '';
    setActivePersona(null);
    setAttachments([]);
    textareaRef.current?.focus();
  };

  // Shared upload processor for Chat, Drag-and-Drop, and Paste
  const enqueueChatFiles = async (fileList: FileList | File[]) => {
    if (!fileList || fileList.length === 0) return;
    setUploadingFiles(true);
    try {
      const { attachments: uploaded, rejected } = await processUploadedFiles(
        fileList,
        'att'
      );

      if (uploaded.length > 0) {
        const newLibraryItems: LibraryItem[] = uploaded.map((att, idx) => {
          const mediaType: LibraryItem['type'] = att.mimeType.startsWith(
            'image/'
          )
            ? 'image'
            : att.mimeType.startsWith('video/')
            ? 'video'
            : 'file';
          return {
            id: `lib-${Date.now()}-${idx}`,
            name: att.name,
            type: mediaType,
            mimeType: att.mimeType,
            dataUrl: att.data,
            createdAt: Date.now(),
            conversationId: activeId || undefined,
            conversationTitle: activeConversation?.title || 'Chat Attachment',
            size: att.size,
          };
        });

        setAttachments((prev) => [...prev, ...uploaded]);
        setLibraryItems((prev) => [...newLibraryItems, ...prev]);
        triggerToast(
          uploaded.length === 1
            ? `Uploaded "${uploaded[0].name}"`
            : `Uploaded ${uploaded.length} files`,
          'success'
        );
      }

      if (rejected.length > 0) {
        triggerToast(`Skipped: ${rejected.join(', ')}`, 'info');
      }
    } catch {
      triggerToast('Could not upload file. Please try again.', 'info');
    } finally {
      setUploadingFiles(false);
    }
  };

  // Upload files directly into active Project workspace
  const handleProjectWorkspaceFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !activeProject) return;

    setUploadingFiles(true);
    try {
      const { attachments: uploaded, rejected } = await processUploadedFiles(
        files,
        'pfile'
      );
      if (uploaded.length > 0) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === activeProject.id
              ? { ...p, files: [...(p.files || []), ...uploaded] }
              : p
          )
        );
        triggerToast(
          `Uploaded ${uploaded.length} file(s) to "${activeProject.name}"`,
          'success'
        );
      }
      if (rejected.length > 0) {
        triggerToast(`Skipped: ${rejected.join(', ')}`, 'info');
      }
    } catch {
      triggerToast('Could not upload project file.', 'info');
    } finally {
      setUploadingFiles(false);
      e.target.value = '';
    }
  };

  // File / Image / Video upload handler (also auto-saves to Library)
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      await enqueueChatFiles(files);
    }
    e.target.value = '';
  };

  // Core function to send message & stream assistant response smoothly ("aste aste") with full background chat support
  const sendMessage = async (
    customPrompt?: string,
    overrideHistory?: Message[],
    overrideConvId?: string
  ): Promise<string> => {
    const rawText = (customPrompt !== undefined ? customPrompt : input).trim();
    if (!rawText && attachments.length === 0) return '';

    let targetConvId = overrideConvId !== undefined ? overrideConvId : activeId;
    if (targetConvId && streamingConvIds.includes(targetConvId)) {
      return '';
    }

    const textToSend = rawText;

    const userMsg: Message = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: rawText,
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    const assistantMsgId = `msg-${Date.now() + 1}`;
    const placeholderAssistantMsg: Message = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: Date.now() + 1,
    };

    setInput('');
    clearCurrentDraft();
    setAttachments([]);
    userScrolledUpRef.current = false;
    setShowScrollBottomBtn(false);

    let baseMessages: Message[] = [];
    let convTitleForNotification = rawText.slice(0, 38) || 'Chat';

    if (!targetConvId) {
      targetConvId = `conv-${Date.now()}`;
      const newConv: Conversation = {
        id: targetConvId,
        title:
          rawText.slice(0, 38) ||
          attachments[0]?.name.slice(0, 38) ||
          'Study Notes',
        messages: [userMsg, placeholderAssistantMsg],
        updatedAt: Date.now(),
        personaId: activePersona?.id,
        projectId: activeProjectId || undefined,
      };
      setConversations((prev) => [newConv, ...prev]);
      setActiveId(targetConvId);
      activeIdRef.current = targetConvId;
      baseMessages = [];

      // Async smart title generation
      if (rawText) {
        fetch('/api/chat/title', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: rawText }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d.title) {
              convTitleForNotification = d.title;
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === targetConvId ? { ...c, title: d.title } : c
                )
              );
            }
          })
          .catch(() => {});
      }
    } else {
      const existingConv = conversations.find((c) => c.id === targetConvId);
      if (existingConv?.title) {
        convTitleForNotification = existingConv.title;
      }
      baseMessages = overrideHistory
        ? [...overrideHistory]
        : existingConv
        ? [...existingConv.messages]
        : [];

      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: [...baseMessages, userMsg, placeholderAssistantMsg],
                updatedAt: Date.now(),
              }
            : c
        )
      );
    }

    const streamKey = targetConvId;
    setStreamingConvIds((prev) =>
      prev.includes(streamKey) ? prev : [...prev, streamKey]
    );
    const controller = new AbortController();
    abortControllersRef.current[streamKey] = controller;

    // Combine custom instructions + memory + persona + active project
    const memoryContext =
      settings.memoryEnabled && settings.memories.length > 0
        ? `User Memories:\n- ${settings.memories.join('\n- ')}`
        : '';

    const projectContext = activeProject
      ? `Active Project Workspace: "${activeProject.name}" (${activeProject.description}).\nProject Instructions: ${activeProject.customInstructions}`
      : '';

    const combinedSystemInstruction = [
      activePersona?.systemInstruction || '',
      projectContext,
      settings.customInstructionsResponseStyle || '',
      memoryContext,
    ]
      .filter(Boolean)
      .join('\n\n');

    const requestStartMs = Date.now();
    let accumulatedThought = '';
    let recordedThoughtDuration: number | undefined;
    let accumulatedText = '';
    let accumulatedSources: GroundingSource[] = [];
    let latestGeneratedAttachment: Attachment | undefined;

    const updateMessageContentInState = (
      textSlice: string,
      isDoneThinking = false
    ) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === targetConvId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === assistantMsgId
                    ? {
                        ...m,
                        content: textSlice,
                        thought: accumulatedThought || m.thought,
                        thoughtDuration:
                          recordedThoughtDuration ?? m.thoughtDuration,
                        isThinking: !isDoneThinking && !textSlice,
                        attachments: latestGeneratedAttachment
                          ? [latestGeneratedAttachment]
                          : m.attachments,
                        sources:
                          accumulatedSources.length > 0
                            ? [...accumulatedSources]
                            : undefined,
                      }
                    : m
                ),
              }
            : c
        )
      );
    };

    let revealedLength = 0;
    let streamFinished = false;
    let smoothTimer: number | null = null;

    const flushSmoothStep = () => {
      if (controller.signal.aborted) {
        if (smoothTimer !== null) {
          window.clearInterval(smoothTimer);
          smoothTimer = null;
        }
        return;
      }

      const targetLen = accumulatedText.length;
      if (revealedLength < targetLen) {
        const remaining = targetLen - revealedLength;
        // Glide smoothly while streaming; drain gracefully when stream completes
        const step = streamFinished
          ? Math.max(5, Math.ceil(remaining / 5))
          : Math.max(2, Math.min(14, Math.ceil(remaining / 9)));
        let nextLen = Math.min(targetLen, revealedLength + step);
        // Snap forward slightly to nearest space so words appear intact cleanly
        if (nextLen < targetLen && step <= 14) {
          const nextSpace = accumulatedText.indexOf(' ', nextLen);
          if (nextSpace !== -1 && nextSpace - nextLen <= 5) {
            nextLen = nextSpace + 1;
          }
        }
        revealedLength = nextLen;
        updateMessageContentInState(accumulatedText.slice(0, revealedLength), true);
      } else if (streamFinished) {
        if (smoothTimer !== null) {
          window.clearInterval(smoothTimer);
          smoothTimer = null;
        }
        updateMessageContentInState(accumulatedText, true);
      }
    };

    try {
      const compactHistory = baseMessages.map((m, idx) => {
        const keepInlineMedia = idx >= baseMessages.length - 2;
        if (keepInlineMedia || !m.attachments || m.attachments.length === 0) {
          return m;
        }
        return {
          ...m,
          attachments: m.attachments.map((a) => ({
            ...a,
            data: '',
          })),
        };
      });

      const projectFilesToAttach =
        activeProject?.files && activeProject.files.length > 0 && baseMessages.length === 0
          ? activeProject.files.slice(0, 3)
          : [];
      const outgoingAttachments =
        projectFilesToAttach.length > 0
          ? [...projectFilesToAttach, ...(userMsg.attachments || [])]
          : userMsg.attachments;

      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            ...compactHistory,
            {
              ...userMsg,
              content: textToSend,
              attachments: outgoingAttachments,
            },
          ],
          thinkHarder,
          webSearch: webSearchEnabled,
          systemInstruction: combinedSystemInstruction,
          assistantName: APP_NAME,
          userNickname:
            settings.userName &&
            !/^(student|creator)$/i.test(settings.userName.trim())
              ? settings.userName.trim()
              : '',
          responseLanguage: settings.language || 'en',
          studentLevel: settings.userOccupation || 'Class 11–12 / +2',
          studentBoard: settings.studentBoard || 'CBSE',
          answerStyle: settings.answerStyle || 'step-by-step',
        }),
        signal: controller.signal,
      });

      if (!response.body) {
        throw new Error('ReadableStream not supported');
      }

      smoothTimer = window.setInterval(flushSmoothStep, 26);

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const payload = trimmed.slice(6);
          if (payload === '[DONE]') break;

          try {
            const parsed = JSON.parse(payload);
            if (parsed.thought) {
              accumulatedThought += parsed.thought;
              if (revealedLength === 0) {
                updateMessageContentInState('', false);
              }
            }
            if (parsed.text) {
              if (!recordedThoughtDuration) {
                recordedThoughtDuration = Math.max(
                  1,
                  Math.round((Date.now() - requestStartMs) / 1000)
                );
              }
              accumulatedText += parsed.text;
            }
            if (parsed.generatedImage) {
              if (!recordedThoughtDuration) {
                recordedThoughtDuration = Math.max(
                  1,
                  Math.round((Date.now() - requestStartMs) / 1000)
                );
              }
              latestGeneratedAttachment = {
                id: `gen-img-${Date.now()}`,
                name: `Generated-Image-${Date.now()}.png`,
                mimeType: 'image/png',
                data: parsed.generatedImage,
              };
              setLibraryItems((prev) => [
                {
                  id: `lib-gen-${Date.now()}`,
                  name: latestGeneratedAttachment!.name,
                  type: 'image',
                  mimeType: 'image/png',
                  dataUrl: parsed.generatedImage,
                  createdAt: Date.now(),
                  conversationId: targetConvId || undefined,
                  conversationTitle: rawText.slice(0, 36) || 'Generated Image',
                },
                ...prev,
              ]);
              updateMessageContentInState(accumulatedText.slice(0, revealedLength), true);
            }
            if (Array.isArray(parsed.sources)) {
              for (const s of parsed.sources) {
                if (
                  !accumulatedSources.some((existing) => existing.uri === s.uri)
                ) {
                  accumulatedSources.push(s);
                }
              }
            }
          } catch {
            // ignore partial JSON
          }
        }
      }
      if (!recordedThoughtDuration) {
        recordedThoughtDuration = Math.max(
          1,
          Math.round((Date.now() - requestStartMs) / 1000)
        );
      }

      streamFinished = true;
      // Wait smoothly for progressive reveal to finish gliding out cleanly (max 1.2s)
      if (revealedLength < accumulatedText.length && !controller.signal.aborted) {
        await new Promise<void>((resolve) => {
          const startedDrain = Date.now();
          const check = window.setInterval(() => {
            if (
              revealedLength >= accumulatedText.length ||
              controller.signal.aborted ||
              Date.now() - startedDrain > 1200
            ) {
              window.clearInterval(check);
              resolve();
            }
          }, 30);
        });
      }

      if (smoothTimer !== null) {
        window.clearInterval(smoothTimer);
        smoothTimer = null;
      }
      // Ensure full final answer is committed
      updateMessageContentInState(accumulatedText, true);
    } catch (err: any) {
      if (smoothTimer !== null) {
        window.clearInterval(smoothTimer);
        smoothTimer = null;
      }
      if (err.name !== 'AbortError') {
        accumulatedText =
          accumulatedText ||
          'Sorry, there was an issue generating the response. Please try again.';
        updateMessageContentInState(accumulatedText);
      }
    } finally {
      if (smoothTimer !== null) {
        window.clearInterval(smoothTimer);
        smoothTimer = null;
      }
      setStreamingConvIds((prev) => prev.filter((id) => id !== streamKey));
      delete abortControllersRef.current[streamKey];
    }

    // If the user switched to a New Chat or another chat while this chat was streaming, show notification with sound!
    if (
      targetConvId &&
      accumulatedText &&
      activeIdRef.current !== targetConvId &&
      false
    ) {
      if (!soundMuted) {
        soundEffects.playNotificationChime();
      }
      setBgReplyNotification({
        convId: targetConvId,
        title: convTitleForNotification,
        preview:
          accumulatedText.replace(/[*#`~>]/g, '').slice(0, 90) +
          (accumulatedText.length > 90 ? '...' : ''),
      });
    }

    return accumulatedText;
  };

  const handleStopGenerating = () => {
    const key = activeId;
    if (key && abortControllersRef.current[key]) {
      abortControllersRef.current[key].abort();
      delete abortControllersRef.current[key];
      setStreamingConvIds((prev) => prev.filter((id) => id !== key));
    }
  };

  // Regenerate an assistant response
  const handleRegenerate = (assistantMessageIndex: number) => {
    if (isStreaming) return;
    const userMessageIndex = assistantMessageIndex - 1;
    if (userMessageIndex < 0) return;

    const targetUserMessage = displayedMessages[userMessageIndex];
    if (!targetUserMessage || targetUserMessage.role !== 'user') return;

    const historyPriorToUser = displayedMessages.slice(0, userMessageIndex);
    sendMessage(targetUserMessage.content, historyPriorToUser, activeId);
  };

  // Save edited user message and re-run conversation from that point
  const handleSaveEditedMessage = (messageIndex: number) => {
    if (!editingContent.trim()) return;
    const historyPrior = displayedMessages.slice(0, messageIndex);
    setEditingMessageId(null);
    sendMessage(editingContent.trim(), historyPrior, activeId);
  };

  // Request deletion of an entire conversation with ChatGPT-style confirmation modal
  const handleRequestDeleteConversation = (conv: Conversation) => {
    setDeleteConfirmState({
      isOpen: true,
      targetType: 'conversation',
      targetId: conv.id,
      title: 'Confirm chat delete',
      description: `Are you sure you want to delete "${conv.title}"? This action cannot be undone.`,
    });
  };

  // Request deletion of a subject folder with top-visible confirmation modal
  const handleRequestDeleteProject = (projId: string) => {
    const proj = projects.find((p) => p.id === projId);
    if (!proj) return;
    setDeleteConfirmState({
      isOpen: true,
      targetType: 'project',
      targetId: proj.id,
      title: 'Delete folder?',
      description: `This will delete "${proj.name}". Any chats inside will remain safe in Chat History.`,
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteConfirmState) return;
    const { targetId: id, targetType } = deleteConfirmState;
    if (targetType === 'project') {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setConversations((prev) =>
        prev.map((c) => (c.projectId === id ? { ...c, projectId: undefined } : c))
      );
      if (activeProjectId === id) {
        setActiveProjectId(null);
        setMainView('chat');
      }
      setDeleteConfirmState(null);
      triggerToast('Folder deleted', 'delete');
      return;
    }

    setConversations((prev) => prev.filter((c) => c.id !== id));
    if (activeId === id) setActiveId('');
    setDeleteConfirmState(null);
    triggerToast('Chat deleted', 'delete');
  };

  // Share a single message (Real Share via System Share Sheet or Share Modal — NO clipboard copy!)
  const handleShareSingleMessage = async (msg: Message) => {
    const shareTitle = `${APP_NAME} Message`;
    const shareText = `${
      msg.role === 'user' ? settings.userName || 'User' : APP_NAME
    }:\n${msg.content}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    setShareModalData({
      isOpen: true,
      title: shareTitle,
      text: shareText,
    });
  };

  // Fast Read Aloud (Neural Boy/Girl Voice + Web Audio API with zero-latency fallback)
  const handleReadAloud = async (msg: Message) => {
    if (speakingMessageId === msg.id || loadingTtsId === msg.id) {
      stopSpeakingFast();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setLoadingTtsId(null);
      setSpeakingMessageId(null);
      return;
    }

    stopSpeakingFast();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const speakableText = formatTextForSpeech(msg.content);
    if (!speakableText) {
      triggerToast('No text to read aloud', 'info');
      return;
    }

    if (soundMuted) {
      setSoundMuted(false);
    }
    setLoadingTtsId(msg.id);
    try {
      await playNeuralOrBrowserVoice(
        msg.content,
        settings.voice,
        () => {
          setLoadingTtsId((prev) => (prev === msg.id ? null : prev));
          setSpeakingMessageId(msg.id);
        },
        () => {
          setLoadingTtsId((prev) => (prev === msg.id ? null : prev));
          setSpeakingMessageId((prev) => (prev === msg.id ? null : prev));
        }
      );
    } catch {
      setLoadingTtsId((prev) => (prev === msg.id ? null : prev));
      setSpeakingMessageId((prev) => (prev === msg.id ? null : prev));
    }
  };

  // Feedback (Thumbs up / down) with centered "Feedback submitted" pill toast
  const handleFeedback = (msgId: string, type: 'up' | 'down') => {
    const targetMsg = displayedMessages.find((m) => m.id === msgId);
    const isRemoving = targetMsg?.feedback === type;

    if (!isRemoving) {
      triggerToast('Feedback submitted', 'feedback');
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId
                  ? { ...m, feedback: m.feedback === type ? undefined : type }
                  : m
              ),
            }
          : c
      )
    );
  };

  // Toggle Bookmark on a single AI response or entire chat
  const handleToggleBookmarkMessage = (convId: string, msgId: string) => {
    const conv = conversations.find((c) => c.id === convId);
    const targetMsg = conv?.messages.find((m) => m.id === msgId);
    const nextBookmarked = !targetMsg?.bookmarked;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, bookmarked: nextBookmarked } : m
              ),
            }
          : c
      )
    );
    triggerToast(
      nextBookmarked ? 'Saved to Bookmarks' : 'Removed from Bookmarks',
      'pin'
    );
  };

  const handleToggleBookmarkConversation = (convId: string) => {
    const conv = conversations.find((c) => c.id === convId);
    const nextBookmarked = !conv?.bookmarked;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId ? { ...c, bookmarked: nextBookmarked } : c
      )
    );
    triggerToast(
      nextBookmarked ? 'Chat saved to Bookmarks' : 'Removed from Bookmarks',
      'pin'
    );
  };

  // Clear All Data handler (replaces Delete account)
  const handleClearAllData = () => {
    Object.values(abortControllersRef.current).forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch {}
    });
    abortControllersRef.current = {};
    setStreamingConvIds([]);
    setConversations([]);
    setLibraryItems([]);
    setProjects(INITIAL_PROJECTS);
    setScheduledTasks(INITIAL_SCHEDULED_TASKS);
    setSettings(DEFAULT_SETTINGS);
    setActiveId('');
    setActiveProjectId(null);
    setMainView('chat');
    try {
      localStorage.removeItem(STORAGE_CONVS_KEY);
      localStorage.removeItem(STORAGE_LIBRARY_KEY);
      localStorage.removeItem(STORAGE_PROJECTS_KEY);
      localStorage.removeItem(STORAGE_SCHEDULE_KEY);
      localStorage.removeItem(STORAGE_SETTINGS_KEY);
    } catch {}
    triggerToast('All study data cleared', 'delete');
  };

  // Launch a prompt directly from Homework Help / Notes / Quiz / Progress into a fresh chat
  const handleLaunchToolPrompt = (prompt: string) => {
    setMainView('chat');
    setActiveProjectId(null);
    setActiveId('');
    activeIdRef.current = '';
    setTimeout(() => {
      sendMessage(prompt, [], '');
    }, 40);
  };

  // Direct attach-and-launch helper for Homework/Notes views
  const handleAttachFromTool = async (files: FileList, promptHint = '') => {
    setUploadingFiles(true);
    try {
      const { attachments: newAtts, rejected } = await processUploadedFiles(
        files,
        'att'
      );
      if (newAtts.length > 0) {
        const newLib: LibraryItem[] = newAtts.map((att, idx) => ({
          id: `lib-${Date.now()}-${idx}`,
          name: att.name,
          type: att.mimeType.startsWith('image/')
            ? 'image'
            : att.mimeType.startsWith('video/')
            ? 'video'
            : 'file',
          mimeType: att.mimeType,
          dataUrl: att.data,
          createdAt: Date.now(),
          conversationTitle: 'Study Attachment',
          size: att.size,
        }));
        setAttachments(newAtts);
        setLibraryItems((prev) => [...newLib, ...prev]);
        setMainView('chat');
        setActiveId('');
        activeIdRef.current = '';
        setInput(promptHint);
        triggerToast(
          `Uploaded ${newAtts.length} file(s) — tap Send to solve`,
          'success'
        );
        setTimeout(() => textareaRef.current?.focus(), 60);
      }
      if (rejected.length > 0) {
        triggerToast(`Skipped: ${rejected.join(', ')}`, 'info');
      }
    } catch {
      triggerToast('Could not upload file. Please try again.', 'info');
    } finally {
      setUploadingFiles(false);
    }
  };

  // Share full conversation (Real Share via System Share Sheet or Share Modal — NO clipboard copy!)
  const handleShareConversation = async () => {
    if (displayedMessages.length === 0) return;
    const shareTitle = activeConversation?.title || `${APP_NAME} Chat`;
    const formatted = displayedMessages
      .map(
        (m) =>
          `${m.role === 'user' ? settings.userName || 'User' : APP_NAME}:\n${
            m.content
          }`
      )
      .join('\n\n---\n\n');

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: formatted,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    setShareModalData({
      isOpen: true,
      title: `Share "${shareTitle}"`,
      text: formatted,
    });
  };

  // Export all chats JSON
  const handleExportChats = () => {
    const payload = JSON.stringify(
      { settings, conversations, projects, scheduledTasks },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studymate-history.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Play pleasant notification chime using Web Audio API when a Scheduled Task triggers
  const playScheduleAlertChime = () => {
    try {
      const AudioCtx =
        window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const playTone = (freq: number, startOffset: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.18, now + startOffset + 0.03);
        gain.gain.exponentialRampToValueAtTime(
          0.001,
          now + startOffset + duration
        );
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      playTone(587.33, 0, 0.22); // D5
      playTone(880, 0.18, 0.35); // A5
    } catch {}
  };

  // Trigger Scheduled Task Notification (Sound + Browser Push + In-App Alert + Auto-Run)
  const triggerScheduleTaskNotification = (
    task: ScheduledTask,
    autoRunInChat = true
  ) => {
    if (!soundMuted) {
      playScheduleAlertChime();
    }

    // 1. Native Browser Notification if granted
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          const nTitle = `${APP_NAME}: ${task.title}`;
          const nOpts: NotificationOptions = {
            body: task.prompt,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: `sched-${task.id}`,
          };
          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.ready
              .then((reg) => reg.showNotification(nTitle, nOpts))
              .catch(() => {
                try {
                  new Notification(nTitle, nOpts);
                } catch {}
              });
          } else {
            new Notification(nTitle, nOpts);
          }
        } catch {}
      } else if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }

    // 2. In-App Rich Notification Banner
    const notifId = `notif-${task.id}-${Date.now()}`;
    setDueScheduleNotifications((prev) => [
      { id: notifId, task, triggeredAt: Date.now() },
      ...prev.slice(0, 3),
    ]);

    // 3. Update task's lastRunAt (and pause if one-time)
    setScheduledTasks((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              lastRunAt: Date.now(),
              active: t.frequency === 'once' ? false : t.active,
            }
          : t
      )
    );

    // 4. Auto-execute the scheduled task in chat if not currently busy streaming
    if (autoRunInChat && streamingConvIds.length === 0) {
      setMainView('chat');
      setActiveId('');
      activeIdRef.current = '';
      setTimeout(() => {
        sendMessage(task.prompt, [], '');
      }, 80);
    }
  };

  // Real-time Scheduled Task Clock Watcher (checks every 2 seconds)
  useEffect(() => {
    const checkSchedules = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const dateKey = `${now.getFullYear()}-${
        now.getMonth() + 1
      }-${now.getDate()}`;

      scheduledTasks.forEach((task) => {
        if (!task.active) return;
        if (task.time !== currentHHMM) return;

        const triggerKey = `${task.id}-${dateKey}-${currentHHMM}`;
        if (triggeredScheduleKeysRef.current.has(triggerKey)) return;

        // Prevent duplicate trigger within 55 seconds
        if (task.lastRunAt && Date.now() - task.lastRunAt < 55000) {
          triggeredScheduleKeysRef.current.add(triggerKey);
          return;
        }

        triggeredScheduleKeysRef.current.add(triggerKey);
        triggerScheduleTaskNotification(task, true);
      });
    };

    const timer = setInterval(checkSchedules, 2000);
    return () => clearInterval(timer);
  }, [scheduledTasks, streamingConvIds.length]);

  return (
    <div
      className={`h-[100dvh] w-full max-w-full flex overflow-hidden select-text transition-colors ${
        isDark ? 'bg-[#121316] text-[#ECECEC]' : 'bg-white text-neutral-900'
      }`}
    >
      {/* Left Collapsible Sidebar */}
      <Sidebar
        onOpenFeedback={() => setFeedbackOpen(true)}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((o) => !o)}
        conversations={conversations}
        activeId={activeId}
        mainView={mainView}
        onSelectConversation={(id) => {
          setMainView('chat');
          setActiveId(id);
          const conv = conversations.find((c) => c.id === id);
          if (conv?.projectId) {
            setActiveProjectId(conv.projectId);
          }
          if (conv?.personaId) {
            const p = personas.find((cp) => cp.id === conv.personaId);
            setActivePersona(p || null);
          } else {
            setActivePersona(null);
          }
        }}
        onNewChat={handleNewChat}
        onRequestDeleteConversation={handleRequestDeleteConversation}
        onRenameConversation={(id, newTitle) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
          );
          triggerToast('Chat renamed', 'success');
        }}
        onTogglePinConversation={(id) => {
          const target = conversations.find((c) => c.id === id);
          const nextPinned = !target?.pinned;
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, pinned: nextPinned } : c))
          );
          triggerToast(nextPinned ? 'Chat pinned' : 'Chat unpinned', 'pin');
        }}
        onArchiveConversation={(id) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, archived: true } : c))
          );
          if (activeId === id) setActiveId('');
          triggerToast('Chat archived', 'archive');
        }}
        onUnarchiveConversation={(id) => {
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, archived: false } : c))
          );
          triggerToast('Chat restored from archive', 'archive');
        }}
        onShareConversationById={(conv) => {
          const formatted = conv.messages
            .map(
              (m) =>
                `${
                  m.role === 'user' ? settings.userName || 'Student' : APP_NAME
                }:\n${m.content}`
            )
            .join('\n\n---\n\n');
          setShareModalData({
            isOpen: true,
            title: `Share "${conv.title}"`,
            text: formatted || conv.title,
          });
        }}
        onAssignConversationProject={(convId, projId) => {
          setConversations((prev) =>
            prev.map((c) =>
              c.id === convId ? { ...c, projectId: projId } : c
            )
          );
          const proj = projects.find((p) => p.id === projId);
          triggerToast(
            proj ? `Added to "${proj.name}"` : 'Removed from project',
            'success'
          );
        }}
        onOpenSearchModal={() => setSearchChatsModalOpen(true)}
        onOpenView={(view) => {
          setMainView(view);
          if (view !== 'project') {
            setActiveProjectId(null);
          }
        }}
        onOpenNewProjectModal={() => setProjectsModalOpen(true)}
        onOpenSettings={(section) => {
          setSettingsSection(section);
          setMainView('settings');
        }}
        onOpenShortcuts={() => setShortcutsModalOpen(true)}
        onExportChats={handleExportChats}
        libraryItems={libraryItems}
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={(projId) => {
          setActiveProjectId(projId);
          setActiveId('');
          setActivePersona(null);
          setEditingProjInstructions(false);
          if (projId) {
            setMainView('project');
          } else {
            setMainView('chat');
          }
        }}
        onUpdateProject={(projId, updates) => {
          setProjects((prev) =>
            prev.map((p) => (p.id === projId ? { ...p, ...updates } : p))
          );
          triggerToast('Subject updated', 'success');
        }}
        onDeleteProject={(projId) => {
          handleRequestDeleteProject(projId);
        }}
        scheduledTasks={scheduledTasks}
        settings={settings}
        savedCount={
          libraryItems.length +
          conversations.reduce((acc, c) => {
            if (c.archived) return acc;
            return (
              acc +
              (c.bookmarked ? 1 : 0) +
              c.messages.filter((m) => m.bookmarked).length
            );
          }, 0)
        }
      />

      {/* Main Chat Viewport + Optional Side-by-Side Canvas */}
      <div className="flex-1 flex h-full min-w-0 overflow-hidden relative">
        <main className="flex-1 flex flex-col h-full min-w-0 relative">
          {/* Top Header Bar (shown ONLY in chat view so opened sections show their own compact Back bar without New Chat icon) */}
          {mainView === 'chat' && (
          <header className="h-14 px-2.5 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-20">
            {/* Left: Minimal 2-Line Menu Icon (when sidebar closed) + Active Context */}
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              {!sidebarOpen && (
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  title="Open menu"
                  aria-label="Open menu"
                  className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                    isDark
                      ? 'hover:bg-[#1E1F23] text-[#E5E7EB]'
                      : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  {/* Minimal 2-bar menu icon matching screenshot */}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="w-5 h-5"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 8.5H20"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <path
                      d="M4 15.5H13.5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}

              {/* Conversation title in header when chatting, matching screenshot */}
              {displayedMessages.length > 0 && (
                <div className="flex items-center gap-2 px-1 py-1 text-base sm:text-[17px] font-semibold tracking-tight select-none truncate max-w-[200px] sm:max-w-sm">
                  <span className="truncate">
                    {activeConversation?.title || APP_NAME}
                  </span>
                </div>
              )}

              {/* Active Project Indicator */}
              {activeProject && (
                <div
                  className={`flex items-center gap-2 px-3 py-1 rounded-xl text-xs font-medium border ${
                    isDark
                      ? 'bg-[#1E1F23] border-[#2C2E35] text-[#ECECEC]'
                      : 'bg-neutral-100 border-neutral-200 text-neutral-800'
                  }`}
                >
                  <FolderKanban
                    className="w-3.5 h-3.5"
                    style={{ color: activeProject.color }}
                  />
                  <span className="truncate max-w-[140px]">
                    {activeProject.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveProjectId(null)}
                    className="text-[#9B9B9B] hover:text-white cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>

            {/* Right Actions: Install App, New Chat Bubble+, & Conversation Options */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative">
              {/* New Chat Bubble+ Icon matching top-right of screenshot */}
              <button
                type="button"
                onClick={handleNewChat}
                title="New study chat"
                aria-label="New study chat"
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                  isDark
                    ? 'hover:bg-[#1E1F23] text-[#E5E7EB]'
                    : 'hover:bg-neutral-100 text-neutral-800'
                }`}
              >
                <MessageCirclePlus className="w-5 h-5" />
              </button>

              {false && displayedMessages.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleShareConversation}
                    className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      isDark
                        ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                        : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>

                  {/* Top-Right 3-Dot Icon Menu */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setChatMenuOpen((o) => !o);
                        setProjectSubmenuOpen(false);
                      }}
                      title="Chat options"
                      className={`w-10 h-10 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                        chatMenuOpen
                          ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white shadow-md shadow-[#4D6BFE]/25'
                          : isDark
                          ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                          : 'border-neutral-200 hover:bg-neutral-100 text-neutral-700'
                      }`}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {chatMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-[115]"
                          onClick={() => {
                            setChatMenuOpen(false);
                            setProjectSubmenuOpen(false);
                          }}
                        />
                        <div
                          className={`fixed top-14 right-3 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl border p-1.5 shadow-2xl z-[120] space-y-0.5 backdrop-blur-xl animate-menu-pop-up ${
                            isDark
                              ? 'bg-[#1E1F23]/95 border-[#2C2E35] text-[#ECECEC] shadow-black/70'
                              : 'bg-white/95 border-neutral-200 text-neutral-900 shadow-neutral-400/30'
                          }`}
                        >
                          {/* 1. Delete */}
                          {activeConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                setChatMenuOpen(false);
                                handleRequestDeleteConversation(activeConversation);
                              }}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-red-400 transition-colors cursor-pointer ${
                                isDark
                                  ? 'hover:bg-red-500/15'
                                  : 'hover:bg-red-50'
                              }`}
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Delete</span>
                            </button>
                          )}

                          {/* 2. Pin chat */}
                          {activeConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                const nextPinned = !activeConversation.pinned;
                                setConversations((prev) =>
                                  prev.map((c) =>
                                    c.id === activeConversation.id
                                      ? { ...c, pinned: nextPinned }
                                      : c
                                  )
                                );
                                setChatMenuOpen(false);
                                triggerActionToast(
                                  nextPinned ? 'Chat pinned to top' : 'Chat unpinned',
                                  'pin'
                                );
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <Pin
                                  className={`w-4 h-4 ${
                                    activeConversation.pinned
                                      ? 'text-[#4D6BFE] fill-current'
                                      : 'text-amber-400'
                                  }`}
                                />
                                <span>
                                  {activeConversation.pinned ? 'Unpin chat' : 'Pin chat'}
                                </span>
                              </div>
                              {activeConversation.pinned && (
                                <Check className="w-4 h-4 text-[#4D6BFE]" />
                              )}
                            </button>
                          )}

                          {/* 3. Add to subject */}
                          {activeConversation && (
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setProjectSubmenuOpen((p) => !p)}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                  isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  <FolderPlus className="w-4 h-4 text-sky-400" />
                                  <span>Add to subject</span>
                                </div>
                                <ChevronRight
                                  className={`w-4 h-4 text-[#9B9B9B] transition-transform ${
                                    projectSubmenuOpen ? 'rotate-90' : ''
                                  }`}
                                />
                              </button>

                              {projectSubmenuOpen && (
                                <div
                                  className={`mt-1 ml-3 pl-2 border-l space-y-1 py-1 max-h-48 overflow-y-auto ${
                                    isDark ? 'border-[#3E3E3E]' : 'border-neutral-200'
                                  }`}
                                >
                                  {projects.map((proj) => {
                                    const isAssigned =
                                      activeConversation.projectId === proj.id;
                                    return (
                                      <button
                                        key={proj.id}
                                        type="button"
                                        onClick={() => {
                                          const nextProjId = isAssigned
                                            ? undefined
                                            : proj.id;
                                          setConversations((prev) =>
                                            prev.map((c) =>
                                              c.id === activeConversation.id
                                                ? { ...c, projectId: nextProjId }
                                                : c
                                            )
                                          );
                                          setChatMenuOpen(false);
                                          setProjectSubmenuOpen(false);
                                          triggerActionToast(
                                            nextProjId
                                              ? `Added to "${proj.name}"`
                                              : `Removed from "${proj.name}"`
                                          );
                                        }}
                                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                                          isDark
                                            ? 'hover:bg-[#2A2C32]'
                                            : 'hover:bg-neutral-100'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 truncate">
                                          <span
                                            className="w-2 h-2 rounded-full shrink-0"
                                            style={{ backgroundColor: proj.color }}
                                          />
                                          <span className="truncate">{proj.name}</span>
                                        </div>
                                        {isAssigned && (
                                          <Check className="w-3.5 h-3.5 text-[#4D6BFE] shrink-0" />
                                        )}
                                      </button>
                                    );
                                  })}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setChatMenuOpen(false);
                                      setProjectSubmenuOpen(false);
                                      setProjectsModalOpen(true);
                                    }}
                                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-[#4D6BFE] hover:underline cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Manage / New subject...</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* 4. Share */}
                          <button
                            type="button"
                            onClick={() => {
                              setChatMenuOpen(false);
                              handleShareConversation();
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                              isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                            }`}
                          >
                            <Share2 className="w-4 h-4 text-[#4D6BFE]" />
                            <span>Share</span>
                          </button>

                          {/* 5. Rename */}
                          {activeConversation && (
                            <button
                              type="button"
                              onClick={() => {
                                setChatMenuOpen(false);
                                setRenameChatState({
                                  id: activeConversation.id,
                                  title: activeConversation.title,
                                });
                              }}
                              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                                isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                              }`}
                            >
                              <Edit3 className="w-4 h-4 text-emerald-400" />
                              <span>Rename</span>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          </header>
          )}

          {/* Unified Centered Notification Toast (same style for Feedback, Save/Unsave, Archive/Unarchived, Pin, Delete, Copy, etc.) */}
          {toast && (
            <div
              key={toast.id}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] pointer-events-none select-none animate-menu-pop-up"
            >
              <div
                className={`px-6 py-3 rounded-full shadow-2xl text-sm font-medium whitespace-nowrap ${
                  isDark
                    ? 'bg-[#26282E] text-white border border-white/10 shadow-black/80'
                    : 'bg-[#262629] text-white shadow-black/25'
                }`}
              >
                {toast.message}
              </div>
            </div>
          )}

          {/* Find in Chat Bar */}
          {findInChatOpen && displayedMessages.length > 0 && (
            <div
              className={`px-4 py-2 border-b flex items-center justify-between gap-3 z-20 ${
                isDark
                  ? 'bg-[#1B1B1B] border-[#2E2E2E] text-white'
                  : 'bg-neutral-100 border-neutral-200 text-neutral-900'
              }`}
            >
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#10A37F] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={findInChatQuery}
                  onChange={(e) => setFindInChatQuery(e.target.value)}
                  placeholder="Find in this chat..."
                  className="w-full bg-transparent text-xs sm:text-sm focus:outline-none"
                />
                {findInChatQuery.trim() && (
                  <span className="text-[11px] text-[#9B9B9B] whitespace-nowrap">
                    {
                      displayedMessages.filter((m) =>
                        m.content
                          .toLowerCase()
                          .includes(findInChatQuery.toLowerCase())
                      ).length
                    }{' '}
                    matches
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setFindInChatOpen(false);
                  setFindInChatQuery('');
                }}
                className="p-1 rounded-lg text-[#9B9B9B] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Background Chat Reply Notification Toast */}
          {bgReplyNotification && (
            <div className="absolute top-14 inset-x-0 z-40 flex justify-center px-3 pointer-events-none">
              <div
                onClick={() => {
                  setActiveId(bgReplyNotification.convId);
                  activeIdRef.current = bgReplyNotification.convId;
                  setBgReplyNotification(null);
                }}
                className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border shadow-2xl max-w-md w-full cursor-pointer transition-all ${
                  isDark
                    ? 'bg-[#2F2F2F] border-[#424242] text-[#ECECEC] shadow-black/60'
                    : 'bg-white border-neutral-200 text-neutral-900 shadow-neutral-400/30'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <OpenAILogo className="w-8 h-8 rounded-lg shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">
                      {bgReplyNotification.title}
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        isDark ? 'text-[#B4B4B4]' : 'text-neutral-600'
                      }`}
                    >
                      {bgReplyNotification.preview}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold ${
                      isDark
                        ? 'bg-white text-black'
                        : 'bg-neutral-900 text-white'
                    }`}
                  >
                    Open
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBgReplyNotification(null);
                    }}
                    className="p-1 rounded-lg text-[#9B9B9B] hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Content Area: Student Workspaces, Full-Page Settings, or Chat */}
          {mainView === 'homework' ? (
            <HomeworkHelpView
              theme={settings.theme}
              onBack={() => setMainView('chat')}
              projects={projects}
              onLaunchPrompt={handleLaunchToolPrompt}
              onAttachAndSolve={handleAttachFromTool}
              onOpenCamera={() => {
                setMainView('chat');
                cameraInputRef.current?.click();
              }}
            />
          ) : mainView === 'notes' ? (
            <NotesSummariesView
              theme={settings.theme}
              onBack={() => setMainView('chat')}
              projects={projects}
              onLaunchPrompt={handleLaunchToolPrompt}
              onAttachNotesFile={handleAttachFromTool}
            />
          ) : mainView === 'quiz' ? (
            <QuizPracticeView
              theme={settings.theme}
              onBack={() => setMainView('chat')}
              projects={projects}
              onLaunchPrompt={handleLaunchToolPrompt}
              settings={settings}
            />
          ) : mainView === 'saved' ? (
            <SavedBookmarksView
              theme={settings.theme}
              onBack={() => setMainView('chat')}
              conversations={conversations}
              libraryItems={libraryItems}
              onToggleBookmarkMessage={handleToggleBookmarkMessage}
              onToggleBookmarkConversation={handleToggleBookmarkConversation}
              onOpenChat={(convId) => {
                setMainView('chat');
                setActiveId(convId);
              }}
              onDeleteLibraryItem={(id) => {
                setLibraryItems((prev) =>
                  prev.filter((item) => item.id !== id)
                );
                triggerToast('Saved item deleted', 'delete');
              }}
              onCopyText={(txt) => {
                navigator.clipboard.writeText(txt);
                triggerToast('Copied to clipboard', 'copy');
              }}
            />
          ) : mainView === 'progress' ? (
            <ProgressView
              theme={settings.theme}
              onBack={() => setMainView('chat')}
              conversations={conversations}
              projects={projects}
              scheduledTasks={scheduledTasks}
              libraryItems={libraryItems}
              settings={settings}
              onSelectProject={(projId) => {
                setActiveProjectId(projId);
                setActiveId('');
                setMainView('project');
              }}
              onSelectConversation={(convId) => {
                setMainView('chat');
                setActiveId(convId);
              }}
              onStartRevision={() =>
                handleLaunchToolPrompt(
                  'Give me a quick 5-minute revision quiz + key takeaways tailored to my class and board.'
                )
              }
            />
          ) : mainView === 'settings' ? (
            <SettingsModal
              isOpen={true}
              inlinePage={true}
              onClose={() => setMainView('chat')}
              settings={settings}
              onUpdateSettings={(newSettings) => {
                setSettings(newSettings);
              }}
              onClearAllData={handleClearAllData}
              onArchiveAllChats={() => {
                setConversations((prev) =>
                  prev.map((c) => ({ ...c, archived: true }))
                );
                setActiveId('');
                triggerToast('All chats archived', 'archive');
              }}
              onUnarchiveChat={(id) => {
                setConversations((prev) =>
                  prev.map((c) => (c.id === id ? { ...c, archived: false } : c))
                );
                triggerToast('Chat restored from archive', 'archive');
              }}
              archivedConversations={conversations.filter((c) => c.archived)}
              onExportChats={handleExportChats}
              onSubmitFeedback={() =>
                triggerToast('Feedback submitted', 'feedback')
              }
              onNotify={(msg) => triggerToast(msg, 'feedback')}
              initialSection={settingsSection}
            />
          ) : mainView === 'library' ? (
            <LibraryModal
              isOpen={true}
              inlinePage={true}
              onClose={() => setMainView('chat')}
              items={libraryItems}
              onAddItems={(newItems) =>
                setLibraryItems((prev) => [...newItems, ...prev])
              }
              onDeleteItem={(id) =>
                setLibraryItems((prev) => prev.filter((item) => item.id !== id))
              }
              onOpenChatFromItem={(convId) => {
                setMainView('chat');
                setActiveId(convId);
              }}
              theme={settings.theme}
            />
          ) : mainView === 'schedule' ? (
            <ScheduleModal
              isOpen={true}
              inlinePage={true}
              onClose={() => setMainView('chat')}
              tasks={scheduledTasks}
              onAddTask={(newTask) => {
                const created: ScheduledTask = {
                  ...newTask,
                  id: `sched-${Date.now()}`,
                  createdAt: Date.now(),
                };
                setScheduledTasks((prev) => [created, ...prev]);
                triggerActionToast(
                  `Scheduled "${created.title}" for ${created.time}`
                );
              }}
              onUpdateTask={(id, updates) => {
                Array.from(triggeredScheduleKeysRef.current).forEach((k) => {
                  if (k.startsWith(`${id}-`)) {
                    triggeredScheduleKeysRef.current.delete(k);
                  }
                });
                setScheduledTasks((prev) =>
                  prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
                );
                triggerActionToast('Schedule updated');
              }}
              onToggleTask={(id) => {
                setScheduledTasks((prev) =>
                  prev.map((t) =>
                    t.id === id ? { ...t, active: !t.active } : t
                  )
                );
              }}
              onDeleteTask={(id) => {
                setScheduledTasks((prev) => prev.filter((t) => t.id !== id));
              }}
              onRunTaskNow={(task) => {
                handleNewChat();
                setTimeout(() => {
                  sendMessage(task.prompt, [], '');
                }, 50);
              }}
              onTriggerTestNotification={(task) => {
                const sampleTask: ScheduledTask = task || {
                  id: 'test-sched',
                  title: 'Study Reminder Alert',
                  prompt:
                    'Give me a quick 3-question revision warm-up for my study session!',
                  frequency: 'daily',
                  time: new Date().toTimeString().slice(0, 5),
                  active: true,
                  createdAt: Date.now(),
                };
                triggerScheduleTaskNotification(sampleTask, false);
              }}
              theme={settings.theme}
            />
          ) : (
            <>
              {/* Center Scrollable Conversation Stream or Clean Welcome / Project Workspace Screen */}
              <div
                ref={chatScrollContainerRef}
                onScroll={handleChatScroll}
                className="relative flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-4 scroll-smooth"
              >
                {displayedMessages.length === 0 ? (
                  activeProject ? (
                    /* Subject / Project Workspace View */
                    <div className="max-w-3xl mx-auto pt-[max(0.75rem,env(safe-area-inset-top))] pb-6 space-y-5">
                      <input
                        ref={projFileInputRef}
                        type="file"
                        multiple
                        onChange={handleProjectWorkspaceFileChange}
                        className="hidden"
                      />

                      {/* Subject Folder Header with small Back Icon */}
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveProjectId(null);
                              setMainView('chat');
                            }}
                            title="Back to chat"
                            aria-label="Back to chat"
                            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                              isDark
                                ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                                : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
                            }`}
                          >
                            <ArrowLeft className="w-4 h-4" />
                          </button>
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: `${activeProject.color}20`,
                              color: activeProject.color,
                            }}
                          >
                            <FolderOpen className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h1 className="text-base sm:text-xl font-bold tracking-tight truncate">
                              {activeProject.name}
                            </h1>
                            <p className="text-xs text-[#9B9B9B] truncate">
                              {activeProject.description}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setProjectsModalOpen(true)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                            isDark
                              ? 'border-[#383838] hover:bg-[#2F2F2F] text-[#ECECEC]'
                              : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
                          }`}
                        >
                          All subjects
                        </button>
                      </div>

                      {/* Project Action Cards: Add Instructions & Add Files */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div
                          onClick={() => {
                            if (!editingProjInstructions) {
                              setProjInstDraft(
                                activeProject.customInstructions || ''
                              );
                              setEditingProjInstructions(true);
                            }
                          }}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                            isDark
                              ? 'bg-[#1B1B1B] border-[#2E2E2E] hover:border-[#424242]'
                              : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                              <SlidersHorizontal
                                className="w-4 h-4"
                                style={{ color: activeProject.color }}
                              />
                              <span>Add instructions</span>
                            </div>
                            <span className="text-[11px] text-[#10A37F] font-medium">
                              {activeProject.customInstructions ? 'Edit' : 'Set'}
                            </span>
                          </div>
                          <p className="text-xs text-[#9B9B9B] line-clamp-2">
                            {activeProject.customInstructions ||
                              'Tailor the way Sovix AI responds in this project'}
                          </p>
                        </div>

                        <div
                          onClick={() => projFileInputRef.current?.click()}
                          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                            isDark
                              ? 'bg-[#1B1B1B] border-[#2E2E2E] hover:border-[#424242]'
                              : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                              <Upload className="w-4 h-4 text-sky-400" />
                              <span>Project files</span>
                            </div>
                            <span className="text-[11px] text-[#9B9B9B] tabular-nums">
                              {activeProject.files?.length || 0} files
                            </span>
                          </div>
                          <p className="text-xs text-[#9B9B9B] line-clamp-2">
                            {activeProject.files && activeProject.files.length > 0
                              ? activeProject.files.map((f) => f.name).join(', ')
                              : 'Upload documents, code, or reference files for this project'}
                          </p>
                        </div>
                      </div>

                      {/* Uploaded Project Files Quick Pills */}
                      {activeProject.files && activeProject.files.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {activeProject.files.map((pf) => (
                            <div
                              key={pf.id}
                              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs ${
                                isDark
                                  ? 'bg-[#181A20] border-[#2C2E35] text-[#ECECEC]'
                                  : 'bg-white border-neutral-200 text-neutral-800'
                              }`}
                            >
                              <FileText className="w-3.5 h-3.5 text-[#4D6BFE] shrink-0" />
                              <span className="max-w-[150px] truncate font-medium">
                                {pf.name}
                              </span>
                              {pf.size ? (
                                <span className="text-[10px] text-[#8E939E]">
                                  {formatFileSize(pf.size)}
                                </span>
                              ) : null}
                              <button
                                type="button"
                                onClick={() =>
                                  setProjects((prev) =>
                                    prev.map((p) =>
                                      p.id === activeProject.id
                                        ? {
                                            ...p,
                                            files: (p.files || []).filter(
                                              (f) => f.id !== pf.id
                                            ),
                                          }
                                        : p
                                    )
                                  )
                                }
                                title="Remove project file"
                                className="p-0.5 rounded-full hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Inline Instructions Editor */}
                      {editingProjInstructions && (
                        <div
                          className={`p-4 rounded-2xl border space-y-3 ${
                            isDark
                              ? 'bg-[#171717] border-[#383838]'
                              : 'bg-white border-neutral-300'
                          }`}
                        >
                          <div className="text-xs font-semibold">
                            Project instructions for "{activeProject.name}"
                          </div>
                          <textarea
                            rows={3}
                            autoFocus
                            value={projInstDraft}
                            onChange={(e) => setProjInstDraft(e.target.value)}
                            placeholder="Set custom instructions for all chats inside this project..."
                            className={`w-full p-3 rounded-xl text-xs border focus:outline-none focus:border-[#10A37F] ${
                              isDark
                                ? 'bg-[#212121] border-[#333333] text-white'
                                : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                            }`}
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingProjInstructions(false)}
                              className="px-3 py-1.5 rounded-xl text-xs text-[#9B9B9B] hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setProjects((prev) =>
                                  prev.map((p) =>
                                    p.id === activeProject.id
                                      ? {
                                          ...p,
                                          customInstructions:
                                            projInstDraft.trim(),
                                        }
                                      : p
                                  )
                                );
                                setEditingProjInstructions(false);
                                triggerActionToast('Project instructions saved');
                              }}
                              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[#10A37F] text-white hover:opacity-90 cursor-pointer"
                            >
                              Save instructions
                            </button>
                          </div>
                        </div>
                      )}

                      {/* List of Chats in this Project */}
                      <div className="space-y-2 pt-2">
                        <div className="text-xs font-semibold uppercase tracking-wider text-[#9B9B9B]">
                          Chats in this project (
                          {
                            conversations.filter(
                              (c) =>
                                !c.archived && c.projectId === activeProject.id
                            ).length
                          }
                          )
                        </div>
                        {conversations.filter(
                          (c) => !c.archived && c.projectId === activeProject.id
                        ).length === 0 ? (
                          <div
                            className={`p-6 rounded-2xl border text-center text-xs text-[#9B9B9B] ${
                              isDark
                                ? 'bg-[#171717]/60 border-[#2A2A2A]'
                                : 'bg-neutral-50 border-neutral-200'
                            }`}
                          >
                            No chats in this project yet. Type a message in the box below to start a new chat in{' '}
                            <strong className="text-white">
                              {activeProject.name}
                            </strong>
                            !
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {conversations
                              .filter(
                                (c) =>
                                  !c.archived && c.projectId === activeProject.id
                              )
                              .map((c) => (
                                <button
                                  key={c.id}
                                  type="button"
                                  onClick={() => {
                                    setMainView('chat');
                                    setActiveId(c.id);
                                  }}
                                  className={`w-full flex items-center justify-between p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                                    isDark
                                      ? 'bg-[#1B1B1B] border-[#2E2E2E] hover:bg-[#242424]'
                                      : 'bg-white border-neutral-200 hover:bg-neutral-50'
                                  }`}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <MessageSquare
                                      className="w-4 h-4 shrink-0"
                                      style={{ color: activeProject.color }}
                                    />
                                    <div className="min-w-0">
                                      <div className="text-sm font-medium truncate">
                                        {c.title}
                                      </div>
                                      <div className="text-xs text-[#8E8E8E] truncate">
                                        {c.messages[c.messages.length - 1]
                                          ?.content || 'Empty chat'}
                                      </div>
                                    </div>
                                  </div>
                                  <ChevronRight className="w-4 h-4 text-[#8E8E8E] shrink-0" />
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : activePersona ? (
                    /* Custom GPT Welcome Screen (when a GPT is selected from Sidebar or Explore GPTs) */
                    <div className="h-full max-w-2xl mx-auto flex flex-col items-center justify-center py-8 px-4 text-center space-y-4">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#10A37F] to-emerald-700 text-white font-bold text-xl flex items-center justify-center shadow-lg">
                        {activePersona.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="space-y-1">
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                          {activePersona.name}
                        </h1>
                        <p className="text-xs text-[#9B9B9B]">
                          By {activePersona.author} • {activePersona.category}
                        </p>
                      </div>
                      <p className="text-xs sm:text-sm text-[#B4B4B4] max-w-md">
                        {activePersona.tagline}
                      </p>

                      {activePersona.starterPrompts.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-2">
                          {activePersona.starterPrompts.map((prompt, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => sendMessage(prompt, [], '')}
                              className={`p-3.5 rounded-2xl border text-left text-xs transition-all cursor-pointer ${
                                isDark
                                  ? 'bg-[#1B1B1B] border-[#2E2E2E] hover:border-[#10A37F] text-[#ECECEC]'
                                  : 'bg-neutral-50 border-neutral-200 hover:border-[#10A37F] text-neutral-800'
                              }`}
                            >
                              {prompt}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Sovix AI Clean Homepage matching mobile screenshot with continuous horizontal side-to-side splash */
                    <div className="h-full max-w-3xl mx-auto flex flex-col items-center justify-center px-4 py-8 select-none overflow-hidden">
                      <div className="flex flex-col items-center justify-center gap-4">
                        <OpenAILogo className="w-14 h-14 rounded-2xl" />
                        <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-center">
                          <span
                            className={`inline-block ${
                              isDark ? 'text-white' : 'text-neutral-900'
                            }`}
                          >
                            {HOME_GREETINGS[greetIdx](
                              settings.userName &&
                                !/^(student|creator)$/i.test(settings.userName.trim())
                                ? settings.userName.trim()
                                : 'friend'
                            )}
                          </span>
                        </h1>
                      </div>
                    </div>
                  )
                ) : (
              /* Active Conversation Stream - Tight DeepSeek-style spacing */
              <div className="w-full max-w-3xl mx-auto py-3 sm:py-4 space-y-2.5 sm:space-y-3 min-w-0">
                {displayedMessages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  const isEditingThis = editingMessageId === msg.id;
                  const matchesFindQuery =
                    findInChatOpen &&
                    findInChatQuery.trim().length > 0 &&
                    msg.content
                      .toLowerCase()
                      .includes(findInChatQuery.toLowerCase());

                  return (
                    <div
                      key={msg.id}
                      className={`group w-full min-w-0 flex flex-col transition-all ${
                        isUser ? 'items-end' : 'items-start'
                      } ${
                        matchesFindQuery
                          ? 'ring-2 ring-[#10A37F] bg-[#10A37F]/10 rounded-2xl p-2'
                          : ''
                      }`}
                    >
                      {isUser ? (
                        /* User Message Bubble - Full mobile word-wrapping support for very long messages */
                        <div className="max-w-[92%] sm:max-w-[78%] min-w-0 space-y-1.5">
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div className="flex flex-wrap justify-end gap-2">
                              {msg.attachments.map((att) =>
                                att.mimeType.startsWith('image/') && att.data ? (
                                  <img
                                    key={att.id}
                                    src={att.data}
                                    alt={att.name}
                                    onClick={() =>
                                      setLightboxImage({
                                        src: att.data,
                                        name: att.name,
                                      })
                                    }
                                    referrerPolicy="no-referrer"
                                    className={`max-h-56 rounded-2xl border object-cover cursor-zoom-in ${
                                      isDark
                                        ? 'border-[#2E323D]'
                                        : 'border-neutral-200'
                                    }`}
                                  />
                                ) : att.mimeType.startsWith('video/') && att.data ? (
                                  <video
                                    key={att.id}
                                    src={att.data}
                                    controls
                                    className={`max-h-56 rounded-2xl border ${
                                      isDark
                                        ? 'border-[#2E323D]'
                                        : 'border-neutral-200'
                                    }`}
                                  />
                                ) : (
                                  <div
                                    key={att.id}
                                    className={`flex items-center gap-2.5 px-3 py-2 rounded-2xl border text-xs ${
                                      isDark
                                        ? 'bg-[#1E2433] border-[#2D364C] text-[#ECECEC]'
                                        : 'bg-[#EFF4FF] border-[#D6E4FF] text-neutral-900'
                                    }`}
                                  >
                                    <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                                      <FileText className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="font-medium truncate max-w-[170px] sm:max-w-[220px]">
                                        {att.name}
                                      </div>
                                      <div className="text-[10px] opacity-70 uppercase">
                                        {att.name.split('.').pop() || 'FILE'}
                                        {att.size
                                          ? ` · ${formatFileSize(att.size)}`
                                          : ''}
                                      </div>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          )}

                          {isEditingThis ? (
                            <div
                              className={`w-[86vw] sm:w-[420px] max-w-full p-3 sm:p-3.5 rounded-2xl border ${
                                isDark
                                  ? 'bg-[#2F2F2F] border-[#444]'
                                  : 'bg-neutral-100 border-neutral-300'
                              }`}
                            >
                              <textarea
                                rows={4}
                                autoFocus
                                value={editingContent}
                                onChange={(e) =>
                                  setEditingContent(e.target.value)
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSaveEditedMessage(idx);
                                  } else if (e.key === 'Escape') {
                                    setEditingMessageId(null);
                                  }
                                }}
                                className="w-full bg-transparent text-sm focus:outline-none resize-none break-words [overflow-wrap:anywhere]"
                              />
                              <div className="flex justify-end gap-2 mt-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingMessageId(null)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#212121] text-[#B4B4B4] hover:text-white cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveEditedMessage(idx)}
                                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#10A37F] text-white hover:opacity-90 cursor-pointer"
                                >
                                  Send
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-end max-w-full min-w-0">
                              {msg.content.trim().length > 0 && (
                                <div
                                  onClick={() =>
                                    setActiveActionMessageId((prev) =>
                                      prev === msg.id ? null : msg.id
                                    )
                                  }
                                  className={`w-fit max-w-full px-4 sm:px-5 py-2.5 sm:py-3 rounded-3xl text-[15px] sm:text-[15.5px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] cursor-pointer transition-colors ${
                                    isDark
                                      ? 'bg-[#1E2433] text-[#ECECEC]'
                                      : 'bg-[#EFF4FF] text-[#111827]'
                                  }`}
                                >
                                  {msg.content}
                                </div>
                              )}

                              {/* User Message Bottom Action Bar: Takes 0px space unless clicked or hovered on desktop */}
                              <div
                                className={`items-center gap-1 mt-1 text-[#9B9B9B] transition-opacity duration-150 ${
                                  activeActionMessageId === msg.id ||
                                  copiedMessageId === msg.id
                                    ? 'flex'
                                    : 'hidden sm:group-hover:flex'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMessageId(msg.id);
                                    setEditingContent(msg.content);
                                  }}
                                  title="Edit message"
                                  className="p-1.5 rounded-lg hover:bg-[#2F2F2F] hover:text-white transition-colors cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(msg.content);
                                    setCopiedMessageId(msg.id);
                                    triggerToast('Copied to clipboard', 'copy');
                                    setTimeout(
                                      () => setCopiedMessageId(null),
                                      2000
                                    );
                                  }}
                                  title="Copy message"
                                  className="p-1.5 rounded-lg hover:bg-[#2F2F2F] hover:text-white transition-colors cursor-pointer"
                                >
                                  {copiedMessageId === msg.id ? (
                                    <Check className="w-3.5 h-3.5 text-[#10A37F]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleShareSingleMessage(msg)}
                                  title="Share message"
                                  className="p-1.5 rounded-lg hover:bg-[#2F2F2F] hover:text-white transition-colors cursor-pointer"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        /* Assistant Message Row matching clean DeepSeek/Sovix AI screenshot */
                        <div className="w-full max-w-full min-w-0 flex flex-col items-start">
                          <div className="w-full max-w-full min-w-0 overflow-hidden">
                            {/* Expandable "Thought for X seconds >" header */}
                            {idx === displayedMessages.length - 1 &&
                            isStreaming &&
                            !msg.content &&
                            !msg.attachments?.length ? (
                              <div
                                className={`flex items-center gap-2 mb-1 text-[13px] font-medium ${
                                  isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                                }`}
                              >
                                <span className="animate-pulse">
                                  {webSearchEnabled
                                    ? 'Searching & thinking...'
                                    : thinkHarder
                                    ? 'Thinking deeply...'
                                    : 'Thinking...'}
                                </span>
                              </div>
                            ) : (msg.content || msg.thought) ? (
                              <div className="mb-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedThoughtIds((prev) => ({
                                      ...prev,
                                      [msg.id]: !prev[msg.id],
                                    }))
                                  }
                                  className={`inline-flex items-center gap-1 text-[13px] font-medium transition-colors cursor-pointer ${
                                    isDark
                                      ? 'text-[#9CA3AF] hover:text-white'
                                      : 'text-[#6B7280] hover:text-neutral-900'
                                  }`}
                                >
                                  <span>
                                    Thought for {msg.thoughtDuration || 1} seconds
                                  </span>
                                  <ChevronRight
                                    className={`w-3.5 h-3.5 transition-transform duration-150 ${
                                      expandedThoughtIds[msg.id]
                                        ? 'rotate-90'
                                        : ''
                                    }`}
                                  />
                                </button>

                                {expandedThoughtIds[msg.id] && (
                                  <div
                                    className={`mt-2 pl-3 border-l-2 text-xs leading-relaxed whitespace-pre-wrap ${
                                      isDark
                                        ? 'border-[#2C2E35] text-[#9CA3AF]'
                                        : 'border-neutral-200 text-[#6B7280]'
                                    }`}
                                  >
                                    {msg.thought ||
                                      'Analyzed your question carefully and organized a clear, student-friendly answer.'}
                                  </div>
                                )}
                              </div>
                            ) : null}

                            {msg.content ? (
                              <MarkdownRenderer
                                content={msg.content}
                                messageId={msg.id}
                                theme={settings.theme}
                                onOpenCanvas={(artifact) =>
                                  setCanvasArtifact(artifact)
                                }
                              />
                            ) : null}

                            {/* Generated Images with Hover Download & Fullscreen Lightbox */}
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-3">
                                {msg.attachments.map((att) =>
                                  att.mimeType.startsWith('image/') ? (
                                    <div
                                      key={att.id}
                                      onClick={() =>
                                        setLightboxImage({
                                          src: att.data,
                                          name: att.name,
                                        })
                                      }
                                      className="relative group/img max-w-[360px] sm:max-w-[400px] w-full rounded-2xl overflow-hidden border border-white/10 bg-[#171717] shadow-lg cursor-zoom-in"
                                    >
                                      <img
                                        src={att.data}
                                        alt={att.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-auto max-h-[400px] object-cover block transition-transform duration-300 group-hover/img:scale-[1.01]"
                                      />
                                      <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover/img:opacity-100 transition-opacity duration-150">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setLightboxImage({
                                              src: att.data,
                                              name: att.name,
                                            });
                                          }}
                                          title="View fullscreen"
                                          className="p-2 rounded-full bg-black/65 hover:bg-black/85 text-white backdrop-blur-md border border-white/15 shadow-lg transition-colors cursor-pointer"
                                        >
                                          <Maximize2 className="w-4 h-4" />
                                        </button>
                                        <a
                                          href={att.data}
                                          download={att.name || 'studymate-image.jpg'}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            triggerToast('Image downloaded', 'download');
                                          }}
                                          title="Download image"
                                          className="p-2 rounded-full bg-black/65 hover:bg-black/85 text-white backdrop-blur-md border border-white/15 shadow-lg transition-colors cursor-pointer"
                                        >
                                          <Download className="w-4 h-4" />
                                        </a>
                                      </div>
                                    </div>
                                  ) : null
                                )}
                              </div>
                            )}

                            {/* Web Search Grounding Citations */}
                            {msg.sources && msg.sources.length > 0 && (
                              <div
                                className={`mt-4 pt-3 border-t flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs ${
                                  isDark
                                    ? 'border-[#2C2E35] text-[#9B9B9B]'
                                    : 'border-neutral-200 text-neutral-500'
                                }`}
                              >
                                <span className="font-medium flex items-center gap-1 text-[#4D6BFE]">
                                  <Globe className="w-3.5 h-3.5" />
                                  <span>Sources:</span>
                                </span>
                                {msg.sources
                                  .filter((src) => isSafeHttpUrl(src.uri))
                                  .map((src, sIdx) => (
                                    <a
                                      key={sIdx}
                                      href={src.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 hover:underline underline-offset-2 transition-colors"
                                    >
                                      <span className="truncate max-w-[180px]">
                                        {src.title}
                                      </span>
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                  ))}
                              </div>
                            )}

                            {/* Assistant Bottom Action Bar matching screenshot: Copy, Up, Down, Speaker, Forward (Left) + Regenerate (Far Right) */}
                            {(msg.content ||
                              (msg.attachments && msg.attachments.length > 0)) &&
                              !(
                                isStreaming &&
                                idx === displayedMessages.length - 1
                              ) && (
                              <div
                                className={`flex items-center justify-between w-full mt-3 pt-1 transition-opacity duration-200 ${
                                  isDark ? 'text-[#9CA3AF]' : 'text-[#6B7280]'
                                }`}
                              >
                                <div className="flex items-center gap-1 sm:gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(msg.content);
                                      setCopiedMessageId(msg.id);
                                      triggerToast('Copied to clipboard', 'copy');
                                      setTimeout(
                                        () => setCopiedMessageId(null),
                                        2000
                                      );
                                    }}
                                    title="Copy response"
                                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                      isDark
                                        ? 'hover:bg-[#1E1F23] hover:text-white'
                                        : 'hover:bg-neutral-100 hover:text-neutral-900'
                                    }`}
                                  >
                                    {copiedMessageId === msg.id ? (
                                      <Check className="w-[18px] h-[18px] text-[#4D6BFE]" />
                                    ) : (
                                      <Copy className="w-[18px] h-[18px]" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleFeedback(msg.id, 'up')}
                                    title="Good response"
                                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                      msg.feedback === 'up'
                                        ? 'text-[#4D6BFE] bg-[#4D6BFE]/12'
                                        : isDark
                                        ? 'hover:bg-[#1E1F23] hover:text-white'
                                        : 'hover:bg-neutral-100 hover:text-neutral-900'
                                    }`}
                                  >
                                    <ThumbsUp
                                      className={`w-[18px] h-[18px] ${
                                        msg.feedback === 'up'
                                          ? 'fill-current'
                                          : ''
                                      }`}
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleFeedback(msg.id, 'down')}
                                    title="Bad response"
                                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                      msg.feedback === 'down'
                                        ? 'text-red-400 bg-red-500/12'
                                        : isDark
                                        ? 'hover:bg-[#1E1F23] hover:text-white'
                                        : 'hover:bg-neutral-100 hover:text-neutral-900'
                                    }`}
                                  >
                                    <ThumbsDown
                                      className={`w-[18px] h-[18px] ${
                                        msg.feedback === 'down'
                                          ? 'fill-current'
                                          : ''
                                      }`}
                                    />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleReadAloud(msg)}
                                    title={
                                      speakingMessageId === msg.id
                                        ? 'Stop reading'
                                        : 'Read aloud'
                                    }
                                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                      speakingMessageId === msg.id
                                        ? 'text-[#4D6BFE]'
                                        : isDark
                                        ? 'hover:bg-[#1E1F23] hover:text-white'
                                        : 'hover:bg-neutral-100 hover:text-neutral-900'
                                    }`}
                                  >
                                    {loadingTtsId === msg.id ? (
                                      <Loader2 className="w-[18px] h-[18px] animate-spin text-[#4D6BFE]" />
                                    ) : speakingMessageId === msg.id ? (
                                      <VolumeX className="w-[18px] h-[18px]" />
                                    ) : (
                                      <Volume2 className="w-[18px] h-[18px]" />
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleShareSingleMessage(msg)}
                                    title="Share response"
                                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                      isDark
                                        ? 'hover:bg-[#1E1F23] hover:text-white'
                                        : 'hover:bg-neutral-100 hover:text-neutral-900'
                                    }`}
                                  >
                                    <Forward className="w-[18px] h-[18px]" />
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      activeConversation &&
                                      handleToggleBookmarkMessage(
                                        activeConversation.id,
                                        msg.id
                                      )
                                    }
                                    title={
                                      msg.bookmarked
                                        ? 'Remove bookmark'
                                        : 'Save to Bookmarks'
                                    }
                                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                      msg.bookmarked
                                        ? 'text-[#4D6BFE]'
                                        : isDark
                                        ? 'hover:bg-[#1E1F23] hover:text-white'
                                        : 'hover:bg-neutral-100 hover:text-neutral-900'
                                    }`}
                                  >
                                    <Bookmark
                                      className={`w-[18px] h-[18px] ${
                                        msg.bookmarked ? 'fill-current' : ''
                                      }`}
                                    />
                                  </button>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRegenerate(idx)}
                                  title="Regenerate response"
                                  className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                    isDark
                                      ? 'hover:bg-[#1E1F23] hover:text-white'
                                      : 'hover:bg-neutral-100 hover:text-neutral-900'
                                  }`}
                                >
                                  <RotateCw className="w-[18px] h-[18px]" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Floating Scroll-to-Bottom Button (appears on the side/bottom when scrolling messages) */}
          {showScrollBottomBtn && displayedMessages.length > 0 && (
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              title="Scroll to bottom"
              aria-label="Scroll to bottom"
              className={`absolute right-4 sm:right-7 bottom-28 sm:bottom-32 z-30 w-10 h-10 rounded-full border shadow-xl flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer ${
                isDark
                  ? 'bg-[#2A2A2A]/95 border-[#424242] text-white hover:bg-[#343434] shadow-black/60'
                  : 'bg-white/95 border-neutral-300 text-neutral-800 hover:bg-neutral-100 shadow-neutral-400/50'
              }`}
            >
              <ArrowDown className="w-5 h-5 text-[#10A37F] stroke-[2.5]" />
            </button>
          )}

          {/* Bottom Floating Composer Dock matching Sovix AI student screenshot */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!isDraggingFile) setIsDraggingFile(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFile(false);
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                enqueueChatFiles(e.dataTransfer.files);
              }
            }}
            className="w-full max-w-3xl mx-auto px-2.5 sm:px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-5 pt-1.5 sm:pt-2 shrink-0"
          >
            <div
              className={`rounded-[24px] sm:rounded-[28px] border px-3 sm:px-4 pt-3 sm:pt-3.5 pb-2.5 sm:pb-3 shadow-xl transition-colors ${
                isDraggingFile
                  ? 'border-[#4D6BFE] ring-2 ring-[#4D6BFE]/40 bg-[#4D6BFE]/10'
                  : isDark
                  ? 'bg-[#1E1F23] border-[#2C2E35]'
                  : 'bg-neutral-100 border-neutral-200'
              }`}
            >
              {/* Attachment Previews (ChatGPT style thumbnails) */}
              {(attachments.length > 0 || uploadingFiles) && (
                <div className="flex items-center gap-2.5 pb-3 overflow-x-auto pt-1.5">
                  {attachments.map((att) => {
                    const isImg = att.mimeType.startsWith('image/');
                    return (
                      <div key={att.id} className="relative shrink-0">
                        {isImg ? (
                          <img
                            src={att.data}
                            alt={att.name}
                            onClick={() =>
                              setLightboxImage({ src: att.data, name: att.name })
                            }
                            referrerPolicy="no-referrer"
                            className={`w-16 h-16 rounded-2xl object-cover cursor-zoom-in border ${
                              isDark ? 'border-[#383B44]' : 'border-neutral-300'
                            }`}
                          />
                        ) : (
                          <div
                            className={`h-16 max-w-[200px] rounded-2xl border px-3 flex items-center gap-2.5 ${
                              isDark
                                ? 'border-[#383B44] bg-[#121316] text-[#ECECEC]'
                                : 'border-neutral-300 bg-white text-neutral-900'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 flex items-center justify-center shrink-0">
                              <FileText className="w-5 h-5 text-[#4D6BFE]" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-medium max-w-[110px] truncate">
                                {att.name}
                              </div>
                              <div className="text-[10px] opacity-60 uppercase">
                                {att.name.split('.').pop() || 'FILE'}
                                {att.size ? ` · ${formatFileSize(att.size)}` : ''}
                              </div>
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setAttachments((prev) =>
                              prev.filter((a) => a.id !== att.id)
                            )
                          }
                          aria-label={`Remove ${att.name}`}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-neutral-800 text-white border border-white/25 flex items-center justify-center cursor-pointer shadow"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                  {uploadingFiles && (
                    <div
                      className={`w-16 h-16 rounded-2xl border flex items-center justify-center shrink-0 ${
                        isDark
                          ? 'border-[#383B44] bg-[#121316]'
                          : 'border-neutral-300 bg-white'
                      }`}
                    >
                      <Loader2 className="w-5 h-5 animate-spin text-[#4D6BFE]" />
                    </div>
                  )}
                </div>
              )}

              {(isListening || voiceMsg) && (
                <div className={`pb-1.5 text-xs ${isListening ? 'text-red-400' : 'text-amber-400'}`}>
                  {isListening ? 'Listening... release to stop' : voiceMsg}
                </div>
              )}

              {/* Multiline Auto-Expanding Textarea */}
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => handleInputChange(e.target.value)}
                onPaste={(e) => {
                  const files = e.clipboardData?.files;
                  if (files && files.length > 0) {
                    e.preventDefault();
                    enqueueChatFiles(files);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={isListening ? 'Listening...' : 'Type a message or hold to speak'}
                className={`w-full bg-transparent text-[15px] sm:text-[15.5px] leading-relaxed resize-none focus:outline-none max-h-36 sm:max-h-48 overflow-y-auto break-words [overflow-wrap:anywhere] ${
                  isDark
                    ? 'text-white placeholder-[#7A7E89]'
                    : 'text-neutral-900 placeholder-neutral-500'
                }`}
              />

              {/* Bottom Composer Toolbar matching screenshot: [Think] [Search] on Left, (+) and (Send) on Right */}
              <div className="flex items-center justify-between pt-2.5 sm:pt-3 mt-1 gap-1.5 sm:gap-2">
                {/* Left: (+) attach menu */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md,.json,.csv,.rtf,.ppt,.pptx,.xls,.xlsx,.js,.ts,.tsx,.py,.java,.c,.cpp,.html,.xml"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <input
                    ref={photoInputRef}
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <div className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => setAttachMenuOpen((o) => !o)}
                      title="Attach notes, files, or photos"
                      aria-label="Attach files or photos"
                      className={`w-10 h-10 rounded-full border transition-all duration-200 cursor-pointer flex items-center justify-center ${
                        attachMenuOpen
                          ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white shadow-lg shadow-[#4D6BFE]/30'
                          : isDark
                          ? 'border-[#383B44] bg-[#26282E] text-[#E5E7EB] hover:bg-[#2F323A]'
                          : 'border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-200'
                      }`}
                    >
                      <Plus
                        className={`w-5 h-5 transition-transform duration-200 ${
                          attachMenuOpen ? 'rotate-45' : 'rotate-0'
                        }`}
                      />
                    </button>

                    {attachMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-30"
                          onClick={() => setAttachMenuOpen(false)}
                        />
                        <div
                          style={{ transformOrigin: 'bottom left' }}
                          className={`absolute bottom-13 left-0 w-56 sm:w-60 max-w-[calc(100vw-2rem)] rounded-2xl border p-2 shadow-2xl z-40 space-y-1 animate-menu-pop-up backdrop-blur-xl ${
                            isDark
                              ? 'bg-[#1E1F23]/95 border-[#2C2E35] text-[#ECECEC] shadow-black/70'
                              : 'bg-white/95 border-neutral-200 text-neutral-900 shadow-neutral-400/30'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setAttachMenuOpen(false);
                              fileInputRef.current?.click();
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                              isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                            }`}
                          >
                            <div className="w-7 h-7 rounded-lg bg-sky-500/15 flex items-center justify-center shrink-0">
                              <FileText className="w-4 h-4 text-sky-400" />
                            </div>
                            <span>Add files (PDF, notes)</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setAttachMenuOpen(false);
                              photoInputRef.current?.click();
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                              isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                            }`}
                          >
                            <div className="w-7 h-7 rounded-lg bg-purple-500/15 flex items-center justify-center shrink-0">
                              <Images className="w-4 h-4 text-purple-400" />
                            </div>
                            <span>Add photos</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setAttachMenuOpen(false);
                              cameraInputRef.current?.click();
                            }}
                            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                              isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                            }`}
                          >
                            <div className="w-7 h-7 rounded-lg bg-pink-500/15 flex items-center justify-center shrink-0">
                              <Camera className="w-4 h-4 text-pink-400" />
                            </div>
                            <span>Take photo</span>
                          </button>

                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Right: hold-to-speak mic + Send / Stop */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      startVoice();
                    }}
                    onPointerUp={stopVoice}
                    onPointerLeave={stopVoice}
                    onPointerCancel={stopVoice}
                    onContextMenu={(e) => e.preventDefault()}
                    title="Hold to speak"
                    aria-label="Hold to speak"
                    style={{ touchAction: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
                    className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                      isListening
                        ? 'bg-red-500 border-red-500 text-white scale-110 animate-pulse'
                        : isDark
                        ? 'border-[#383B44] bg-[#26282E] text-[#E5E7EB] hover:bg-[#2F323A]'
                        : 'border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100'
                    }`}
                  >
                    <Mic className="w-5 h-5" />
                  </button>

                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={handleStopGenerating}
                      title="Stop generating"
                      aria-label="Stop generating"
                      className={`w-10 h-10 rounded-full flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer ${
                        isDark ? 'bg-white text-black' : 'bg-neutral-900 text-white'
                      }`}
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                    </button>
                  ) : (input.trim() || attachments.length > 0) ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (input.trim() || attachments.length > 0) {
                          sendMessage();
                        } else {
                          textareaRef.current?.focus();
                        }
                      }}
                      title="Send message"
                      aria-label="Send message"
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        input.trim() || attachments.length > 0
                          ? 'bg-[#4D6BFE] text-white hover:bg-[#3B59ED] shadow-md shadow-[#4D6BFE]/25'
                          : isDark
                          ? 'bg-[#26282E] border border-[#383B44] text-[#8E939E] hover:text-white'
                          : 'bg-white border border-neutral-300 text-neutral-400 hover:text-neutral-700'
                      }`}
                    >
                      <ArrowUp className="w-5 h-5 stroke-[2.3]" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>

            {displayedMessages.length > 0 && (
              <div className="text-center mt-2 text-[11px] text-[#7A7E89]">
                {APP_NAME} can make mistakes. Verify important study notes.
              </div>
            )}
          </div>
            </>
          )}
        </main>

        {/* Interactive Side-by-Side Code & HTML Preview Canvas Panel */}
        {canvasArtifact && (
          <CanvasPanel
            artifact={canvasArtifact}
            onClose={() => setCanvasArtifact(null)}
            onUpdateCode={(newCode) =>
              setCanvasArtifact({ ...canvasArtifact, code: newCode })
            }
            theme={settings.theme}
          />
        )}
      </div>

      {/* Share Sheet Modal */}
      <ShareModal
        isOpen={Boolean(shareModalData?.isOpen)}
        title={shareModalData?.title || 'Share'}
        shareText={shareModalData?.text || ''}
        onClose={() => setShareModalData(null)}
        theme={settings.theme}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deleteConfirmState?.isOpen)}
        title={deleteConfirmState?.title || 'Delete?'}
        description={deleteConfirmState?.description || ''}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirmState(null)}
        theme={settings.theme}
      />

      {/* Top-Visible Rename Chat Modal */}
      {renameChatState && (
        <div
          className="fixed inset-0 z-[130] flex items-start justify-center pt-16 sm:pt-24 bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-menu-pop-up"
          onClick={() => setRenameChatState(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = renameChatState.title.trim();
              if (trimmed) {
                setConversations((prev) =>
                  prev.map((c) =>
                    c.id === renameChatState.id ? { ...c, title: trimmed } : c
                  )
                );
                triggerToast('Chat renamed', 'success');
              }
              setRenameChatState(null);
            }}
            className={`w-full max-w-sm rounded-2xl border p-4 sm:p-5 shadow-2xl space-y-4 ${
              isDark
                ? 'bg-[#1B1C22] border-[#2C2E35] text-[#ECECEC]'
                : 'bg-white border-neutral-200 text-neutral-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Rename chat</h3>
              <button
                type="button"
                onClick={() => setRenameChatState(null)}
                className="p-1 rounded-lg text-[#9B9B9B] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              autoFocus
              value={renameChatState.title}
              onChange={(e) =>
                setRenameChatState({
                  ...renameChatState,
                  title: e.target.value,
                })
              }
              placeholder="Enter chat title..."
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-white'
                  : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameChatState(null)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
                  isDark
                    ? 'border-[#2C2E35] text-[#B4B4B4] hover:bg-[#23252C]'
                    : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!renameChatState.title.trim()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Library Modal (Saved Images, Videos, and Files) */}
      <LibraryModal
        isOpen={libraryModalOpen}
        onClose={() => setLibraryModalOpen(false)}
        items={libraryItems}
        onAddItems={(newItems) => {
          setLibraryItems((prev) => [...newItems, ...prev]);
          triggerToast('Added to library', 'success');
        }}
        onDeleteItem={(id) => {
          setLibraryItems((prev) => prev.filter((item) => item.id !== id));
          triggerToast('Item deleted', 'delete');
        }}
        theme={settings.theme}
      />

      {/* Projects Workspace Modal */}
      <ProjectsModal
        isOpen={projectsModalOpen}
        onClose={() => setProjectsModalOpen(false)}
        projects={projects}
        conversations={conversations}
        activeProjectId={activeProjectId}
        onSelectProject={(projId) => {
          setActiveProjectId(projId);
          setActiveId('');
          if (projId) {
            setMainView('project');
          } else {
            setMainView('chat');
          }
        }}
        onCreateProject={(newProj) => {
          const created: ProjectItem = {
            ...newProj,
            id: `proj-${Date.now()}`,
            files: [],
            createdAt: Date.now(),
          };
          setProjects((prev) => [created, ...prev]);
          setActiveProjectId(created.id);
          setActiveId('');
          setMainView('project');
          triggerToast('Project created', 'success');
        }}
        onUpdateProject={(projId, updates) => {
          setProjects((prev) =>
            prev.map((p) => (p.id === projId ? { ...p, ...updates } : p))
          );
          triggerToast('Project saved', 'success');
        }}
        onDeleteProject={(projId) => {
          handleRequestDeleteProject(projId);
        }}
        onSelectConversation={(convId) => {
          setMainView('chat');
          setActiveId(convId);
        }}
        theme={settings.theme}
      />

      {/* Scheduled Tasks Modal */}
      <ScheduleModal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        tasks={scheduledTasks}
        onAddTask={(newTask) => {
          const created: ScheduledTask = {
            ...newTask,
            id: `sched-${Date.now()}`,
            createdAt: Date.now(),
          };
          setScheduledTasks((prev) => [created, ...prev]);
          triggerToast(
            `Scheduled "${created.title}" for ${created.time}`,
            'success'
          );
        }}
        onUpdateTask={(id, updates) => {
          Array.from(triggeredScheduleKeysRef.current).forEach((k) => {
            if (k.startsWith(`${id}-`)) {
              triggeredScheduleKeysRef.current.delete(k);
            }
          });
          setScheduledTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
          );
          triggerToast('Schedule updated', 'success');
        }}
        onToggleTask={(id) => {
          setScheduledTasks((prev) =>
            prev.map((t) => (t.id === id ? { ...t, active: !t.active } : t))
          );
        }}
        onDeleteTask={(id) => {
          setScheduledTasks((prev) => prev.filter((t) => t.id !== id));
          triggerToast('Scheduled task deleted', 'delete');
        }}
        onRunTaskNow={(task) => {
          handleNewChat();
          setTimeout(() => {
            sendMessage(task.prompt, [], '');
          }, 50);
        }}
        onTriggerTestNotification={(task) => {
          const sampleTask: ScheduledTask = task || {
            id: 'test-sched',
            title: 'Scheduled Reminder Alert',
            prompt:
              'Give me a quick productive update for my scheduled task!',
            frequency: 'daily',
            time: new Date().toTimeString().slice(0, 5),
            active: true,
            createdAt: Date.now(),
          };
          triggerScheduleTaskNotification(sampleTask, false);
        }}
        theme={settings.theme}
      />

      {/* Scheduled Task Notification Popup Banner */}
      {feedbackOpen && (
        <div
          className="fixed inset-0 z-[250] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3"
          onClick={() => setFeedbackOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-3xl border p-5 shadow-2xl ${
              isDark
                ? 'bg-[#1E1F23] border-[#2C2E35] text-white'
                : 'bg-white border-neutral-200 text-neutral-900'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Send feedback</h3>
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="p-1.5 rounded-lg text-[#9B9B9B] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`mt-1 text-xs ${isDark ? 'text-[#9CA3AF]' : 'text-neutral-500'}`}>
              Tell the {APP_NAME} team what to improve. Your message is sent to them by email.
            </p>
            <textarea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value.slice(0, 2000))}
              rows={5}
              placeholder="Write your feedback here..."
              className={`mt-3 w-full rounded-2xl border px-3.5 py-3 text-sm resize-none focus:outline-none focus:border-[#4D6BFE] ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] placeholder-[#7A7E89]'
                  : 'bg-neutral-50 border-neutral-200 placeholder-neutral-400'
              }`}
            />
            {feedbackState === 'error' && (
              <div className="mt-2 text-xs text-red-400">
                Could not send right now. Please try again in a moment.
              </div>
            )}
            {feedbackState === 'sent' && (
              <div className="mt-2 text-xs text-emerald-400">
                Thank you! Your feedback was sent to the team.
              </div>
            )}
            <button
              type="button"
              disabled={!feedbackText.trim() || feedbackState === 'sending' || feedbackState === 'sent'}
              onClick={submitFeedback}
              className="mt-3 w-full rounded-full bg-[#4D6BFE] py-3 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              {feedbackState === 'sending' ? 'Sending...' : 'Send'}
            </button>
          </div>
        </div>
      )}

      {showOnboarding && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/70 backdrop-blur-sm p-5">
          <div
            className={`w-full max-w-sm rounded-3xl border p-6 shadow-2xl ${
              isDark
                ? 'bg-[#1E1F23] border-[#2C2E35] text-white'
                : 'bg-white border-neutral-200 text-neutral-900'
            }`}
          >
            <div className="flex flex-col items-center text-center gap-3">
              <OpenAILogo className="w-14 h-14" />
              <h2 className="text-xl font-semibold">Welcome to {APP_NAME}</h2>
              <p className={`text-sm ${isDark ? 'text-[#9CA3AF]' : 'text-neutral-500'}`}>
                Your study partner for homework, notes, quizzes and exams. What should I call you?
              </p>
            </div>
            <input
              autoFocus
              value={onboardName}
              onChange={(e) => setOnboardName(e.target.value.slice(0, 30))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && onboardName.trim()) finishOnboarding(onboardName);
              }}
              placeholder="Your name"
              className={`mt-5 w-full rounded-xl border px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#4D6BFE]/50 ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] placeholder-[#7A7E89]'
                  : 'bg-neutral-50 border-neutral-200 placeholder-neutral-400'
              }`}
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <select
                value={onboardClass}
                onChange={(e) => setOnboardClass(e.target.value)}
                className={`rounded-xl border px-3 py-2.5 text-[13px] focus:outline-none ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                }`}
              >
                {CLASS_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={onboardBoard}
                onChange={(e) => setOnboardBoard(e.target.value)}
                className={`rounded-xl border px-3 py-2.5 text-[13px] focus:outline-none ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                }`}
              >
                {BOARD_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <p className={`mt-1.5 text-[11px] ${isDark ? 'text-[#6B7080]' : 'text-neutral-400'}`}>
              Class and board help me follow your exact syllabus. You can change them later in Settings.
            </p>
            <button
              type="button"
              disabled={!onboardName.trim()}
              onClick={() => finishOnboarding(onboardName)}
              className="mt-4 w-full rounded-full bg-[#4D6BFE] py-3 text-sm font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => finishOnboarding('', false)}
              className={`mt-2 w-full py-2 text-xs cursor-pointer ${
                isDark ? 'text-[#7A7E89]' : 'text-neutral-400'
              }`}
            >
              Skip for now
            </button>
            <p className={`mt-2 text-center text-[11px] ${isDark ? 'text-[#6B7080]' : 'text-neutral-400'}`}>
              Next I will ask for microphone, camera and notification access so voice, scanning and study reminders work.
            </p>
          </div>
        </div>
      )}

      {dueScheduleNotifications.length > 0 && (
        <div className="fixed top-14 right-3 sm:right-5 left-3 sm:left-auto sm:w-96 z-50 space-y-2.5 pointer-events-none">
          {dueScheduleNotifications.map((item) => (
            <div
              key={item.id}
              className={`pointer-events-auto p-4 rounded-2xl border shadow-2xl animate-menu-pop-up ${
                isDark
                  ? 'bg-[#2F2F2F] border-[#424242] text-[#ECECEC] shadow-black/80'
                  : 'bg-white border-neutral-200 text-neutral-900 shadow-neutral-400/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <OpenAILogo className="w-8 h-8 rounded-lg shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-[#9B9B9B]">
                      {APP_NAME} · Scheduled task ({item.task.time})
                    </div>
                    <h4 className="text-sm font-semibold truncate mt-0.5">
                      {item.task.title}
                    </h4>
                    <p
                      className={`text-xs line-clamp-2 mt-0.5 ${
                        isDark ? 'text-[#B4B4B4]' : 'text-neutral-600'
                      }`}
                    >
                      {item.task.prompt}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDueScheduleNotifications((prev) =>
                      prev.filter((n) => n.id !== item.id)
                    )
                  }
                  className="p-1 rounded-lg text-[#9B9B9B] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-end gap-2 mt-3 pt-2.5 border-t border-[#424242]/60">
                <button
                  type="button"
                  onClick={() =>
                    setDueScheduleNotifications((prev) =>
                      prev.filter((n) => n.id !== item.id)
                    )
                  }
                  className="px-3 py-1.5 rounded-full text-xs text-[#B4B4B4] hover:text-white transition-colors cursor-pointer"
                >
                  Dismiss
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDueScheduleNotifications((prev) =>
                      prev.filter((n) => n.id !== item.id)
                    );
                    setScheduleModalOpen(false);
                    handleNewChat();
                    setTimeout(() => {
                      sendMessage(item.task.prompt, [], '');
                    }, 50);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-opacity cursor-pointer ${
                    isDark
                      ? 'bg-white text-black hover:opacity-90'
                      : 'bg-neutral-900 text-white hover:opacity-90'
                  }`}
                >
                  View conversation
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <OfflineIndicator />

      {/* Search Chats Modal (Ctrl+K) */}
      <SearchChatsModal
        isOpen={searchChatsModalOpen}
        onClose={() => setSearchChatsModalOpen(false)}
        conversations={conversations}
        onSelectConversation={(id) => {
          setMainView('chat');
          setActiveId(id);
        }}
        onNewChat={handleNewChat}
        theme={settings.theme}
      />

      {/* Keyboard Shortcuts Modal (Ctrl+/) */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      <KeyboardShortcutsModal
        isOpen={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
        theme={settings.theme}
      />

      {/* Fullscreen Image Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-menu-pop-up"
        >
          <div className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 flex items-center gap-2">
            <a
              href={lightboxImage.src}
              download={lightboxImage.name || 'studymate-image.png'}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-medium backdrop-blur-md transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download</span>
            </a>
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={lightboxImage.src}
            alt={lightboxImage.name}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85dvh] rounded-2xl object-contain shadow-2xl border border-white/10"
          />
        </div>
      )}
    </div>
  );
}
