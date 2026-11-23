import React, { useRef, useState } from 'react';
import {
  Check,
  Edit3,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  MessageSquare,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Attachment, Conversation, ProjectItem } from '../types';

interface ProjectsModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectItem[];
  conversations: Conversation[];
  activeProjectId: string | null;
  onSelectProject: (projectId: string | null) => void;
  onCreateProject: (
    project: Omit<ProjectItem, 'id' | 'createdAt' | 'files'>
  ) => void;
  onUpdateProject?: (
    projectId: string,
    updates: Partial<ProjectItem>
  ) => void;
  onDeleteProject: (projectId: string) => void;
  onSelectConversation: (convId: string) => void;
  theme: 'dark' | 'light';
}

export const PROJECT_COLORS = [
  '#10A37F',
  '#3B82F6',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#14B8A6',
  '#EF4444',
];

const PROJECT_TEMPLATES = [
  {
    name: 'Writing',
    desc: 'Blog posts, essays, scripts, and polished copywriting',
    instructions:
      'Write with crisp, engaging prose. Avoid generic AI filler words. Match the requested tone and provide structured outlines when helpful.',
    color: '#EC4899',
  },
  {
    name: 'Coding & App Dev',
    desc: 'Full-stack architecture, React/TypeScript, and debugging',
    instructions:
      'Write production-ready, modular, strongly-typed code. Always explain root causes when debugging and provide complete code blocks.',
    color: '#10A37F',
  },
  {
    name: 'Research & Study',
    desc: 'Exam prep, paper summaries, and deep concept breakdowns',
    instructions:
      'Break down complex topics step-by-step using real-world analogies, bullet points, and quick summary tables.',
    color: '#3B82F6',
  },
  {
    name: 'Startup & Business',
    desc: 'Product strategy, pitch decks, and growth metrics',
    instructions:
      'Focus on actionable unit economics, high-conversion messaging, and practical execution roadmaps.',
    color: '#F59E0B',
  },
];

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  isOpen,
  onClose,
  projects,
  conversations,
  activeProjectId,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onDeleteProject,
  onSelectConversation,
  theme,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [editingInstructionsProjId, setEditingInstructionsProjId] = useState<
    string | null
  >(null);
  const [tempInstructions, setTempInstructions] = useState('');
  const fileUploadRef = useRef<HTMLInputElement>(null);
  const [uploadTargetProjId, setUploadTargetProjId] = useState<string | null>(
    null
  );

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateProject({
      name: name.trim(),
      description:
        description.trim() ||
        'Keep chats, files, and custom instructions in one place.',
      customInstructions: customInstructions.trim(),
      color,
    });
    setName('');
    setDescription('');
    setCustomInstructions('');
    onClose();
  };

  const handleProjectFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !uploadTargetProjId || !onUpdateProject)
      return;

    const targetProj = projects.find((p) => p.id === uploadTargetProjId);
    if (!targetProj) return;

    const uploaded: Attachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const dataUrl: string = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(f);
      });
      uploaded.push({
        id: `pfile-${Date.now()}-${i}`,
        name: f.name,
        mimeType: f.type || 'application/octet-stream',
        data: dataUrl,
        size: f.size,
      });
    }

    onUpdateProject(uploadTargetProjId, {
      files: [...(targetProj.files || []), ...uploaded],
    });
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4">
      <div
        className={`w-full max-w-3xl rounded-3xl border overflow-hidden shadow-2xl flex flex-col max-h-[90dvh] ${
          isDark
            ? 'bg-[#212121] border-[#333333] text-[#ECECEC]'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        {/* Header — Create & Manage Projects */}
        <div
          className={`flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b ${
            isDark ? 'border-[#2E2E2E]' : 'border-neutral-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${color}20`, color }}
            >
              <FolderPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-semibold leading-tight">
                Create or Manage Projects
              </h2>
              <p className="text-xs text-[#9B9B9B]">
                Keep chats, files, and custom instructions together in your project workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#2F2F2F] text-[#9B9B9B]' : 'hover:bg-neutral-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={fileUploadRef}
          type="file"
          multiple
          onChange={handleProjectFileUpload}
          className="hidden"
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* New Project Creation Card */}
          <form
            onSubmit={handleCreate}
            className={`p-5 rounded-2xl border space-y-4 ${
              isDark
                ? 'bg-[#171717] border-[#333333]'
                : 'bg-neutral-50 border-neutral-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Folder className="w-4 h-4" style={{ color }} />
                <h3 className="text-sm font-semibold">New project</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                      color === c ? 'scale-125 ring-2 ring-white/70' : ''
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Quick Starter Chips ("What's this project about?") */}
            <div className="flex flex-wrap gap-1.5">
              {PROJECT_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.name}
                  type="button"
                  onClick={() => {
                    setName(tpl.name);
                    setDescription(tpl.desc);
                    setCustomInstructions(tpl.instructions);
                    setColor(tpl.color);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#212121] border-[#333333] text-[#B4B4B4] hover:text-white hover:border-[#4A4A4A]'
                      : 'bg-white border-neutral-200 text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-[#10A37F]" />
                  <span>{tpl.name}</span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Project name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Birthday Party Planning or React SaaS"
                  className={`w-full px-3.5 py-2 rounded-xl text-xs sm:text-sm border focus:outline-none focus:border-[#10A37F] ${
                    isDark
                      ? 'bg-[#212121] border-[#333333] text-white'
                      : 'bg-white border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What are you working on in this project?"
                  className={`w-full px-3.5 py-2 rounded-xl text-xs sm:text-sm border focus:outline-none focus:border-[#10A37F] ${
                    isDark
                      ? 'bg-[#212121] border-[#333333] text-white'
                      : 'bg-white border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Custom instructions for this project
              </label>
              <textarea
                rows={2}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="How should StudyMate respond inside this project? (e.g. subject, grade level, tone, step-by-step)"
                className={`w-full p-3 rounded-xl text-xs border focus:outline-none focus:border-[#10A37F] ${
                  isDark
                    ? 'bg-[#212121] border-[#333333] text-white'
                    : 'bg-white border-neutral-300 text-neutral-900'
                }`}
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[#10A37F] text-white hover:opacity-90 cursor-pointer shadow-md"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create project</span>
              </button>
            </div>
          </form>

          {/* Existing Projects List */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9B9B9B]">
              Your Projects ({projects.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {projects.map((proj) => {
                const isSelected = activeProjectId === proj.id;
                const projChats = conversations.filter(
                  (c) => !c.archived && c.projectId === proj.id
                );
                const isEditingInst = editingInstructionsProjId === proj.id;

                return (
                  <div
                    key={proj.id}
                    className={`p-5 rounded-2xl border flex flex-col justify-between transition-all ${
                      isSelected
                        ? 'border-[#10A37F] bg-[#10A37F]/5'
                        : isDark
                        ? 'bg-[#171717] border-[#2E2E2E]'
                        : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FolderOpen
                            className="w-5 h-5 shrink-0"
                            style={{ color: proj.color }}
                          />
                          <h3 className="font-semibold text-base truncate">
                            {proj.name}
                          </h3>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProject(proj.id);
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#10A37F] text-white hover:opacity-90 transition-opacity cursor-pointer flex items-center gap-1"
                          >
                            <span>Open Workspace</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteProject(proj.id)}
                            title="Delete project"
                            className="p-1.5 rounded-lg text-[#9B9B9B] hover:text-red-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[#9B9B9B] mb-3">
                        {proj.description}
                      </p>

                      {/* Instructions & Files Pills */}
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingInst) {
                              setEditingInstructionsProjId(null);
                            } else {
                              setEditingInstructionsProjId(proj.id);
                              setTempInstructions(proj.customInstructions || '');
                            }
                          }}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-[#212121] border-[#333333] hover:border-[#10A37F] text-[#ECECEC]'
                              : 'bg-white border-neutral-200 hover:border-[#10A37F] text-neutral-700'
                          }`}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#10A37F]" />
                          <span>
                            {proj.customInstructions
                              ? 'Edit instructions'
                              : 'Add instructions'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setUploadTargetProjId(proj.id);
                            fileUploadRef.current?.click();
                          }}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-[#212121] border-[#333333] hover:border-[#10A37F] text-[#ECECEC]'
                              : 'bg-white border-neutral-200 hover:border-[#10A37F] text-neutral-700'
                          }`}
                        >
                          <Upload className="w-3.5 h-3.5 text-sky-400" />
                          <span>
                            Add files ({proj.files?.length || 0})
                          </span>
                        </button>
                      </div>

                      {isEditingInst && onUpdateProject && (
                        <div className="mb-3 space-y-2">
                          <textarea
                            rows={2}
                            value={tempInstructions}
                            onChange={(e) => setTempInstructions(e.target.value)}
                            className={`w-full p-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#10A37F] ${
                              isDark
                                ? 'bg-[#212121] border-[#383838] text-white'
                                : 'bg-white border-neutral-300 text-neutral-900'
                            }`}
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingInstructionsProjId(null)}
                              className="px-2.5 py-1 rounded-lg text-xs text-[#9B9B9B]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateProject(proj.id, {
                                  customInstructions: tempInstructions.trim(),
                                });
                                setEditingInstructionsProjId(null);
                              }}
                              className="px-3 py-1 rounded-lg text-xs font-medium bg-[#10A37F] text-white"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      )}

                      {proj.files && proj.files.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {proj.files.map((f) => (
                            <span
                              key={f.id}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] border ${
                                isDark
                                  ? 'bg-[#212121] border-[#2E2E2E] text-[#B4B4B4]'
                                  : 'bg-white border-neutral-200 text-neutral-700'
                              }`}
                            >
                              <FileText className="w-3 h-3 text-sky-400 shrink-0" />
                              <span className="truncate max-w-[130px]">
                                {f.name}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Project Chats */}
                    <div className="pt-3 border-t border-[#2E2E2E]/60 space-y-1.5">
                      <div className="text-[11px] text-[#9B9B9B] font-medium">
                        Chats in Project ({projChats.length})
                      </div>
                      {projChats.length === 0 ? (
                        <div className="text-xs text-[#8E8E8E] italic">
                          No chats yet — open workspace to start chatting
                        </div>
                      ) : (
                        projChats.slice(0, 3).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              onSelectProject(proj.id);
                              onSelectConversation(c.id);
                              onClose();
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                              isDark
                                ? 'hover:bg-[#262626] text-[#ECECEC]'
                                : 'hover:bg-neutral-200/70 text-neutral-800'
                            }`}
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-[#9B9B9B] shrink-0" />
                            <span className="truncate">{c.title}</span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

