import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Bookmark,
  Calculator,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Loader2,
  MessageSquare,
  NotebookPen,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  Conversation,
  LibraryItem,
  Message,
  ProjectItem,
  ScheduledTask,
  UserSettings,
} from '../types';
import { APP_NAME } from '../constants';

interface SharedToolViewProps {
  theme: 'dark' | 'light';
  onBack: () => void;
  projects: ProjectItem[];
}

interface HomeworkHelpViewProps extends SharedToolViewProps {
  onLaunchPrompt: (prompt: string) => void;
  onAttachAndSolve: (files: FileList, promptHint?: string) => void;
  onOpenCamera: () => void;
}

const COMMON_SUBJECTS = [
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biology',
  'English',
  'Social Science',
  'Computer Science',
  'Economics',
];

const QUICK_DOUBTS: Record<string, string[]> = {
  Mathematics: [
    'Solve quadratic equation 2x^2 - 7x + 3 = 0 step by step',
    'Prove sin^2(θ) + cos^2(θ) = 1 with simple example',
  ],
  Physics: [
    "Explain Newton's 2nd Law with F = ma numerical example",
    "What is Ohm's Law and how to calculate resistance in series?",
  ],
  Chemistry: [
    'Explain difference between Ionic and Covalent bonds clearly',
    'How to balance chemical equations easily with examples',
  ],
  Biology: [
    'Explain Photosynthesis light and dark reactions simply',
    'Difference between Mitosis and Meiosis for board exams',
  ],
};

export const HomeworkHelpView: React.FC<HomeworkHelpViewProps> = ({
  theme,
  onBack,
  projects,
  onLaunchPrompt,
  onAttachAndSolve,
  onOpenCamera,
}) => {
  const isDark = theme === 'dark';
  const subjectNames = useMemo(() => {
    const merged = [...projects.map((p) => p.name), ...COMMON_SUBJECTS];
    return Array.from(new Set(merged));
  }, [projects]);

  const [subject, setSubject] = useState<string>(
    subjectNames[0] || 'Mathematics'
  );
  const [helpMode, setHelpMode] = useState<
    'step-by-step' | 'check-work' | 'explain-concept'
  >('step-by-step');
  const [question, setQuestion] = useState('');
  const [myAttempt, setMyAttempt] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sampleList = QUICK_DOUBTS[subject] || QUICK_DOUBTS.Mathematics;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const modeLine =
      helpMode === 'check-work'
        ? 'Please check my homework attempt step-by-step, point out any mistakes gently, and show the corrected solution.'
        : helpMode === 'explain-concept'
        ? 'Explain the core concept behind this question first in simple everyday words, then solve it step-by-step.'
        : 'Solve this homework question clearly step-by-step, highlighting formulas and final answer.';

    const fullPrompt = [
      `[Homework Help · ${subject}]`,
      modeLine,
      `\nQuestion:\n${question.trim()}`,
      helpMode === 'check-work' && myAttempt.trim()
        ? `\nMy Attempt:\n${myAttempt.trim()}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    onLaunchPrompt(fullPrompt);
  };

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to chat"
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                  : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
              }`}
              title="Back to chat"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
              <Calculator className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-semibold tracking-tight truncate">
                Homework Help
              </h1>
              <p className="text-[11px] sm:text-xs text-[#8E939E] truncate">
                Step-by-step solutions, answer checking &amp; camera question scan
              </p>
            </div>
          </div>
        </div>

        {/* Form card */}
        <form
          onSubmit={handleSubmit}
          className={`p-4 sm:p-6 rounded-2xl border space-y-5 ${
            isDark
              ? 'bg-[#18191D] border-[#282A31]'
              : 'bg-neutral-50 border-neutral-200'
          }`}
        >
          {/* Subject selector */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#8E939E] block">
              Select Subject
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {subjectNames.slice(0, 8).map((sub) => {
                const active = subject === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubject(sub)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-medium border transition-all cursor-pointer truncate text-left ${
                      active
                        ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white shadow-sm'
                        : isDark
                        ? 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC] hover:border-[#4D6BFE]/60'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:border-[#4D6BFE]'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Help mode */}
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#8E939E] block">
              Solver Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  id: 'step-by-step' as const,
                  title: 'Step-by-Step Solve',
                  sub: 'Full worked steps & formulas',
                  icon: <HelpCircle className="w-4 h-4 text-[#4D6BFE]" />,
                },
                {
                  id: 'check-work' as const,
                  title: 'Check My Answer',
                  sub: 'Find errors in your try',
                  icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
                },
                {
                  id: 'explain-concept' as const,
                  title: 'Explain Concept First',
                  sub: 'Clear basics before solving',
                  icon: <Lightbulb className="w-4 h-4 text-amber-400" />,
                },
              ].map((m) => {
                const active = helpMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setHelpMode(m.id)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                      active
                        ? 'bg-[#4D6BFE]/12 border-[#4D6BFE]'
                        : isDark
                        ? 'bg-[#121316] border-[#2C2E35] hover:border-[#3E414C]'
                        : 'bg-white border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">{m.icon}</div>
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? isDark
                              ? 'text-white'
                              : 'text-[#2563EB]'
                            : ''
                        }`}
                      >
                        {m.title}
                      </div>
                      <div className="text-[11px] text-[#8E939E] mt-0.5">
                        {m.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Question input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#8E939E]">
                Homework Question or Doubt
              </label>
              <span className="text-[11px] text-[#8E939E]">{subject}</span>
            </div>
            <textarea
              rows={4}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Type or paste your ${subject} question here...`}
              className={`w-full p-3.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] resize-y ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                  : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
              }`}
            />
            {/* Quick sample try starters */}
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {sampleList.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setQuestion(sample)}
                  className={`max-w-full min-w-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] border transition-colors cursor-pointer text-left ${
                    isDark
                      ? 'bg-[#121316] border-[#2C2E35] text-[#9CA3AF] hover:text-white hover:border-[#4D6BFE]/60'
                      : 'bg-white border-neutral-200 text-neutral-600 hover:border-[#4D6BFE]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 text-[#4D6BFE] shrink-0" />
                  <span className="truncate max-w-full">{sample}</span>
                </button>
              ))}
            </div>
          </div>

          {helpMode === 'check-work' && (
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#8E939E] block">
                Your Attempt (optional)
              </label>
              <textarea
                rows={3}
                value={myAttempt}
                onChange={(e) => setMyAttempt(e.target.value)}
                placeholder="Write the steps or answer you tried..."
                className={`w-full p-3.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] resize-y ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                    : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
                }`}
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.doc,.docx,.txt,.md,.csv"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onAttachAndSolve(
                      e.target.files,
                      `[${subject} Homework Photo / File]: Please read this question carefully and solve it step-by-step.`
                    );
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] hover:bg-[#22242A] text-[#D4D6DC]'
                    : 'bg-white border-neutral-300 hover:bg-neutral-100 text-neutral-700'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-[#4D6BFE]" />
                <span>Photo / PDF</span>
              </button>
              <button
                type="button"
                onClick={onOpenCamera}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] hover:bg-[#22242A] text-[#D4D6DC]'
                    : 'bg-white border-neutral-300 hover:bg-neutral-100 text-neutral-700'
                }`}
              >
                <Camera className="w-3.5 h-3.5 text-pink-400" />
                <span>Scan Camera</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!question.trim()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Solve Now</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface NotesSummariesViewProps extends SharedToolViewProps {
  onLaunchPrompt: (prompt: string) => void;
  onAttachNotesFile: (files: FileList, promptHint?: string) => void;
}

export const NotesSummariesView: React.FC<NotesSummariesViewProps> = ({
  theme,
  onBack,
  projects,
  onLaunchPrompt,
  onAttachNotesFile,
}) => {
  const isDark = theme === 'dark';
  const [topic, setTopic] = useState('');
  const [format, setFormat] = useState<
    'bullets' | 'formulas' | 'mindmap' | 'onepage'
  >('bullets');
  const [depth, setDepth] = useState<'exam' | 'quick' | 'detailed'>('exam');
  const [sourceNotes, setSourceNotes] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() && !sourceNotes.trim()) return;

    const formatGuide =
      format === 'formulas'
        ? 'Create a clean Formula, Law & Key Definition Cheat-Sheet with units and simple solved examples.'
        : format === 'mindmap'
        ? 'Create a clear structured Concept Tree outline showing how each main heading and subtopic connects.'
        : format === 'onepage'
        ? 'Create a crisp One-Page Chapter Revision Summary ideal for quick exam revision.'
        : 'Create neat, high-yield Revision Bullet Notes with clear headings, bold key terms, and exam highlights.';

    const depthLine =
      depth === 'quick'
        ? 'Keep it super short & flashcard-friendly for 2-minute revision.'
        : depth === 'detailed'
        ? 'Make it thorough with definitions, examples, and common mistakes to avoid.'
        : 'Focus on high-scoring board/exam key points.';

    const prompt = [
      `[Notes & Summaries]`,
      topic.trim() ? `Topic / Chapter: ${topic.trim()}` : '',
      formatGuide,
      depthLine,
      sourceNotes.trim()
        ? `\nSource text / classroom notes to summarize:\n${sourceNotes.trim()}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    onLaunchPrompt(prompt);
  };

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to chat"
            title="Back to chat"
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
            <NotebookPen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-xl font-semibold tracking-tight truncate">
              Notes &amp; Summaries
            </h1>
            <p className="text-[11px] sm:text-xs text-[#8E939E] truncate">
              Turn any chapter, textbook page, or PDF into crisp revision notes
            </p>
          </div>
        </div>

        <form
          onSubmit={handleGenerate}
          className={`p-4 sm:p-6 rounded-2xl border space-y-5 ${
            isDark
              ? 'bg-[#18191D] border-[#282A31]'
              : 'bg-neutral-50 border-neutral-200'
          }`}
        >
          <div className="space-y-2">
            <label className="text-xs font-medium text-[#8E939E] block">
              Chapter or Topic Name
            </label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Newton's Laws of Motion, Photosynthesis, Indian Constitution..."
              className={`w-full px-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                  : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
              }`}
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {[
                'Thermodynamics',
                'Photosynthesis',
                'Trigonometry',
                ...projects.map((p) => p.name),
              ]
                .slice(0, 5)
                .map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setTopic((prev) =>
                        prev && !prev.includes(tag) ? `${prev} · ${tag}` : tag
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] border transition-colors cursor-pointer ${
                      isDark
                        ? 'bg-[#121316] border-[#2C2E35] text-[#9CA3AF] hover:text-white'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    + {tag}
                  </button>
                ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#8E939E] block">
              Choose Note Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  id: 'bullets' as const,
                  label: 'Revision Bullets',
                  sub: 'Key headings',
                },
                {
                  id: 'formulas' as const,
                  label: 'Formula Sheet',
                  sub: 'Laws & units',
                },
                {
                  id: 'mindmap' as const,
                  label: 'Concept Tree',
                  sub: 'Connected outline',
                },
                {
                  id: 'onepage' as const,
                  label: '1-Page Summary',
                  sub: 'Full overview',
                },
              ].map((opt) => {
                const active = format === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFormat(opt.id)}
                    className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white shadow-sm'
                        : isDark
                        ? 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC] hover:border-[#4D6BFE]/60'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:border-[#4D6BFE]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{opt.label}</div>
                    <div
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-white/80' : 'text-[#8E939E]'
                      }`}
                    >
                      {opt.sub}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#8E939E] block">
              Detail Level
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'exam' as const, label: 'Board Exam Ready' },
                { id: 'quick' as const, label: '2-Min Quick Cards' },
                { id: 'detailed' as const, label: 'Deep Chapter Guide' },
              ].map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDepth(d.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    depth === d.id
                      ? 'bg-[#4D6BFE]/15 border-[#4D6BFE] text-[#60A5FA]'
                      : isDark
                      ? 'bg-[#121316] border-[#2C2E35] text-[#9CA3AF] hover:text-white'
                      : 'bg-white border-neutral-200 text-neutral-700'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-[#8E939E] block">
              Paste Chapter Text / Rough Notes (Optional)
            </label>
            <textarea
              rows={4}
              value={sourceNotes}
              onChange={(e) => setSourceNotes(e.target.value)}
              placeholder="Paste long paragraphs or rough classroom notes here to condense them..."
              className={`w-full p-3.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] resize-y ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                  : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.txt,.md,.csv,image/*"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onAttachNotesFile(
                      e.target.files,
                      `Please summarize the attached notes/PDF into clear ${format} study notes.`
                    );
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] hover:bg-[#22242A] text-[#D4D6DC]'
                    : 'bg-white border-neutral-300 hover:bg-neutral-100 text-neutral-700'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-[#4D6BFE]" />
                <span>Summarize PDF / Photo</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!topic.trim() && !sourceNotes.trim()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 transition-colors cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Create Study Notes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface InteractiveQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  year?: string;
  exam?: string;
}

interface QuizPracticeViewProps extends SharedToolViewProps {
  onLaunchPrompt: (prompt: string) => void;
  settings?: UserSettings;
}

export const QuizPracticeView: React.FC<QuizPracticeViewProps> = ({
  theme,
  onBack,
  projects,
  onLaunchPrompt,
  settings,
}) => {
  const isDark = theme === 'dark';
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('');
  const [chapter, setChapter] = useState('');
  const [pyq, setPyq] = useState(true);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>(
    'medium'
  );
  const [count, setCount] = useState<number>(10);
  const [targetCount, setTargetCount] = useState<number>(10);
  const [loadingMore, setLoadingMore] = useState(false);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [finishedAt, setFinishedAt] = useState<number>(0);
  const quizRunRef = useRef<number>(0);
  const focusLabel = [subject.trim(), chapter.trim()].filter(Boolean).join(' - ') || topic.trim();

  // Interactive Quiz Runner State
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [quizError, setQuizError] = useState('');
  const [quizTitle, setQuizTitle] = useState('');
  const [questions, setQuestions] = useState<InteractiveQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, number>
  >({});
  const [quizFinished, setQuizFinished] = useState(false);

  const handleStartInteractiveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusLabel || loadingQuiz) return;

    const runId = Date.now();
    quizRunRef.current = runId;
    setLoadingQuiz(true);
    setQuizError('');
    const total = count;
    const BATCH = 10;
    const collected: InteractiveQuizQuestion[] = [];
    let title = '';
    let started = false;

    try {
      while (collected.length < total && quizRunRef.current === runId) {
        const want = Math.min(BATCH, total - collected.length);
        let data: any = null;
        let ok = false;
        for (let attempt = 0; attempt < 2 && !ok; attempt++) {
          try {
            const res = await fetch('/api/quiz', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                subject: subject.trim(),
                chapter: chapter.trim(),
                topic: topic.trim(),
                difficulty,
                count: want,
                pyq,
                avoid: collected.map((q) => q.question.slice(0, 80)),
                language: settings?.language || 'en',
                studentLevel: settings?.userOccupation || '',
                studentBoard: settings?.studentBoard || '',
              }),
            });
            data = await res.json();
            ok =
              res.ok && Array.isArray(data.questions) && data.questions.length > 0;
          } catch {
            ok = false;
          }
        }
        if (quizRunRef.current !== runId) return;
        if (!ok) {
          if (!started) {
            setQuizError(
              (data && data.error) ||
                'Could not load quiz questions. Please try again.'
            );
          }
          break;
        }
        title = title || data.title || `${focusLabel} Quiz`;
        const seen = new Set(collected.map((q) => q.question.trim().toLowerCase()));
        for (const q of data.questions as InteractiveQuizQuestion[]) {
          const key = q.question.trim().toLowerCase();
          if (!seen.has(key) && collected.length < total) {
            seen.add(key);
            collected.push(q);
          }
        }
        setQuestions([...collected]);
        if (!started) {
          started = true;
          setQuizTitle(title);
          setTargetCount(total);
          setCurrentIdx(0);
          setSelectedAnswers({});
          setQuizFinished(false);
          setStartedAt(Date.now());
          setFinishedAt(0);
          setLoadingQuiz(false); // student can begin while the rest keeps loading
          if (collected.length < total) setLoadingMore(true);
        }
      }
    } catch {
      if (!started) setQuizError('Network error while creating your quiz.');
    } finally {
      if (quizRunRef.current === runId) {
        setLoadingQuiz(false);
        setLoadingMore(false);
      }
    }
  };

  const handlePracticeInChat = () => {
    if (!focusLabel) return;
    const diffLabel =
      difficulty === 'easy'
        ? 'Easy / Foundation'
        : difficulty === 'hard'
        ? 'Hard / Competitive Exam Level'
        : 'Medium / Board Exam Standard';

    const prompt = `[Quiz / Practice]\nCreate a ${Math.min(count, 20)}-question practice quiz on "${focusLabel}".${pyq ? '\nUse the style of previous 10 years exam questions.' : ''}\nDifficulty: ${diffLabel}\nFormat: Clear numbered Multiple Choice Questions (A/B/C/D) followed by an Answer Key with brief step-by-step explanations at the bottom.`;
    onLaunchPrompt(prompt);
  };

  const resetQuizToSetup = () => {
    quizRunRef.current = 0;
    setLoadingMore(false);
    setLoadingQuiz(false);
    setQuestions([]);
    setSelectedAnswers({});
    setCurrentIdx(0);
    setQuizFinished(false);
    setQuizError('');
  };

  const score = useMemo(() => {
    return questions.reduce(
      (acc, q, idx) =>
        selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc,
      0
    );
  }, [questions, selectedAnswers]);

  const currentQuestion = questions[currentIdx];
  const chosenOption = selectedAnswers[currentIdx];
  const hasAnsweredCurrent = chosenOption !== undefined;

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="max-w-3xl mx-auto space-y-4 sm:space-y-5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={questions.length > 0 ? resetQuizToSetup : onBack}
              aria-label="Back"
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                  : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
              }`}
              title={questions.length > 0 ? 'Change topic' : 'Back to chat'}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
              <ListChecks className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-semibold tracking-tight truncate">
                {questions.length > 0 ? quizTitle : 'Quiz & Practice'}
              </h1>
              <p className="text-[11px] sm:text-xs text-[#8E939E] truncate">
                {questions.length > 0
                  ? `${questions.length}${loadingMore ? ` of ${targetCount}` : ''} Questions · ${difficulty.toUpperCase()} level`
                  : 'Interactive MCQ self-test with instant explanations'}
              </p>
            </div>
          </div>

          {questions.length > 0 && !quizFinished && (
            <div className="px-2.5 py-1 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] text-xs font-semibold tabular-nums shrink-0">
              Score: {score}/{questions.length}
            </div>
          )}
        </div>

        {/* Active Interactive Quiz Mode */}
        {questions.length > 0 && !quizFinished && currentQuestion ? (
          <div
            className={`p-4 sm:p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#18191D] border-[#282A31]'
                : 'bg-white border-neutral-200'
            }`}
          >
            {/* Progress Header */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-[#8E939E] tabular-nums">
                <span>
                  Question {currentIdx + 1} of {questions.length}
                </span>
                <span>
                  {Math.round(((currentIdx + 1) / questions.length) * 100)}%
                </span>
              </div>
              <div
                className={`h-2 rounded-full overflow-hidden ${
                  isDark ? 'bg-[#262830]' : 'bg-neutral-200'
                }`}
              >
                <div
                  className="h-full bg-[#4D6BFE] rounded-full transition-all duration-300"
                  style={{
                    width: `${((currentIdx + 1) / questions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Question Prompt */}
            {(currentQuestion.year || currentQuestion.exam) && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 text-[11px] font-semibold">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>
                  {[currentQuestion.exam, currentQuestion.year]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            )}
            <div className="text-base sm:text-lg font-semibold leading-snug">
              {currentQuestion.question}
            </div>

            {/* Options A/B/C/D */}
            <div className="space-y-2.5">
              {currentQuestion.options.map((opt, optIdx) => {
                const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                const isSelected = chosenOption === optIdx;
                const isCorrect = currentQuestion.correctIndex === optIdx;

                let cardStyle = isDark
                  ? 'bg-[#121316] border-[#2C2E35] hover:border-[#4D6BFE]'
                  : 'bg-neutral-50 border-neutral-200 hover:border-[#4D6BFE]';

                if (hasAnsweredCurrent) {
                  if (isCorrect) {
                    cardStyle =
                      'bg-emerald-500/15 border-emerald-500 text-emerald-400';
                  } else if (isSelected && !isCorrect) {
                    cardStyle = 'bg-red-500/15 border-red-500 text-red-400';
                  } else {
                    cardStyle = isDark
                      ? 'bg-[#121316]/60 border-[#25272E] opacity-65'
                      : 'bg-neutral-50 border-neutral-200 opacity-65';
                  }
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={hasAnsweredCurrent}
                    onClick={() =>
                      setSelectedAnswers((prev) => ({
                        ...prev,
                        [currentIdx]: optIdx,
                      }))
                    }
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${
                      hasAnsweredCurrent ? 'cursor-default' : 'cursor-pointer'
                    } ${cardStyle}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          hasAnsweredCurrent && isCorrect
                            ? 'bg-emerald-500 text-white'
                            : hasAnsweredCurrent && isSelected && !isCorrect
                            ? 'bg-red-500 text-white'
                            : isDark
                            ? 'bg-[#20222A] text-[#D4D6DC]'
                            : 'bg-neutral-200 text-neutral-800'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm font-medium">{opt}</span>
                    </div>

                    {hasAnsweredCurrent && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    )}
                    {hasAnsweredCurrent && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Explanation Box */}
            {hasAnsweredCurrent && (
              <div
                className={`p-3.5 rounded-xl border text-xs sm:text-sm leading-relaxed space-y-1 ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC]'
                    : 'bg-blue-50/70 border-blue-200 text-neutral-800'
                }`}
              >
                <div className="font-semibold text-[#4D6BFE] flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4" />
                  <span>Explanation</span>
                </div>
                <p>{currentQuestion.explanation}</p>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className={`px-4 py-2 rounded-xl text-xs font-medium border disabled:opacity-40 cursor-pointer ${
                  isDark
                    ? 'border-[#2C2E35] hover:bg-[#23252C]'
                    : 'border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                Previous
              </button>

              {currentIdx < questions.length - 1 ||
              (loadingMore && currentIdx === questions.length - 1) ? (
                <button
                  type="button"
                  disabled={
                    !hasAnsweredCurrent ||
                    (loadingMore && currentIdx === questions.length - 1)
                  }
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 cursor-pointer"
                >
                  <span>
                    {loadingMore && currentIdx === questions.length - 1
                      ? 'Loading more questions...'
                      : 'Next Question'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!hasAnsweredCurrent}
                  onClick={() => {
                    setFinishedAt(Date.now());
                    setQuizFinished(true);
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>View Results</span>
                </button>
              )}
            </div>
          </div>
        ) : questions.length > 0 && quizFinished ? (
          /* Quiz Summary Screen */
          <div
            className={`p-5 sm:p-7 rounded-2xl border space-y-6 ${
              isDark
                ? 'bg-[#18191D] border-[#282A31]'
                : 'bg-white border-neutral-200'
            }`}
          >
            <div className="text-center space-y-2">
              <div className="w-14 h-14 rounded-2xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center mx-auto">
                <Award className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold tabular-nums">
                You scored {score} out of {questions.length} (
                {Math.round((score / questions.length) * 100)}%)
              </h2>
              <p className="text-xs text-[#8E939E]">
                {score / questions.length >= 0.8
                  ? 'Excellent mastery! Keep practicing to stay sharp.'
                  : score / questions.length >= 0.5
                  ? 'Good effort! Review the missed questions below to boost your score.'
                  : 'Nice try! Let StudyMate explain these concepts step-by-step.'}
              </p>
            </div>

            {/* Result stats */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 py-2.5">
                <div className="text-lg font-bold tabular-nums text-emerald-400">{score}</div>
                <div className="text-[11px] text-[#8E939E]">Correct</div>
              </div>
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 py-2.5">
                <div className="text-lg font-bold tabular-nums text-red-400">
                  {Object.keys(selectedAnswers).length - score}
                </div>
                <div className="text-[11px] text-[#8E939E]">Wrong</div>
              </div>
              <div className="rounded-xl border border-[#4D6BFE]/30 bg-[#4D6BFE]/10 py-2.5">
                <div className="text-lg font-bold tabular-nums text-[#4D6BFE]">
                  {startedAt && finishedAt
                    ? `${Math.floor((finishedAt - startedAt) / 60000)}m ${Math.round(((finishedAt - startedAt) % 60000) / 1000)}s`
                    : '-'}
                </div>
                <div className="text-[11px] text-[#8E939E]">Time</div>
              </div>
            </div>

            {score < questions.length && (
              <button
                type="button"
                onClick={() => {
                  const wrong = questions
                    .map((q, i) => ({ q, i }))
                    .filter(({ q, i }) => selectedAnswers[i] !== q.correctIndex)
                    .slice(0, 12)
                    .map(
                      ({ q, i }) =>
                        `${i + 1}. ${q.question} (Correct: ${q.options[q.correctIndex]}; I chose: ${q.options[selectedAnswers[i]] ?? 'none'})`
                    )
                    .join('\n');
                  onLaunchPrompt(
                    `[Quiz review]\nI got these wrong in my ${focusLabel} quiz. Explain each concept simply, show why the correct answer is right, and give me one tip to avoid the mistake:\n${wrong}`
                  );
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold border border-[#4D6BFE]/40 text-[#4D6BFE] hover:bg-[#4D6BFE]/10 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Explain my mistakes in chat</span>
              </button>
            )}

            <div className="space-y-3">
              {questions.map((q, idx) => {
                const picked = selectedAnswers[idx];
                const ok = picked === q.correctIndex;
                return (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                      isDark
                        ? 'bg-[#121316] border-[#282A31]'
                        : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 font-semibold">
                      <span>
                        {idx + 1}. {q.question}
                      </span>
                      {ok ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                      )}
                    </div>
                    <div className="text-[#8E939E]">
                      Correct Answer:{' '}
                      <span className="text-emerald-400 font-medium">
                        {q.options[q.correctIndex]}
                      </span>
                    </div>
                    {!ok && picked !== undefined && (
                      <div className="text-[#8E939E]">
                        Your answer:{' '}
                        <span className="text-red-400 font-medium">{q.options[picked]}</span>
                      </div>
                    )}
                    {q.explanation && (
                      <div className="text-[#8E939E] leading-relaxed">{q.explanation}</div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={resetQuizToSetup}
                className={`px-4 py-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
                  isDark
                    ? 'border-[#2C2E35] hover:bg-[#23252C]'
                    : 'border-neutral-200 hover:bg-neutral-100'
                }`}
              >
                New Topic
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCurrentIdx(0);
                    setSelectedAnswers({});
                    setQuizFinished(false);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Quiz</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Quiz Setup Screen */
          <form
            onSubmit={handleStartInteractiveQuiz}
            className={`p-4 sm:p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#18191D] border-[#282A31]'
                : 'bg-neutral-50 border-neutral-200'
            }`}
          >
            <div className="space-y-2">
              <label className="text-xs font-medium text-[#8E939E] block">
                1. Choose subject
              </label>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(
                  new Set([...COMMON_SUBJECTS, ...projects.map((p) => p.name)])
                ).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSubject(sub)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                      subject === sub
                        ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white'
                        : isDark
                        ? 'bg-[#121316] border-[#2C2E35] text-[#9CA3AF] hover:text-white'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Or type your subject..."
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                    : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
                }`}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#8E939E] block">
                2. Chapter / topic (optional)
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g., Quadratic Equations, Chemical Bonding, Light..."
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                    : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
                }`}
              />
              <button
                type="button"
                onClick={() => setPyq((v) => !v)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border text-left cursor-pointer ${
                  pyq
                    ? 'border-[#4D6BFE]/60 bg-[#4D6BFE]/10'
                    : isDark
                    ? 'border-[#2C2E35] bg-[#121316]'
                    : 'border-neutral-300 bg-white'
                }`}
              >
                <span className="text-xs">
                  <span className="font-semibold block">Previous 10 years questions</span>
                  <span className="text-[#8E939E]">
                    Real exam-style questions from past papers (year shown only when sure)
                  </span>
                </span>
                <span
                  className={`w-9 h-5 rounded-full relative shrink-0 transition-colors ${
                    pyq ? 'bg-[#4D6BFE]' : 'bg-neutral-500/50'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
                      pyq ? 'left-[18px]' : 'left-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#8E939E] block">
                  Difficulty
                </label>
                <div className="flex gap-1.5">
                  {(['easy', 'medium', 'hard'] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-medium capitalize border transition-colors cursor-pointer ${
                        difficulty === d
                          ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white'
                          : isDark
                          ? 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC]'
                          : 'bg-white border-neutral-300 text-neutral-700'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[#8E939E] block">
                  Number of Questions (up to 100)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[10, 20, 30, 50, 100].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCount(n)}
                      className={`flex-1 min-w-[52px] py-2.5 rounded-xl text-xs font-medium tabular-nums border transition-colors cursor-pointer ${
                        count === n
                          ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white'
                          : isDark
                          ? 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC]'
                          : 'bg-white border-neutral-300 text-neutral-700'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {quizError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                {quizError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={!focusLabel || loadingQuiz}
                onClick={handlePracticeInChat}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border disabled:opacity-45 transition-colors cursor-pointer ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] hover:bg-[#22242A] text-[#D4D6DC]'
                    : 'bg-white border-neutral-300 hover:bg-neutral-100 text-neutral-700'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#4D6BFE]" />
                <span>Open in Chat</span>
              </button>

              <button
                type="submit"
                disabled={!focusLabel || loadingQuiz}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 transition-colors cursor-pointer"
              >
                {loadingQuiz ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Building Quiz...</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Interactive Quiz</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

interface SavedBookmarksViewProps {
  theme: 'dark' | 'light';
  onBack: () => void;
  conversations: Conversation[];
  libraryItems: LibraryItem[];
  onToggleBookmarkMessage: (convId: string, msgId: string) => void;
  onToggleBookmarkConversation: (convId: string) => void;
  onOpenChat: (convId: string) => void;
  onDeleteLibraryItem: (id: string) => void;
  onCopyText: (text: string) => void;
}

export const SavedBookmarksView: React.FC<SavedBookmarksViewProps> = ({
  theme,
  onBack,
  conversations,
  libraryItems,
  onToggleBookmarkMessage,
  onToggleBookmarkConversation,
  onOpenChat,
  onDeleteLibraryItem,
  onCopyText,
}) => {
  const isDark = theme === 'dark';
  const [tab, setTab] = useState<'all' | 'answers' | 'files'>('all');

  const bookmarkedChats = useMemo(
    () => conversations.filter((c) => !c.archived && c.bookmarked),
    [conversations]
  );

  const bookmarkedMessages = useMemo(() => {
    const items: Array<{ conv: Conversation; msg: Message }> = [];
    for (const conv of conversations) {
      if (conv.archived) continue;
      for (const msg of conv.messages) {
        if (msg.bookmarked) {
          items.push({ conv, msg });
        }
      }
    }
    return items.sort((a, b) => b.msg.timestamp - a.msg.timestamp);
  }, [conversations]);

  const totalCount =
    bookmarkedChats.length + bookmarkedMessages.length + libraryItems.length;

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to chat"
              title="Back to chat"
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                  : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
              <Bookmark className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-semibold tracking-tight truncate">
                Saved &amp; Bookmarks
              </h1>
              <p className="text-[11px] sm:text-xs text-[#8E939E] tabular-nums truncate">
                {bookmarkedMessages.length + bookmarkedChats.length} bookmarked ·{' '}
                {libraryItems.length} study files
              </p>
            </div>
          </div>

          <div
            className={`flex items-center gap-1 p-1 rounded-xl border max-w-full overflow-x-auto ${
              isDark
                ? 'bg-[#18191D] border-[#282A31]'
                : 'bg-neutral-100 border-neutral-200'
            }`}
          >
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'answers' as const, label: 'Bookmarks' },
              { id: 'files' as const, label: 'Files & Images' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-[#4D6BFE] text-white'
                    : isDark
                    ? 'text-[#9CA3AF] hover:text-white'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {totalCount === 0 ? (
          <div
            className={`p-10 rounded-2xl border text-center space-y-2 ${
              isDark
                ? 'bg-[#18191D] border-[#282A31]'
                : 'bg-neutral-50 border-neutral-200'
            }`}
          >
            <Bookmark className="w-8 h-8 text-[#4D6BFE] mx-auto" />
            <div className="text-sm font-semibold">No saved study items yet</div>
            <p className="text-xs text-[#8E939E] max-w-md mx-auto">
              Tap the Bookmark icon below any {APP_NAME} response to save
              important formulas, explanations, and uploaded study notes here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Bookmarked Answers */}
            {(tab === 'all' || tab === 'answers') &&
              (bookmarkedMessages.length > 0 || bookmarkedChats.length > 0) && (
                <div className="space-y-3">
                  <h2 className="text-xs font-semibold text-[#8E939E]">
                    Bookmarked Answers &amp; Chats
                  </h2>

                  {bookmarkedChats.map((c) => (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                        isDark
                          ? 'bg-[#18191D] border-[#282A31]'
                          : 'bg-white border-neutral-200'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onOpenChat(c.id)}
                        className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                      >
                        <Bookmark className="w-4 h-4 text-[#4D6BFE] fill-current shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">
                            {c.title}
                          </div>
                          <div className="text-xs text-[#8E939E] truncate tabular-nums">
                            {c.messages.length} messages ·{' '}
                            {new Date(c.updatedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleBookmarkConversation(c.id)}
                        title="Remove bookmark"
                        className="p-2 rounded-lg text-[#8E939E] hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}

                  {bookmarkedMessages.map(({ conv, msg }) => (
                    <div
                      key={msg.id}
                      className={`p-4 rounded-2xl border space-y-2.5 ${
                        isDark
                          ? 'bg-[#18191D] border-[#282A31]'
                          : 'bg-white border-neutral-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#8E939E]">
                        <button
                          type="button"
                          onClick={() => onOpenChat(conv.id)}
                          className="font-medium text-[#4D6BFE] hover:underline truncate cursor-pointer"
                        >
                          {conv.title}
                        </button>
                        <span className="tabular-nums">
                          {new Date(msg.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-sm leading-relaxed line-clamp-4 whitespace-pre-wrap">
                        {msg.content}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <button
                          type="button"
                          onClick={() => onOpenChat(conv.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4D6BFE] hover:underline cursor-pointer"
                        >
                          <span>Open in chat</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onCopyText(msg.content)}
                            className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              isDark
                                ? 'hover:bg-[#26282E] text-[#9CA3AF]'
                                : 'hover:bg-neutral-100 text-neutral-600'
                            }`}
                            title="Copy"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onToggleBookmarkMessage(conv.id, msg.id)
                            }
                            className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              isDark
                                ? 'hover:bg-[#26282E] text-[#9CA3AF] hover:text-red-400'
                                : 'hover:bg-neutral-100 text-neutral-600 hover:text-red-500'
                            }`}
                            title="Remove bookmark"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            {/* Uploaded Files & Images */}
            {(tab === 'all' || tab === 'files') && libraryItems.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xs font-semibold text-[#8E939E]">
                  Saved Study Files &amp; Images
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {libraryItems.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-2xl border overflow-hidden flex flex-col ${
                        isDark
                          ? 'bg-[#18191D] border-[#282A31]'
                          : 'bg-white border-neutral-200'
                      }`}
                    >
                      {item.type === 'image' ? (
                        <img
                          src={item.dataUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-cover bg-black/20"
                        />
                      ) : (
                        <div
                          className={`h-24 flex items-center justify-center ${
                            isDark ? 'bg-[#121316]' : 'bg-neutral-100'
                          }`}
                        >
                          <FileText className="w-8 h-8 text-[#4D6BFE]" />
                        </div>
                      )}
                      <div className="p-3 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-[#8E939E] truncate">
                            {item.conversationTitle || 'Study File'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <a
                            href={item.dataUrl}
                            download={item.name}
                            className="p-1.5 rounded-lg text-[#8E939E] hover:text-[#4D6BFE]"
                            title="Download"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onDeleteLibraryItem(item.id)}
                            className="p-1.5 rounded-lg text-[#8E939E] hover:text-red-400 cursor-pointer"
                            title="Delete file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface ProgressViewProps {
  theme: 'dark' | 'light';
  onBack: () => void;
  conversations: Conversation[];
  projects: ProjectItem[];
  scheduledTasks: ScheduledTask[];
  libraryItems: LibraryItem[];
  settings: UserSettings;
  onSelectProject: (projectId: string) => void;
  onSelectConversation: (convId: string) => void;
  onStartRevision: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  theme,
  onBack,
  conversations,
  projects,
  scheduledTasks,
  libraryItems,
  settings,
  onSelectProject,
  onSelectConversation,
  onStartRevision,
}) => {
  const isDark = theme === 'dark';

  const stats = useMemo(() => {
    const activeConvs = conversations.filter((c) => !c.archived);
    let questionsAsked = 0;
    let bookmarkedCount = 0;

    // Build rolling 7-day activity buckets from actual message timestamps
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today.getTime() - (6 - i) * 24 * 60 * 60 * 1000);
      return {
        key: d.toISOString().slice(0, 10),
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        count: 0,
      };
    });
    const dayMap = new Map(days.map((d) => [d.key, d]));

    for (const c of activeConvs) {
      if (c.bookmarked) bookmarkedCount += 1;
      for (const m of c.messages) {
        if (m.role === 'user') {
          questionsAsked += 1;
          const msgDate = new Date(m.timestamp || c.updatedAt);
          msgDate.setHours(0, 0, 0, 0);
          const bucket = dayMap.get(msgDate.toISOString().slice(0, 10));
          if (bucket) bucket.count += 1;
        }
        if (m.bookmarked) bookmarkedCount += 1;
      }
    }

    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const chatsThisWeek = activeConvs.filter(
      (c) => c.updatedAt >= weekAgo
    ).length;
    const maxDayCount = Math.max(1, ...days.map((d) => d.count));

    return {
      totalChats: activeConvs.length,
      questionsAsked,
      bookmarkedCount: bookmarkedCount + libraryItems.length,
      activeTasks: scheduledTasks.filter((t) => t.active).length,
      chatsThisWeek,
      days,
      maxDayCount,
      recentChats: [...activeConvs]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 6),
    };
  }, [conversations, libraryItems.length, scheduledTasks]);

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to chat"
              title="Back to chat"
              className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                  : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-xl font-semibold tracking-tight truncate">
                Study Progress
              </h1>
              <p className="text-[11px] sm:text-xs text-[#8E939E] truncate">
                {settings.userOccupation || 'Student'} ·{' '}
                {settings.studentBoard || 'CBSE'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartRevision}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] transition-colors cursor-pointer shrink-0"
          >
            <GraduationCap className="w-4 h-4" />
            <span>Quick Revision</span>
          </button>
        </div>

        {/* Summary Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: 'Doubts Asked',
              value: stats.questionsAsked,
              sub: 'Total questions',
            },
            {
              label: 'Study Sessions',
              value: stats.totalChats,
              sub: `${stats.chatsThisWeek} active this week`,
            },
            {
              label: 'Saved Notes',
              value: stats.bookmarkedCount,
              sub: 'Bookmarks & files',
            },
            {
              label: 'Planner Tasks',
              value: stats.activeTasks,
              sub: 'Active reminders',
            },
          ].map((card) => (
            <div
              key={card.label}
              className={`p-4 rounded-2xl border ${
                isDark
                  ? 'bg-[#18191D] border-[#282A31]'
                  : 'bg-neutral-50 border-neutral-200'
              }`}
            >
              <div className="text-xs font-medium text-[#8E939E]">
                {card.label}
              </div>
              <div className="text-2xl font-bold mt-1.5 tabular-nums">
                {card.value}
              </div>
              <div className="text-[11px] text-[#8E939E] mt-1">{card.sub}</div>
            </div>
          ))}
        </div>

        {/* 7-Day Study Activity Chart */}
        <div
          className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${
            isDark
              ? 'bg-[#18191D] border-[#282A31]'
              : 'bg-white border-neutral-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">7-Day Study Activity</h2>
              <p className="text-[11px] text-[#8E939E]">
                Daily questions &amp; doubts solved over the last week
              </p>
            </div>
            <span className="text-xs font-semibold text-[#4D6BFE] tabular-nums">
              {stats.days.reduce((sum, d) => sum + d.count, 0)} questions
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {stats.days.map((d) => {
              const barPct =
                d.count > 0
                  ? Math.max(18, Math.round((d.count / stats.maxDayCount) * 100))
                  : 6;
              return (
                <div
                  key={d.key}
                  className="flex flex-col items-center justify-end gap-1.5 h-full"
                >
                  <span className="text-[10px] font-medium text-[#8E939E] tabular-nums">
                    {d.count > 0 ? d.count : ''}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        d.count > 0
                          ? 'bg-[#4D6BFE]'
                          : isDark
                          ? 'bg-[#262830]'
                          : 'bg-neutral-200'
                      }`}
                      style={{ height: `${barPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-[#8E939E]">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Subjects Activity Breakdown */}
        <div
          className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${
            isDark
              ? 'bg-[#18191D] border-[#282A31]'
              : 'bg-white border-neutral-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Subjects &amp; Folders</h2>
            <span className="text-xs text-[#8E939E] tabular-nums">
              {projects.length} subjects
            </span>
          </div>
          <div className="space-y-2.5">
            {projects.map((p) => {
              const count = conversations.filter(
                (c) => !c.archived && c.projectId === p.id
              ).length;
              const pct =
                stats.totalChats > 0
                  ? Math.min(100, Math.round((count / stats.totalChats) * 100))
                  : 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className={`w-full p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isDark
                      ? 'bg-[#121316] border-[#2C2E35] hover:border-[#4D6BFE]/60'
                      : 'bg-neutral-50 border-neutral-200 hover:border-[#4D6BFE]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium">
                    <div className="flex items-center gap-2 min-w-0">
                      <FolderOpen
                        className="w-4 h-4 shrink-0"
                        style={{ color: p.color }}
                      />
                      <span className="truncate">{p.name}</span>
                    </div>
                    <span className="text-[#8E939E] tabular-nums shrink-0">
                      {count} chats · {p.files?.length || 0} files
                    </span>
                  </div>
                  <div
                    className={`mt-2 h-1.5 rounded-full overflow-hidden ${
                      isDark ? 'bg-[#26282E]' : 'bg-neutral-200'
                    }`}
                  >
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(pct, count > 0 ? 12 : 4)}%`,
                        backgroundColor: p.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Study Activity */}
        <div
          className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
            isDark
              ? 'bg-[#18191D] border-[#282A31]'
              : 'bg-white border-neutral-200'
          }`}
        >
          <h2 className="text-sm font-semibold">Recent Study Activity</h2>
          {stats.recentChats.length === 0 ? (
            <p className="text-xs text-[#8E939E] py-4 text-center">
              Start asking doubts or practice quizzes to track your daily study
              progress here.
            </p>
          ) : (
            <div className="divide-y divide-[#282A31]/40">
              {stats.recentChats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectConversation(c.id)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MessageSquare className="w-4 h-4 text-[#4D6BFE] shrink-0" />
                    <span className="text-xs sm:text-sm font-medium truncate">
                      {c.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#8E939E] tabular-nums shrink-0">
                    {c.messages.filter((m) => m.role === 'user').length} doubts ·{' '}
                    {new Date(c.updatedAt).toLocaleDateString()}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
