import React, { useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Bookmark,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Edit2,
  Folder,
  FolderOpen,
  FolderPlus,
  HelpCircle,
  ListChecks,
  MoreHorizontal,
  NotebookPen,
  Palette,
  PanelLeftClose,
  Pin,
  Plus,
  Search,
  Settings,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import {
  Conversation,
  LibraryItem,
  ProjectItem,
  ScheduledTask,
  SettingsSectionId,
  UserSettings,
} from '../types';
import { APP_NAME } from '../constants';
import { OpenAILogo } from './OpenAILogo';

export type MainViewMode =
  | 'chat'
  | 'homework'
  | 'notes'
  | 'quiz'
  | 'schedule'
  | 'saved'
  | 'progress'
  | 'project'
  | 'library'
  | 'settings';

interface SidebarProps {
  onOpenFeedback?: () => void;
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  activeId: string;
  mainView: MainViewMode;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onRequestDeleteConversation: (conv: Conversation) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onTogglePinConversation: (id: string) => void;
  onArchiveConversation: (id: string) => void;
  onUnarchiveConversation: (id: string) => void;
  onShareConversationById: (conv: Conversation) => void;
  onAssignConversationProject: (
    convId: string,
    projectId: string | undefined
  ) => void;
  onOpenSearchModal: () => void;
  onOpenView: (view: MainViewMode) => void;
  onOpenNewProjectModal: () => void;
  onOpenSettings: (section?: SettingsSectionId) => void;
  onOpenShortcuts: () => void;
  onExportChats: () => void;
  libraryItems: LibraryItem[];
  projects: ProjectItem[];
  activeProjectId: string | null;
  onSelectProject: (projectId: string | null) => void;
  onUpdateProject: (projectId: string, updates: Partial<ProjectItem>) => void;
  onDeleteProject: (projectId: string) => void;
  scheduledTasks: ScheduledTask[];
  settings: UserSettings;
  savedCount: number;
}

const FOLDER_COLORS = [
  '#4D6BFE',
  '#10A37F',
  '#8B5CF6',
  '#F59E0B',
  '#EC4899',
  '#06B6D4',
  '#EF4444',
];

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  conversations,
  activeId,
  mainView,
  onSelectConversation,
  onNewChat,
  onOpenFeedback,
  onRequestDeleteConversation,
  onRenameConversation,
  onTogglePinConversation,
  onArchiveConversation,
  onUnarchiveConversation,
  onShareConversationById,
  onAssignConversationProject,
  onOpenSearchModal,
  onOpenView,
  onOpenNewProjectModal,
  onOpenSettings,
  projects,
  activeProjectId,
  onSelectProject,
  onUpdateProject,
  onDeleteProject,
  scheduledTasks,
  settings,
  savedCount,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [expandedProjects, setExpandedProjects] = useState<
    Record<string, boolean>
  >({});
  const [subjectsCollapsed, setSubjectsCollapsed] = useState(false);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);

  // Context menu states for Chat rows and Subject folders
  const [openChatMenuId, setOpenChatMenuId] = useState<string | null>(null);
  const [chatMenuProjectSubId, setChatMenuProjectSubId] = useState<
    string | null
  >(null);
  const [openProjectMenuId, setOpenProjectMenuId] = useState<string | null>(
    null
  );
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editingProjectName, setEditingProjectName] = useState('');
  const [showArchivedDrawer, setShowArchivedDrawer] = useState(false);
  const [query, setQuery] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Press & hold (long-press) support for chat options on mobile & desktop
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPressRef = useRef(false);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const startLongPress = (convId: string) => {
    clearLongPressTimer();
    didLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(() => {
      didLongPressRef.current = true;
      setOpenProjectMenuId(null);
      setChatMenuProjectSubId(null);
      setOpenChatMenuId(convId);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(25);
        } catch {}
      }
    }, 420);
  };

  if (!isOpen) return null;

  const isDark = settings.theme === 'dark';

  const toggleProjectExpand = (projId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedProjects((prev) => ({ ...prev, [projId]: !prev[projId] }));
  };

  const archivedList = conversations.filter((c) => c.archived);

  const filteredConversations = conversations.filter((c) => !c.archived);

  const pinnedList = filteredConversations.filter((c) => c.pinned);
  const unpinnedList = filteredConversations.filter((c) => !c.pinned);

  const now = Date.now();
  const oneDay = 1000 * 60 * 60 * 24;

  const todayChats = unpinnedList.filter((c) => now - c.updatedAt < oneDay);
  const yesterdayChats = unpinnedList.filter(
    (c) => now - c.updatedAt >= oneDay && now - c.updatedAt < oneDay * 2
  );
  const previous7DaysChats = unpinnedList.filter(
    (c) => now - c.updatedAt >= oneDay * 2 && now - c.updatedAt < oneDay * 7
  );
  const previous30DaysChats = unpinnedList.filter(
    (c) => now - c.updatedAt >= oneDay * 7 && now - c.updatedAt < oneDay * 30
  );
  const olderChats = unpinnedList.filter(
    (c) => now - c.updatedAt >= oneDay * 30
  );

  const handleStartRename = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setOpenChatMenuId(null);
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const handleSaveRename = (id: string) => {
    if (editingTitle.trim()) {
      onRenameConversation(id, editingTitle.trim());
    }
    setEditingId(null);
  };

  const handleSaveProjectRename = (projId: string) => {
    if (editingProjectName.trim()) {
      onUpdateProject(projId, { name: editingProjectName.trim() });
    }
    setEditingProjectId(null);
  };

  const closeIfMobile = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      onToggle();
    }
  };

  const renderChatRow = (conv: Conversation, compact = false) => {
    const isActive = mainView === 'chat' && conv.id === activeId;
    const isEditing = editingId === conv.id;
    const isMenuOpen = openChatMenuId === conv.id;
    const isProjectSubOpen = chatMenuProjectSubId === conv.id;

    return (
      <div key={conv.id} className="relative">
        <div
          onTouchStart={() => {
            if (!isEditing) startLongPress(conv.id);
          }}
          onTouchEnd={() => clearLongPressTimer()}
          onTouchMove={() => clearLongPressTimer()}
          onTouchCancel={() => clearLongPressTimer()}
          onMouseDown={() => {
            if (!isEditing) startLongPress(conv.id);
          }}
          onMouseUp={() => clearLongPressTimer()}
          onMouseLeave={() => clearLongPressTimer()}
          onContextMenu={(e) => {
            e.preventDefault();
            clearLongPressTimer();
            setOpenProjectMenuId(null);
            setChatMenuProjectSubId(null);
            setOpenChatMenuId((prev) => (prev === conv.id ? null : conv.id));
          }}
          onClick={() => {
            if (didLongPressRef.current) {
              didLongPressRef.current = false;
              return;
            }
            if (!isEditing) {
              onSelectConversation(conv.id);
              closeIfMobile();
            }
          }}
          className={`group relative flex items-center justify-between ${
            compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
          } rounded-xl cursor-pointer transition-colors select-none ${
            isActive || isMenuOpen
              ? isDark
                ? 'bg-[#23252C] text-white font-medium'
                : 'bg-neutral-200/90 text-neutral-900 font-medium'
              : isDark
              ? 'text-[#E4E6EB] hover:bg-[#1E2026]'
              : 'text-neutral-700 hover:bg-neutral-200/50'
          }`}
        >
          {isEditing ? (
            <div
              className="flex items-center gap-1.5 w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                type="text"
                value={editingTitle}
                onChange={(e) => setEditingTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveRename(conv.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
                autoFocus
                className={`w-full px-2 py-0.5 rounded text-xs border focus:outline-none focus:border-[#4D6BFE] ${
                  isDark
                    ? 'bg-[#121316] border-[#383B44] text-white'
                    : 'bg-white border-neutral-300 text-neutral-900'
                }`}
              />
              <button
                type="button"
                onClick={() => handleSaveRename(conv.id)}
                className="text-[#4D6BFE] p-0.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="text-[#8E939E] p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <>
              <span className="truncate pr-8 flex items-center gap-2 min-w-0">
                {conv.pinned && (
                  <Pin className="w-3 h-3 text-[#4D6BFE] shrink-0 fill-current" />
                )}
                <span className="truncate">{conv.title}</span>
              </span>

              {/* Clean 3-dot button ONLY — opens menu with Pin & Delete Chat */}
              <div
                className={`absolute right-1.5 flex items-center transition-opacity ${
                  isMenuOpen
                    ? 'opacity-100'
                    : 'opacity-75 md:opacity-0 md:group-hover:opacity-100'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenProjectMenuId(null);
                    setChatMenuProjectSubId(null);
                    setOpenChatMenuId((prev) =>
                      prev === conv.id ? null : conv.id
                    );
                  }}
                  title="Chat options"
                  aria-label="Chat options"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    isDark
                      ? 'text-[#8E939E] hover:text-white hover:bg-white/10'
                      : 'text-neutral-500 hover:text-neutral-900 hover:bg-black/5'
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Top-Anchored Context Popup Menu on 3-Dot Click or Long-Press (Always visible at top) */}
        {isMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-[110] bg-black/45 backdrop-blur-[1px]"
              onClick={() => {
                setOpenChatMenuId(null);
                setChatMenuProjectSubId(null);
              }}
            />
            <div
              onClick={(e) => e.stopPropagation()}
              className={`fixed top-14 left-3 right-3 sm:left-4 sm:right-auto sm:w-64 max-w-[290px] mx-auto sm:mx-0 rounded-2xl border p-2 shadow-2xl z-[120] space-y-1 animate-menu-pop-up ${
                isDark
                  ? 'bg-[#1D1E25] border-[#323540] text-[#ECECEC] shadow-black/80'
                  : 'bg-white border-neutral-200 text-neutral-900 shadow-neutral-400/30'
              }`}
            >
              <div
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 mb-1 border-b ${
                  isDark ? 'border-[#2C2F3A]' : 'border-neutral-200'
                }`}
              >
                <span className="text-xs font-semibold truncate">
                  {conv.title}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOpenChatMenuId(null);
                    setChatMenuProjectSubId(null);
                  }}
                  className="p-1 rounded-lg text-[#8E939E] hover:text-white cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 4. Share */}
              <button
                type="button"
                onClick={() => {
                  setOpenChatMenuId(null);
                  onShareConversationById(conv);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#2C2F38]' : 'hover:bg-neutral-100'
                }`}
              >
                <Share2 className="w-4 h-4 text-emerald-400" />
                <span>Share</span>
              </button>

              {/* 5. Rename */}
              <button
                type="button"
                onClick={(e) => handleStartRename(conv, e)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#2C2F38]' : 'hover:bg-neutral-100'
                }`}
              >
                <Edit2 className="w-4 h-4 text-sky-400" />
                <span>Rename</span>
              </button>

              {/* 2. Pin chat */}
              <button
                type="button"
                onClick={() => {
                  setOpenChatMenuId(null);
                  onTogglePinConversation(conv.id);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#2C2F38]' : 'hover:bg-neutral-100'
                }`}
              >
                <Pin className="w-4 h-4 text-[#4D6BFE]" />
                <span>{conv.pinned ? 'Unpin chat' : 'Pin chat'}</span>
              </button>

              {/* Archive */}
              <button
                type="button"
                onClick={() => {
                  setOpenChatMenuId(null);
                  if (conv.archived) onUnarchiveConversation(conv.id);
                  else onArchiveConversation(conv.id);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#2C2F38]' : 'hover:bg-neutral-100'
                }`}
              >
                <Archive className="w-4 h-4 text-[#8E939E]" />
                <span>{conv.archived ? 'Unarchive' : 'Archive'}</span>
              </button>

              {/* 1. Delete */}
              <button
                type="button"
                onClick={() => {
                  setOpenChatMenuId(null);
                  onRequestDeleteConversation(conv);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-red-500/15' : 'hover:bg-red-50'
                }`}
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Chat</span>
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const activeSchedulesCount = scheduledTasks.filter((t) => t.active).length;

  const toolNavButton = (
    view: MainViewMode,
    label: string,
    icon: React.ReactNode,
    badge?: React.ReactNode
  ) => {
    const active = mainView === view;
    return (
      <button
        type="button"
        onClick={() => {
          onOpenView(view);
          closeIfMobile();
        }}
        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
          active
            ? isDark
              ? 'bg-[#23252C] text-white font-medium'
              : 'bg-neutral-200/90 text-neutral-900 font-medium'
            : isDark
            ? 'text-[#E4E6EB] hover:bg-[#1E2026]'
            : 'text-neutral-700 hover:bg-neutral-200/60'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`shrink-0 ${
              active ? 'text-[#4D6BFE]' : 'text-[#8E939E]'
            }`}
          >
            {icon}
          </span>
          <span className="truncate">{label}</span>
        </div>
        {badge}
      </button>
    );
  };

  const q = query.trim().toLowerCase();
  const searchResults = q
    ? conversations.filter(
        (c) =>
          !c.archived &&
          ((c.title || '').toLowerCase().includes(q) ||
            c.messages.some((m) => (m.content || '').toLowerCase().includes(q)))
      )
    : [];

  const section = (label: string, list: Conversation[]) =>
    list.length > 0 ? (
      <div className="space-y-0.5" key={label}>
        <div className="px-2.5 py-1 text-[11px] font-semibold text-[#8E939E]">
          {label}
        </div>
        {list.map((c) => renderChatRow(c))}
      </div>
    ) : null;

  const userName =
    settings.userName && !/^student$/i.test(settings.userName.trim())
      ? settings.userName.trim()
      : 'Student';

  return (
    <>
      {/* Mobile backdrop */}
      <div
        onClick={onToggle}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
      />

      <aside
        className={`fixed md:static inset-y-0 left-0 w-[84vw] max-w-[320px] md:w-[290px] shrink-0 h-full flex flex-col select-none border-r transition-colors z-50 md:z-30 shadow-2xl md:shadow-none ${
          isDark
            ? 'bg-[#101114] border-[#25272E] text-[#ECECEC]'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        {/* Search chat content */}
        <div className="p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div
            className={`flex items-center gap-2 rounded-full px-4 h-11 ${
              isDark ? 'bg-[#1C1E24]' : 'bg-[#F3F3F4]'
            }`}
          >
            <Search className="w-5 h-5 text-[#8E939E] shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chat content..."
              className="flex-1 min-w-0 bg-transparent outline-none text-[15px] placeholder-[#8E939E]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-[#8E939E] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Chat history */}
        <div className="flex-1 overflow-y-auto px-2.5 pb-2">
          {q ? (
            searchResults.length > 0 ? (
              <div className="space-y-0.5">
                {searchResults.map((c) => renderChatRow(c))}
              </div>
            ) : (
              <div className="pt-16 text-center text-sm text-[#8E939E]">
                No matching chats
              </div>
            )
          ) : filteredConversations.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 pb-16">
              <div className="text-xl font-semibold">No chat yet</div>
              <p className="mt-2 text-[15px] text-[#8E939E] leading-relaxed">
                Your chat with {APP_NAME} will be displayed here.
              </p>
              <button
                type="button"
                onClick={() => {
                  onNewChat();
                  closeIfMobile();
                }}
                className="mt-5 px-6 py-3 rounded-full bg-[#4D6BFE] text-white text-base font-semibold hover:bg-[#3B59ED] cursor-pointer"
              >
                New chat
              </button>
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {section('Pinned', pinnedList)}
              {section('Today', todayChats)}
              {section('Yesterday', yesterdayChats)}
              {section('Previous 7 Days', previous7DaysChats)}
              {section('Previous 30 Days', previous30DaysChats)}
              {section('Older', olderChats)}
            </div>
          )}

          {archivedList.length > 0 && showArchivedDrawer && (
            <div className="mt-3 pt-2 border-t border-[#25272E] space-y-1">
              <div className="px-2.5 py-1 text-[11px] font-semibold text-[#8E939E]">
                Archived
              </div>
              {archivedList.map((ac) => (
                <div
                  key={ac.id}
                  className={`flex items-center justify-between px-2.5 py-2 rounded-xl text-sm ${
                    isDark ? 'bg-[#1E2026]' : 'bg-neutral-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onUnarchiveConversation(ac.id);
                      onSelectConversation(ac.id);
                      closeIfMobile();
                    }}
                    className="truncate text-left flex-1 cursor-pointer"
                  >
                    {ac.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUnarchiveConversation(ac.id)}
                    title="Restore chat"
                    className="p-1 text-[#4D6BFE] cursor-pointer shrink-0"
                  >
                    <ArchiveRestore className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User row */}
        <div
          className={`relative px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center justify-between ${
            isDark ? 'border-t border-[#25272E]' : ''
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#6F8796] text-white flex items-center justify-center text-lg font-medium shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            <span className="text-[15px] truncate">{userName}</span>
          </div>
          <button
            type="button"
            onClick={() => setUserMenuOpen((o) => !o)}
            aria-label="More"
            className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              isDark ? 'hover:bg-[#1E2026] text-[#9CA3AF]' : 'hover:bg-neutral-100 text-neutral-500'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-[60]" onClick={() => setUserMenuOpen(false)} />
              <div
                className={`absolute right-3 bottom-16 w-56 rounded-2xl border p-1.5 shadow-2xl z-[70] ${
                  isDark
                    ? 'bg-[#1E1F23] border-[#2C2E35] text-[#ECECEC]'
                    : 'bg-white border-neutral-200 text-neutral-900'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onOpenSettings();
                    closeIfMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm cursor-pointer ${
                    isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                  }`}
                >
                  <Settings className="w-4 h-4 text-[#8E939E]" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    onOpenFeedback?.();
                    closeIfMobile();
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm cursor-pointer ${
                    isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 text-[#8E939E]" />
                  <span>Send feedback</span>
                </button>
                {archivedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      setShowArchivedDrawer((v) => !v);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm cursor-pointer ${
                      isDark ? 'hover:bg-[#2A2C32]' : 'hover:bg-neutral-100'
                    }`}
                  >
                    <Archive className="w-4 h-4 text-[#8E939E]" />
                    <span>Archived chats ({archivedList.length})</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
};
