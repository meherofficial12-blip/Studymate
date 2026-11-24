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

              {/* 3. Add to subject */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    setChatMenuProjectSubId((prev) =>
                      prev === conv.id ? null : conv.id
                    )
                  }
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-[#2C2F38]' : 'hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <FolderPlus className="w-4 h-4 text-amber-400" />
                    <span>Add to subject</span>
                  </div>
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform ${
                      isProjectSubOpen ? 'rotate-90' : ''
                    }`}
                  />
                </button>

                {isProjectSubOpen && (
                  <div className="ml-4 pl-2 border-l border-[#383B44] space-y-0.5 py-1 max-h-40 overflow-y-auto">
                    {projects.length === 0 ? (
                      <div className="px-2 py-1 text-[11px] text-[#8E939E]">
                        No subjects yet
                      </div>
                    ) : (
                      projects.map((proj) => {
                        const assigned = conv.projectId === proj.id;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => {
                              onAssignConversationProject(
                                conv.id,
                                assigned ? undefined : proj.id
                              );
                              setOpenChatMenuId(null);
                              setChatMenuProjectSubId(null);
                            }}
                            className={`w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-[11px] cursor-pointer ${
                              isDark
                                ? 'hover:bg-[#2C2F38]'
                                : 'hover:bg-neutral-100'
                            }`}
                          >
                            <span className="truncate">{proj.name}</span>
                            {assigned && (
                              <Check className="w-3.5 h-3.5 text-[#4D6BFE]" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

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

  return (
    <>
      {/* Mobile Dark Backdrop Overlay */}
      <div
        onClick={onToggle}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 md:hidden"
      />

      <aside
        className={`fixed md:static inset-y-0 left-0 w-[84vw] max-w-[296px] md:w-[272px] shrink-0 h-full flex flex-col justify-between select-none border-r transition-colors z-50 md:z-30 shadow-2xl md:shadow-none ${
          isDark
            ? 'bg-[#151619] border-[#25272E] text-[#ECECEC]'
            : 'bg-[#F9F9FA] border-neutral-200 text-neutral-900'
        }`}
      >
        {/* Top Sidebar Header */}
        <div className="p-2.5 pb-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0 pl-1">
              <OpenAILogo className="w-6 h-6 shrink-0" />
              <span className="text-sm font-semibold tracking-tight truncate">
                {APP_NAME}
              </span>
            </div>

            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onOpenSearchModal}
                title="Search chats (Ctrl+K)"
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  isDark
                    ? 'hover:bg-[#23252C] text-[#9CA3AF] hover:text-white'
                    : 'hover:bg-neutral-200/70 text-neutral-600'
                }`}
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onToggle}
                title="Close sidebar (Ctrl+Shift+S)"
                className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                  isDark
                    ? 'hover:bg-[#23252C] text-[#9CA3AF] hover:text-white'
                    : 'hover:bg-neutral-200/70 text-neutral-600'
                }`}
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Navigation: Student Tools, Subjects / Folders, & Chat History */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-4">
          {/* Student Tools List */}
          <div className="space-y-0.5">
            {toolNavButton(
              'homework',
              'Homework Help',
              <HelpCircle className="w-4 h-4" />
            )}
            {toolNavButton(
              'notes',
              'Notes & Summaries',
              <NotebookPen className="w-4 h-4" />
            )}
            {toolNavButton(
              'quiz',
              'Quiz / Practice',
              <ListChecks className="w-4 h-4" />
            )}
            {toolNavButton(
              'schedule',
              'Study Planner',
              <CalendarClock className="w-4 h-4" />,
              scheduledTasks.length > 0 ? (
                <span className="text-[11px] text-[#8E939E] tabular-nums">
                  {activeSchedulesCount}
                </span>
              ) : null
            )}
            {toolNavButton(
              'saved',
              'Saved / Bookmarks',
              <Bookmark className="w-4 h-4" />,
              savedCount > 0 ? (
                <span className="text-[11px] text-[#8E939E] tabular-nums">
                  {savedCount}
                </span>
              ) : null
            )}
            {toolNavButton(
              'progress',
              'Progress',
              <BarChart3 className="w-4 h-4" />
            )}
          </div>

          {/* Subjects / Folders */}
          <div className="space-y-0.5">
            <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-semibold tracking-wide text-[#8E939E]">
              <button
                type="button"
                onClick={() => setSubjectsCollapsed((c) => !c)}
                className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
              >
                <span>Subjects / Folders</span>
                {subjectsCollapsed ? (
                  <ChevronRight className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenNewProjectModal}
                title="New subject folder"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  isDark
                    ? 'hover:bg-[#23252C] text-[#9CA3AF] hover:text-white'
                    : 'hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {!subjectsCollapsed && (
              <>
                {projects.map((p) => {
                  const isSelected =
                    mainView === 'project' && activeProjectId === p.id;
                  const isExpanded = Boolean(
                    expandedProjects[p.id] || activeProjectId === p.id
                  );
                  const isMenuOpen = openProjectMenuId === p.id;
                  const isRenamingProj = editingProjectId === p.id;
                  const projChats = conversations.filter(
                    (c) => !c.archived && c.projectId === p.id
                  );

                  return (
                    <div key={p.id} className="space-y-0.5 relative">
                      <div
                        onClick={() => {
                          if (!isRenamingProj) {
                            onSelectProject(p.id);
                            closeIfMobile();
                          }
                        }}
                        className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
                          isSelected || isMenuOpen
                            ? isDark
                              ? 'bg-[#23252C] text-white font-medium'
                              : 'bg-neutral-200/90 text-neutral-900 font-medium'
                            : isDark
                            ? 'text-[#E4E6EB] hover:bg-[#1E2026]'
                            : 'text-neutral-700 hover:bg-neutral-200/60'
                        }`}
                      >
                        {isRenamingProj ? (
                          <div
                            className="flex items-center gap-1.5 w-full"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingProjectName}
                              onChange={(e) =>
                                setEditingProjectName(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter')
                                  handleSaveProjectRename(p.id);
                                if (e.key === 'Escape')
                                  setEditingProjectId(null);
                              }}
                              className={`w-full px-2 py-0.5 rounded text-xs border focus:outline-none focus:border-[#4D6BFE] ${
                                isDark
                                  ? 'bg-[#121316] border-[#383B44] text-white'
                                  : 'bg-white border-neutral-300 text-neutral-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveProjectRename(p.id)}
                              className="text-[#4D6BFE] p-0.5 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingProjectId(null)}
                              className="text-[#8E939E] p-0.5 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isSelected || isExpanded ? (
                                <FolderOpen
                                  className="w-4 h-4 shrink-0"
                                  style={{ color: p.color }}
                                />
                              ) : (
                                <Folder
                                  className="w-4 h-4 shrink-0"
                                  style={{ color: p.color }}
                                />
                              )}
                              <span className="truncate">{p.name}</span>
                              {projChats.length > 0 && (
                                <span className="text-[11px] text-[#8E939E] tabular-nums">
                                  {projChats.length}
                                </span>
                              )}
                            </div>

                            <div
                              className="flex items-center gap-0.5 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {projChats.length > 0 && (
                                <button
                                  type="button"
                                  onClick={(e) => toggleProjectExpand(p.id, e)}
                                  className="p-1 rounded-md text-[#8E939E] hover:text-white cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenChatMenuId(null);
                                  setOpenProjectMenuId((prev) =>
                                    prev === p.id ? null : p.id
                                  );
                                }}
                                title="Subject options"
                                className={`p-1 rounded-md transition-opacity cursor-pointer ${
                                  isMenuOpen
                                    ? 'opacity-100 text-white'
                                    : 'opacity-70 md:opacity-0 md:group-hover:opacity-100 text-[#8E939E] hover:text-white'
                                }`}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>

                      {isMenuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-[110] bg-black/45 backdrop-blur-[1px]"
                            onClick={() => setOpenProjectMenuId(null)}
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
                              <div className="flex items-center gap-2 min-w-0">
                                <Folder
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: p.color }}
                                />
                                <span className="text-xs font-semibold truncate">
                                  {p.name}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => setOpenProjectMenuId(null)}
                                className="p-1 rounded-lg text-[#8E939E] hover:text-white cursor-pointer shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenProjectMenuId(null);
                                onDeleteProject(p.id);
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-400 cursor-pointer ${
                                isDark
                                  ? 'hover:bg-red-500/15'
                                  : 'hover:bg-red-50'
                              }`}
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>Delete folder</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenProjectMenuId(null);
                                onSelectProject(p.id);
                                closeIfMobile();
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium cursor-pointer ${
                                isDark
                                  ? 'hover:bg-[#2C2F38]'
                                  : 'hover:bg-neutral-100'
                              }`}
                            >
                              <Plus className="w-4 h-4 text-[#4D6BFE]" />
                              <span>Open subject</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setOpenProjectMenuId(null);
                                setEditingProjectId(p.id);
                                setEditingProjectName(p.name);
                              }}
                              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium cursor-pointer ${
                                isDark
                                  ? 'hover:bg-[#2C2F38]'
                                  : 'hover:bg-neutral-100'
                              }`}
                            >
                              <Edit2 className="w-4 h-4 text-sky-400" />
                              <span>Rename folder</span>
                            </button>

                            <div className="px-3 py-1.5 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] text-[#8E939E]">
                                <Palette className="w-3 h-3" />
                                <span>Folder color</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {FOLDER_COLORS.map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => {
                                      onUpdateProject(p.id, { color: c });
                                      setOpenProjectMenuId(null);
                                    }}
                                    className={`w-4 h-4 rounded-full cursor-pointer transition-transform ${
                                      p.color === c
                                        ? 'scale-125 ring-2 ring-white'
                                        : 'opacity-80 hover:opacity-100'
                                    }`}
                                    style={{ backgroundColor: c }}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>
                        </>
                      )}

                      {isExpanded && projChats.length > 0 && (
                        <div
                          className={`ml-4 pl-2 border-l space-y-0.5 ${
                            isDark ? 'border-[#2B2D36]' : 'border-neutral-200'
                          }`}
                        >
                          {projChats
                            .slice(0, 10)
                            .map((conv) => renderChatRow(conv, true))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* Chat History Section */}
          <div className="space-y-2">
            <div className="px-2.5 pt-1 flex items-center justify-between text-[11px] font-semibold tracking-wide text-[#8E939E]">
              <button
                type="button"
                onClick={() => setHistoryCollapsed((c) => !c)}
                className="flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
              >
                <span>Chat History</span>
                {historyCollapsed ? (
                  <ChevronRight className="w-3 h-3" />
                ) : (
                  <ChevronDown className="w-3 h-3" />
                )}
              </button>
              <span className="tabular-nums">{filteredConversations.length}</span>
            </div>

            {!historyCollapsed && (
              <>

                {pinnedList.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-0.5 text-[11px] font-semibold text-[#8E939E]">
                      Pinned
                    </div>
                    {pinnedList.map((c) => renderChatRow(c))}
                  </div>
                )}

                {todayChats.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-0.5 text-[11px] font-semibold text-[#8E939E]">
                      Today
                    </div>
                    {todayChats.map((c) => renderChatRow(c))}
                  </div>
                )}

                {yesterdayChats.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-0.5 text-[11px] font-semibold text-[#8E939E]">
                      Yesterday
                    </div>
                    {yesterdayChats.map((c) => renderChatRow(c))}
                  </div>
                )}

                {previous7DaysChats.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-0.5 text-[11px] font-semibold text-[#8E939E]">
                      Previous 7 Days
                    </div>
                    {previous7DaysChats.map((c) => renderChatRow(c))}
                  </div>
                )}

                {previous30DaysChats.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-0.5 text-[11px] font-semibold text-[#8E939E]">
                      Previous 30 Days
                    </div>
                    {previous30DaysChats.map((c) => renderChatRow(c))}
                  </div>
                )}

                {olderChats.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-0.5 text-[11px] font-semibold text-[#8E939E]">
                      Older
                    </div>
                    {olderChats.map((c) => renderChatRow(c))}
                  </div>
                )}

                {filteredConversations.length === 0 && (
                  <div className="px-3 py-4 text-center text-xs text-[#8E939E]">
                    No chats yet
                  </div>
                )}

                {archivedList.length > 0 && (
                  <div className="pt-2 border-t border-[#25272E] space-y-1">
                    <button
                      type="button"
                      onClick={() => setShowArchivedDrawer((s) => !s)}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs text-[#8E939E] hover:text-white transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <Archive className="w-3.5 h-3.5" />
                        <span>Archived ({archivedList.length})</span>
                      </div>
                      {showArchivedDrawer ? (
                        <ChevronDown className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5" />
                      )}
                    </button>

                    {showArchivedDrawer && (
                      <div className="space-y-1 pl-2">
                        {archivedList.map((ac) => (
                          <div
                            key={ac.id}
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs ${
                              isDark
                                ? 'bg-[#1E2026] text-[#B4B4B4]'
                                : 'bg-neutral-200/60 text-neutral-700'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                onUnarchiveConversation(ac.id);
                                onSelectConversation(ac.id);
                                closeIfMobile();
                              }}
                              className="truncate text-left flex-1 hover:text-white cursor-pointer"
                            >
                              {ac.title}
                            </button>
                            <button
                              type="button"
                              onClick={() => onUnarchiveConversation(ac.id)}
                              title="Restore chat"
                              className="p-1 text-[#4D6BFE] hover:opacity-80 cursor-pointer shrink-0"
                            >
                              <ArchiveRestore className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Bottom Footer: ONLY Settings */}
        <div
          className={`relative p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] border-t ${
            isDark ? 'border-[#25272E]' : 'border-neutral-200'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              closeIfMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13.5px] transition-colors cursor-pointer ${
              mainView === 'settings'
                ? 'bg-[#4D6BFE] text-white font-medium'
                : isDark
                ? 'text-[#E4E6EB] hover:bg-[#1E2026]'
                : 'text-neutral-800 hover:bg-neutral-200/70'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Settings
                className={`w-4 h-4 ${
                  mainView === 'settings' ? 'text-white' : 'text-[#8E939E]'
                }`}
              />
              <span>Settings</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 opacity-60" />
          </button>
        </div>
      </aside>
    </>
  );
};
