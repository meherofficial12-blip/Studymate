import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Edit3,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ScheduledTask } from '../types';

interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: ScheduledTask[];
  onAddTask: (task: Omit<ScheduledTask, 'id' | 'createdAt'>) => void;
  onUpdateTask?: (id: string, updates: Partial<ScheduledTask>) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onRunTaskNow: (task: ScheduledTask) => void;
  onTriggerTestNotification?: (task?: ScheduledTask) => void;
  inlinePage?: boolean;
  theme: 'dark' | 'light';
}

const getNextMinuteTimeString = (offsetMinutes = 1) => {
  const d = new Date(Date.now() + offsetMinutes * 60 * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const formatLocalTime12h = (hhmm: string) => {
  const [hStr, mStr] = (hhmm || '').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const STUDY_PLAN_TEMPLATES = [
  {
    title: 'Morning Formula Revision',
    prompt:
      'Give me 5 important Physics and Math formulas to revise today with 1 quick example for each.',
    frequency: 'daily' as const,
    time: '07:00',
  },
  {
    title: 'Daily Math & Science Practice',
    prompt:
      'Give me 3 mixed board-exam practice questions (Math & Science) and wait for my attempt or show step-by-step hints.',
    frequency: 'daily' as const,
    time: '17:30',
  },
  {
    title: 'Odia & English Vocabulary',
    prompt:
      'Teach me 5 useful academic English words with clear Odia and Hindi meanings plus simple sentence examples.',
    frequency: 'daily' as const,
    time: '08:30',
  },
  {
    title: 'Weekly Mock Exam Prep',
    prompt:
      'Help me review my weak topics for this week and create a focused 5-question Sunday revision test.',
    frequency: 'weekly' as const,
    time: '10:00',
  },
];

export const ScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  tasks,
  onAddTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onRunTaskNow,
  inlinePage = false,
  theme,
}) => {
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [frequency, setFrequency] =
    useState<ScheduledTask['frequency']>('daily');
  const [time, setTime] = useState(() => getNextMinuteTimeString());
  const [showForm, setShowForm] = useState(false);
  const [tabFilter, setTabFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const [currentDateStr, setCurrentDateStr] = useState('');
  const [currentHHMM, setCurrentHHMM] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const updateClock = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
      const dateText = now.toLocaleDateString([], {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
      const tzPart =
        now
          .toLocaleTimeString([], { timeZoneName: 'short' })
          .split(' ')
          .pop() || '';
      setCurrentDateStr(tzPart ? `${dateText} · ${tzPart}` : dateText);
      setCurrentHHMM(
        `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`
      );
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  const activeTasks = useMemo(() => tasks.filter((t) => t.active), [tasks]);
  const nextUpcomingTask = useMemo(() => {
    if (activeTasks.length === 0) return null;
    const sorted = [...activeTasks].sort((a, b) =>
      a.time.localeCompare(b.time)
    );
    return sorted.find((t) => t.time >= currentHHMM) || sorted[0];
  }, [activeTasks, currentHHMM]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const requestNotificationPermission = async () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        await Notification.requestPermission();
      } catch {}
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !prompt.trim()) return;
    requestNotificationPermission();
    if (editingTaskId && onUpdateTask) {
      onUpdateTask(editingTaskId, {
        title: title.trim(),
        prompt: prompt.trim(),
        frequency,
        time,
      });
      setEditingTaskId(null);
    } else {
      onAddTask({
        title: title.trim(),
        prompt: prompt.trim(),
        frequency,
        time,
        active: true,
      });
    }
    setTitle('');
    setPrompt('');
    setShowForm(false);
  };

  const filteredTasks = tasks.filter((t) => {
    if (tabFilter === 'active') return t.active;
    if (tabFilter === 'paused') return !t.active;
    return true;
  });

  return (
    <div
      className={
        inlinePage
          ? 'flex-1 flex flex-col h-full overflow-hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-4'
      }
    >
      <div
        className={
          inlinePage
            ? 'flex-1 flex flex-col h-full overflow-hidden'
            : `w-full max-w-3xl rounded-2xl border overflow-hidden shadow-2xl flex flex-col max-h-[90dvh] ${
                isDark
                  ? 'bg-[#151619] border-[#282A31] text-[#ECECEC]'
                  : 'bg-white border-neutral-200 text-neutral-900'
              }`
        }
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b ${
            isDark ? 'border-[#25272E]' : 'border-neutral-200'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {inlinePage && (
              <button
                type="button"
                onClick={onClose}
                title="Back to chat"
                aria-label="Back to chat"
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                    : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="w-9 h-9 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold leading-tight tracking-tight truncate">
                Study Planner
              </h2>
              <p className="text-[11px] sm:text-xs text-[#8E939E] mt-0.5 truncate">
                Daily revision blocks, homework reminders &amp; automatic AI sessions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingTaskId(null);
                setTitle('');
                setPrompt('');
                setTime(getNextMinuteTimeString());
                setShowForm((s) => !s);
              }}
              className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Study Block</span>
            </button>
            {!inlinePage && (
              <button
                type="button"
                onClick={onClose}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  isDark
                    ? 'hover:bg-[#23252C] text-[#9CA3AF]'
                    : 'hover:bg-neutral-100 text-neutral-600'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="max-w-4xl mx-auto space-y-5">
            {/* Summary Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
              <div
                className={`p-3 sm:p-3.5 rounded-2xl border ${
                  isDark
                    ? 'bg-[#18191D] border-[#282A31]'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div className="text-[11px] font-medium text-[#8E939E]">
                  Active Reminders
                </div>
                <div className="text-xl font-bold mt-1 tabular-nums">
                  {activeTasks.length}
                </div>
              </div>

              <div
                className={`p-3 sm:p-3.5 rounded-2xl border ${
                  isDark
                    ? 'bg-[#18191D] border-[#282A31]'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div className="text-[11px] font-medium text-[#8E939E]">
                  Next Study Block
                </div>
                <div className="text-base sm:text-lg font-bold mt-1 tabular-nums truncate">
                  {nextUpcomingTask
                    ? formatLocalTime12h(nextUpcomingTask.time)
                    : 'None set'}
                </div>
              </div>

              <div
                className={`col-span-2 sm:col-span-1 p-3 sm:p-3.5 rounded-2xl border ${
                  isDark
                    ? 'bg-[#18191D] border-[#282A31]'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#8E939E]">
                  <span>Real Local Time</span>
                  <span className="truncate">{currentDateStr}</span>
                </div>
                <div className="text-base sm:text-lg font-bold mt-1 tabular-nums">
                  {currentTimeStr || '--:--:--'}
                </div>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                className={`inline-flex items-center gap-1 p-1 rounded-xl border ${
                  isDark
                    ? 'bg-[#18191D] border-[#282A31]'
                    : 'bg-neutral-100 border-neutral-200'
                }`}
              >
                {(
                  [
                    { id: 'all', label: `All (${tasks.length})` },
                    { id: 'active', label: `Active (${activeTasks.length})` },
                    {
                      id: 'paused',
                      label: `Paused (${tasks.length - activeTasks.length})`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTabFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                      tabFilter === tab.id
                        ? 'bg-[#4D6BFE] text-white'
                        : isDark
                        ? 'text-[#9CA3AF] hover:text-white'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {showForm && (
              <form
                onSubmit={handleSubmit}
                className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${
                  isDark
                    ? 'bg-[#18191D] border-[#2D313C]'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">
                    {editingTaskId ? 'Edit Study Block' : 'Create Study Block'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingTaskId(null);
                    }}
                    className="p-1 text-[#8E939E] hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick Study Templates */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-[#8E939E]">
                    Quick Student Templates
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {STUDY_PLAN_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.title}
                        type="button"
                        onClick={() => {
                          setTitle(tpl.title);
                          setPrompt(tpl.prompt);
                          setFrequency(tpl.frequency);
                          setTime(tpl.time);
                        }}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs border transition-colors cursor-pointer ${
                          isDark
                            ? 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC] hover:border-[#4D6BFE]'
                            : 'bg-white border-neutral-200 text-neutral-700 hover:border-[#4D6BFE]'
                        }`}
                      >
                        <Sparkles className="w-3 h-3 text-[#4D6BFE]" />
                        <span>{tpl.title}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#8E939E] mb-1">
                      Session Title
                    </label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Physics Chapter 4"
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#4D6BFE] ${
                        isDark
                          ? 'bg-[#121316] border-[#2C2E35] text-white'
                          : 'bg-white border-neutral-300 text-neutral-900'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#8E939E] mb-1">
                      Repeat
                    </label>
                    <select
                      value={frequency}
                      onChange={(e) =>
                        setFrequency(
                          e.target.value as ScheduledTask['frequency']
                        )
                      }
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#4D6BFE] ${
                        isDark
                          ? 'bg-[#121316] border-[#2C2E35] text-white'
                          : 'bg-white border-neutral-300 text-neutral-900'
                      }`}
                    >
                      <option value="daily">Every day</option>
                      <option value="weekly">Every week</option>
                      <option value="monthly">Every month</option>
                      <option value="once">One-time</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-[#8E939E]">
                        Local Time
                      </label>
                      <button
                        type="button"
                        onClick={() => setTime(getNextMinuteTimeString(1))}
                        className="text-[11px] text-[#4D6BFE] hover:underline cursor-pointer"
                      >
                        +1 min from now
                      </button>
                    </div>
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#4D6BFE] tabular-nums ${
                        isDark
                          ? 'bg-[#121316] border-[#2C2E35] text-white'
                          : 'bg-white border-neutral-300 text-neutral-900'
                      }`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#8E939E] mb-1">
                    What should StudyMate teach or quiz?
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="e.g., Revise Ohm's law formulas and give 3 numerical practice questions..."
                    className={`w-full p-3 rounded-xl text-xs border focus:outline-none focus:border-[#4D6BFE] ${
                      isDark
                        ? 'bg-[#121316] border-[#2C2E35] text-white'
                        : 'bg-white border-neutral-300 text-neutral-900'
                    }`}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingTaskId(null);
                    }}
                    className={`px-4 py-2 rounded-xl text-xs cursor-pointer ${
                      isDark
                        ? 'text-[#9CA3AF] hover:bg-[#23252C]'
                        : 'text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] cursor-pointer"
                  >
                    {editingTaskId ? 'Update Session' : 'Save Study Block'}
                  </button>
                </div>
              </form>
            )}

            {/* Task List */}
            {filteredTasks.length === 0 ? (
              <div
                className={`p-10 rounded-2xl border text-center space-y-2 ${
                  isDark
                    ? 'bg-[#18191D] border-[#282A31]'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <CalendarClock className="w-8 h-8 text-[#4D6BFE] mx-auto" />
                <div className="text-sm font-semibold">
                  No study blocks in this view
                </div>
                <p className="text-xs text-[#8E939E] max-w-sm mx-auto">
                  Tap &quot;Add Study Block&quot; above to set daily revision
                  reminders or practice routines.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isDark
                        ? 'bg-[#18191D] border-[#282A31] hover:border-[#363945]'
                        : 'bg-white border-neutral-200 hover:border-neutral-300'
                    }`}
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          {task.title}
                        </span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-lg bg-[#4D6BFE]/15 text-[#4D6BFE] font-medium capitalize tabular-nums">
                          {task.frequency} · {formatLocalTime12h(task.time)}
                        </span>
                        {task.active && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#8E939E]">
                            <Bell className="w-3 h-3 text-[#4D6BFE]" />
                            <span>Auto-notify</span>
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-xs line-clamp-2 ${
                          isDark ? 'text-[#A1A6B3]' : 'text-neutral-600'
                        }`}
                      >
                        {task.prompt}
                      </p>
                      {task.lastRunAt && (
                        <div className="text-[11px] text-[#8E939E] tabular-nums">
                          Last run:{' '}
                          {new Date(task.lastRunAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          onRunTaskNow(task);
                          if (!inlinePage) onClose();
                        }}
                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Start Now</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingTaskId(task.id);
                          setTitle(task.title);
                          setPrompt(task.prompt);
                          setFrequency(task.frequency);
                          setTime(task.time);
                          setShowForm(true);
                        }}
                        title="Edit task"
                        className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                          isDark
                            ? 'border-[#2C2E35] text-[#9CA3AF] hover:text-white'
                            : 'border-neutral-200 text-neutral-600 hover:text-neutral-900'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        className={`flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                          task.active
                            ? 'border-[#4D6BFE]/40 bg-[#4D6BFE]/12 text-[#60A5FA]'
                            : isDark
                            ? 'border-[#2C2E35] text-[#8E939E]'
                            : 'border-neutral-200 text-neutral-500'
                        }`}
                      >
                        {task.active ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Paused</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        title="Delete task"
                        className="p-2 rounded-xl text-[#8E939E] hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
