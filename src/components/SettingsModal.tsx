import React, { useState } from 'react';
import {
  ArchiveRestore,
  ArrowLeft,
  Bell,
  Check,
  ChevronRight,
  Database,
  Download,
  Globe,
  GraduationCap,
  HelpCircle,
  Info,
  Moon,
  Palette,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  AnswerStyleId,
  Conversation,
  SettingsSectionId,
  SettingsTabId,
  UserSettings,
} from '../types';
import { APP_NAME } from '../constants';
import { OpenAILogo } from './OpenAILogo';

interface SettingsModalProps {
  isOpen: boolean;
  inlinePage?: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdateSettings: (newSettings: UserSettings) => void;
  onClearAllData: () => void;
  onArchiveAllChats?: () => void;
  onUnarchiveChat?: (id: string) => void;
  archivedConversations?: Conversation[];
  onExportChats: () => void;
  onSubmitFeedback?: (feedbackText: string) => void;
  onNotify?: (message: string) => void;
  initialTab?: SettingsTabId;
  initialSection?: SettingsSectionId;
}

const SETTINGS_ITEMS: Array<{
  id: SettingsSectionId;
  group: 'study' | 'prefs' | 'data';
  label: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'class-board',
    group: 'study',
    label: 'Class & Board',
    icon: <GraduationCap className="w-[18px] h-[18px]" />,
  },
  {
    id: 'language',
    group: 'study',
    label: 'Language',
    icon: <Globe className="w-[18px] h-[18px]" />,
  },
  {
    id: 'answer-style',
    group: 'study',
    label: 'Answer Style',
    icon: <SlidersHorizontal className="w-[18px] h-[18px]" />,
  },
  {
    id: 'appearance',
    group: 'prefs',
    label: 'Appearance',
    icon: <Palette className="w-[18px] h-[18px]" />,
  },
  {
    id: 'notifications',
    group: 'prefs',
    label: 'Notifications',
    icon: <Bell className="w-[18px] h-[18px]" />,
  },
  {
    id: 'privacy-data',
    group: 'data',
    label: 'Privacy & Data',
    icon: <Database className="w-[18px] h-[18px]" />,
  },
  {
    id: 'help-feedback',
    group: 'data',
    label: 'Help & Feedback',
    icon: <HelpCircle className="w-[18px] h-[18px]" />,
  },
  {
    id: 'about',
    group: 'data',
    label: 'About',
    icon: <Info className="w-[18px] h-[18px]" />,
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  inlinePage = false,
  onClose,
  settings,
  onUpdateSettings,
  onClearAllData,
  onArchiveAllChats,
  onUnarchiveChat,
  archivedConversations = [],
  onExportChats,
  onSubmitFeedback,
  onNotify,
  initialTab = 'general',
  initialSection,
}) => {
  const defaultSection: SettingsSectionId = initialSection
    ? initialSection
    : initialTab === 'data'
    ? 'privacy-data'
    : 'class-board';

  // Desktop always displays a selected section (no "All Settings");
  // Mobile opens on the Claude-style list menu (null) unless initialSection was explicitly targeted.
  const [desktopSection, setDesktopSection] =
    useState<SettingsSectionId>(defaultSection);
  const [mobileSubSection, setMobileSubSection] =
    useState<SettingsSectionId | null>(initialSection ?? null);

  const [confirmClear, setConfirmClear] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [showArchivedList, setShowArchivedList] = useState(false);
  const [feedbackDraft, setFeedbackDraft] = useState('');

  if (!isOpen && !inlinePage) return null;

  const isDark = settings.theme === 'dark';

  const triggerSaved = (msg = 'Saved') => {
    if (onNotify) {
      onNotify(msg);
      return;
    }
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 1800);
  };

  const getSectionPreview = (id: SettingsSectionId): string => {
    switch (id) {
      case 'class-board':
        return settings.studentBoard || 'CBSE';
      case 'language':
        return settings.language === 'hi'
          ? 'हिन्दी'
          : settings.language === 'or'
          ? 'ଓଡ଼ିଆ'
          : 'English';
      case 'answer-style':
        return settings.answerStyle === 'short-exam'
          ? 'Short & Exam'
          : settings.answerStyle === 'simple'
          ? 'Simple'
          : settings.answerStyle === 'detailed'
          ? 'Detailed'
          : 'Step-by-Step';
      case 'appearance':
        return isDark ? 'Dark' : 'Light';
      case 'notifications':
        return (settings.notifyTasksPush ?? true) ? 'On' : 'Paused';
      case 'privacy-data':
        return 'Manage';
      case 'help-feedback':
        return 'Tips & Support';
      case 'about':
        return APP_NAME;
    }
  };

  const renderToggle = (
    checked: boolean,
    onChange: (next: boolean) => void
  ) => (
    <button
      type="button"
      onClick={() => {
        onChange(!checked);
        triggerSaved();
      }}
      className={`w-12 h-7 rounded-full transition-colors relative shrink-0 cursor-pointer ${
        checked ? 'bg-[#4D6BFE]' : isDark ? 'bg-[#3A3D47]' : 'bg-neutral-300'
      }`}
    >
      <span
        className={`w-5 h-5 rounded-full bg-white shadow-xs absolute top-1 transition-transform ${
          checked ? 'left-6' : 'left-1'
        }`}
      />
    </button>
  );

  const sectionCardClass = `p-4 sm:p-5 rounded-2xl border space-y-4 ${
    isDark
      ? 'bg-[#18191D] border-[#282A31]'
      : 'bg-neutral-50 border-neutral-200'
  }`;

  const dividerClass = `border-b pb-4 ${
    isDark ? 'border-[#262830]' : 'border-neutral-200'
  }`;

  const renderSectionBody = (sectionId: SettingsSectionId) => {
    switch (sectionId) {
      case 'class-board':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">
                  Class &amp; Board
                </h2>
                <p className="text-xs text-[#8E939E]">
                  Personalize answers for your syllabus level
                </p>
              </div>
            </div>

            <div className={`space-y-2 ${dividerClass}`}>
              <label className="text-xs font-medium text-[#8E939E] block">
                Student Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3 text-[#8E939E]" />
                <input
                  type="text"
                  value={settings.userName}
                  onChange={(e) => {
                    onUpdateSettings({
                      ...settings,
                      userName: e.target.value,
                    });
                    triggerSaved();
                  }}
                  placeholder="Student"
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                    isDark
                      ? 'bg-[#121316] border-[#2C2E35] text-white'
                      : 'bg-white border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>
            </div>

            <div className={`space-y-2 ${dividerClass}`}>
              <label className="text-xs font-medium text-[#8E939E] block">
                Class / Standard
              </label>
              <select
                value={settings.userOccupation || 'Class 11–12 / +2'}
                onChange={(e) => {
                  onUpdateSettings({
                    ...settings,
                    userOccupation: e.target.value,
                  });
                  triggerSaved();
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white'
                    : 'bg-white border-neutral-300 text-neutral-900'
                }`}
              >
                <option value="Class 1–5 (Primary)">Class 1–5 (Primary)</option>
                <option value="Class 6–8 (Middle)">Class 6–8 (Middle)</option>
                <option value="Class 9–10 (High School)">
                  Class 9–10 (High School)
                </option>
                <option value="Class 11–12 / +2">
                  Class 11–12 / +2 (Science/Arts/Com)
                </option>
                <option value="College / University">
                  College / University (B.Tech/B.Sc/BA)
                </option>
                <option value="Competitive Exams (JEE/NEET/UPSC/OPSC)">
                  Competitive Exams (JEE/NEET/OPSC/SSC)
                </option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[#8E939E] block">
                Education Board
              </label>
              <select
                value={settings.studentBoard || 'CBSE'}
                onChange={(e) => {
                  onUpdateSettings({
                    ...settings,
                    studentBoard: e.target.value,
                  });
                  triggerSaved();
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white'
                    : 'bg-white border-neutral-300 text-neutral-900'
                }`}
              >
                <option value="CBSE">CBSE / NCERT</option>
                <option value="CHSE Odisha">CHSE Odisha (+2)</option>
                <option value="BSE Odisha">BSE Odisha (Matric)</option>
                <option value="ICSE / ISC">ICSE / ISC</option>
                <option value="State Board">Other State Board</option>
                <option value="University / Competitive">
                  University / Competitive
                </option>
              </select>
            </div>
          </section>
        );

      case 'language':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">Language</h2>
                <p className="text-xs text-[#8E939E]">
                  Choose Hindi, English, or Odia for explanations
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  id: 'en' as const,
                  label: 'English',
                  sub: 'Clear, easy student English',
                },
                {
                  id: 'hi' as const,
                  label: 'हिन्दी (Hindi)',
                  sub: 'सरल हिन्दी / Hinglish explanations',
                },
                {
                  id: 'or' as const,
                  label: 'ଓଡ଼ିଆ (Odia)',
                  sub: 'ସହଜ ଓଡ଼ିଆ / Roman Odia explanations',
                },
              ].map((lang) => {
                const active = (settings.language || 'en') === lang.id;
                return (
                  <button
                    key={lang.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({ ...settings, language: lang.id });
                      triggerSaved(`Language: ${lang.label}`);
                    }}
                    className={`w-full p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white'
                        : isDark
                        ? 'bg-[#121316] border-[#2C2E35] text-[#ECECEC] hover:border-[#4D6BFE]/60'
                        : 'bg-white border-neutral-200 text-neutral-900 hover:bg-neutral-100'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-semibold">{lang.label}</div>
                      <div
                        className={`text-xs mt-0.5 ${
                          active ? 'text-white/85' : 'text-[#8E939E]'
                        }`}
                      >
                        {lang.sub}
                      </div>
                    </div>
                    {active && <Check className="w-5 h-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </section>
        );

      case 'answer-style':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">
                  Answer Style
                </h2>
                <p className="text-xs text-[#8E939E]">
                  How {APP_NAME} explains doubts and solutions
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  id: 'step-by-step' as AnswerStyleId,
                  title: 'Step-by-Step Tutor',
                  desc: 'Explains every formula and step clearly in sequence',
                },
                {
                  id: 'short-exam' as AnswerStyleId,
                  title: 'Short & Exam-Ready',
                  desc: 'Crisp bullet points structured for full exam marks',
                },
                {
                  id: 'simple' as AnswerStyleId,
                  title: 'Simple & Easy',
                  desc: 'Zero jargon with relatable everyday examples',
                },
                {
                  id: 'detailed' as AnswerStyleId,
                  title: 'Detailed Study Notes',
                  desc: 'Deep conceptual breakdown with examples & summary',
                },
              ].map((style) => {
                const active =
                  (settings.answerStyle || 'step-by-step') === style.id;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings({
                        ...settings,
                        answerStyle: style.id,
                      });
                      triggerSaved('Answer style updated');
                    }}
                    className={`w-full p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4D6BFE]/15 border-[#4D6BFE]'
                        : isDark
                        ? 'bg-[#121316] border-[#2C2E35] hover:border-[#3E414C]'
                        : 'bg-white border-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold ${
                          active ? 'text-[#4D6BFE]' : ''
                        }`}
                      >
                        {style.title}
                      </div>
                      <p className="text-xs text-[#8E939E] mt-0.5">
                        {style.desc}
                      </p>
                    </div>
                    {active && (
                      <Check className="w-5 h-5 text-[#4D6BFE] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        );

      case 'appearance':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">
                  Appearance
                </h2>
                <p className="text-xs text-[#8E939E]">
                  Switch display theme &amp; reading layout
                </p>
              </div>
            </div>

            <div className={`space-y-2.5 ${dividerClass}`}>
              <div className="text-sm font-medium">Color Theme</div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ ...settings, theme: 'dark' });
                    triggerSaved();
                  }}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border cursor-pointer transition-colors ${
                    isDark
                      ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white'
                      : 'bg-white border-neutral-300 text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <Moon className="w-4 h-4" />
                  <span>Dark</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ ...settings, theme: 'light' });
                    triggerSaved();
                  }}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-medium border cursor-pointer transition-colors ${
                    !isDark
                      ? 'bg-[#4D6BFE] border-[#4D6BFE] text-white'
                      : 'bg-[#121316] border-[#2C2E35] text-[#D4D6DC] hover:bg-[#22242A]'
                  }`}
                >
                  <Sun className="w-4 h-4" />
                  <span>Light</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">
                  Interactive code preview
                </div>
                <div className="text-xs text-[#8E939E]">
                  Allow HTML/JS preview panel when asking coding questions
                </div>
              </div>
              {renderToggle(settings.alwaysShowCode ?? false, (val) =>
                onUpdateSettings({ ...settings, alwaysShowCode: val })
              )}
            </div>
          </section>
        );

      case 'notifications':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">
                  Notifications
                </h2>
                <p className="text-xs text-[#8E939E]">
                  Manage study planner &amp; chat alerts
                </p>
              </div>
            </div>

            <div
              className={`flex items-center justify-between gap-4 ${dividerClass}`}
            >
              <div>
                <div className="text-sm font-medium">
                  Study Planner reminders
                </div>
                <div className="text-xs text-[#8E939E]">
                  Alert when a scheduled revision or quiz session is due
                </div>
              </div>
              {renderToggle(settings.notifyTasksPush ?? true, (val) =>
                onUpdateSettings({ ...settings, notifyTasksPush: val })
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">
                  Background reply alerts
                </div>
                <div className="text-xs text-[#8E939E]">
                  Notify when an answer finishes while viewing another chat
                </div>
              </div>
              {renderToggle(settings.notifyResponsesPush ?? true, (val) =>
                onUpdateSettings({ ...settings, notifyResponsesPush: val })
              )}
            </div>
          </section>
        );

      case 'privacy-data':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">
                  Privacy &amp; Data
                </h2>
                <p className="text-xs text-[#8E939E]">
                  Export backups, restore chats, or clear device data
                </p>
              </div>
            </div>

            <div
              className={`flex items-center justify-between gap-3 ${dividerClass}`}
            >
              <div className="min-w-0">
                <div className="text-sm font-medium">Export study data</div>
                <div className="text-xs text-[#8E939E]">
                  Download chats, subjects, and schedules as JSON
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onExportChats();
                  triggerSaved('Export downloaded');
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer shrink-0 ${
                  isDark
                    ? 'border-[#343742] hover:bg-[#22242A] text-[#ECECEC]'
                    : 'border-neutral-300 hover:bg-neutral-100 text-neutral-800'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export</span>
              </button>
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-3 ${dividerClass}`}
            >
              <div>
                <div className="text-sm font-medium">Archived chats</div>
                <div className="text-xs text-[#8E939E] tabular-nums">
                  {archivedConversations.length} archived
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowArchivedList((s) => !s)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-[#343742] hover:bg-[#22242A] text-[#ECECEC]'
                      : 'border-neutral-300 hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  {showArchivedList ? 'Hide' : 'Manage'}
                </button>
                {onArchiveAllChats && (
                  <button
                    type="button"
                    onClick={() => {
                      onArchiveAllChats();
                      triggerSaved('All chats archived');
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                      isDark
                        ? 'border-[#343742] hover:bg-[#22242A] text-[#ECECEC]'
                        : 'border-neutral-300 hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    Archive all
                  </button>
                )}
              </div>
            </div>

            {showArchivedList && (
              <div
                className={`p-3 rounded-xl border space-y-2 ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35]'
                    : 'bg-white border-neutral-200'
                }`}
              >
                {archivedConversations.length === 0 ? (
                  <p className="text-xs text-[#8E939E] text-center py-2">
                    No archived chats yet.
                  </p>
                ) : (
                  archivedConversations.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between text-xs py-1.5 px-2 rounded-lg"
                    >
                      <span className="truncate pr-3">{c.title}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onUnarchiveChat?.(c.id);
                          triggerSaved('Chat restored');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4D6BFE]/15 text-[#4D6BFE] cursor-pointer shrink-0"
                      >
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        <span>Restore</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Clear all data (replaces Delete account) */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div>
                <div className="text-sm font-medium text-red-400">
                  Clear all data
                </div>
                <div className="text-xs text-[#8E939E]">
                  Erase all chats, bookmarks, files, and local preferences
                </div>
              </div>
              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear all data</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                      triggerSaved('All data cleared');
                    }}
                    className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                  >
                    Confirm clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 rounded-xl text-xs text-[#8E939E] hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        );

      case 'help-feedback':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#4D6BFE]/15 text-[#4D6BFE] flex items-center justify-center shrink-0">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-semibold">
                  Help &amp; Feedback
                </h2>
                <p className="text-xs text-[#8E939E]">
                  Quick study tips &amp; feedback
                </p>
              </div>
            </div>

            <div
              className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-[#B4B8C4]'
                  : 'bg-white border-neutral-200 text-neutral-700'
              }`}
            >
              <div className="font-semibold text-sm">How to use {APP_NAME}</div>
              <p>
                1. Tap the <strong>3-dot menu</strong> on any sidebar chat to
                Pin or Delete it.
              </p>
              <p>
                2. Turn on <strong>Think</strong> before tough Math or Physics
                questions for deeper step-by-step solving.
              </p>
              <p>
                3. Tap <strong>+</strong> in the composer to scan questions,
                or attach photos, PDFs and notes.
              </p>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs font-medium text-[#8E939E] block">
                Send Feedback
              </label>
              <textarea
                rows={3}
                value={feedbackDraft}
                onChange={(e) => setFeedbackDraft(e.target.value)}
                placeholder={`Share feedback or ideas to improve ${APP_NAME}...`}
                className={`w-full p-3.5 rounded-xl text-sm border focus:outline-none focus:border-[#4D6BFE] resize-none ${
                  isDark
                    ? 'bg-[#121316] border-[#2C2E35] text-white placeholder-[#6B7280]'
                    : 'bg-white border-neutral-300 text-neutral-900 placeholder-neutral-400'
                }`}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={!feedbackDraft.trim()}
                  onClick={() => {
                    onSubmitFeedback?.(feedbackDraft.trim());
                    setFeedbackDraft('');
                    triggerSaved('Feedback submitted');
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit Feedback</span>
                </button>
              </div>
            </div>
          </section>
        );

      case 'about':
        return (
          <section className={sectionCardClass}>
            <div className="flex items-center gap-3">
              <OpenAILogo className="w-11 h-11 shrink-0" />
              <div>
                <h2 className="text-base font-semibold">{APP_NAME}</h2>
                <p className="text-xs text-[#8E939E]">
                  Personal Student Help AI · Homework, Notes, Quizzes &amp;
                  Planner
                </p>
              </div>
            </div>

            <p
              className={`text-sm leading-relaxed ${
                isDark ? 'text-[#B4B8C4]' : 'text-neutral-700'
              }`}
            >
              {APP_NAME} helps school, +2, college, and competitive exam
              students master every subject clearly step-by-step in English,
              Hindi, and Odia.
            </p>

            <div
              className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-[#9CA3AF]'
                  : 'bg-white border-neutral-200 text-neutral-600'
              }`}
            >
              <div className="flex justify-between">
                <span>Supported Languages</span>
                <span className="font-medium text-[#4D6BFE]">
                  English · हिन्दी · ଓଡ଼ିଆ
                </span>
              </div>
              <div className="flex justify-between">
                <span>Current Board</span>
                <span className="font-medium">
                  {settings.studentBoard || 'CBSE'}
                </span>
              </div>
            </div>
          </section>
        );
    }
  };

  const renderMobileGroup = (
    title: string,
    groupKey: 'study' | 'prefs' | 'data'
  ) => {
    const groupItems = SETTINGS_ITEMS.filter((item) => item.group === groupKey);
    return (
      <div className="space-y-1.5">
        <div className="px-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E939E]">
          {title}
        </div>
        <div
          className={`rounded-2xl border overflow-hidden divide-y ${
            isDark
              ? 'bg-[#18191D] border-[#282A31] divide-[#25272E]'
              : 'bg-neutral-50 border-neutral-200 divide-neutral-200'
          }`}
        >
          {groupItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMobileSubSection(item.id)}
              className={`w-full min-h-[54px] px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                isDark ? 'active:bg-[#22242C]' : 'active:bg-neutral-200/70'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[#4D6BFE] shrink-0">{item.icon}</span>
                <span className="text-sm font-medium truncate">
                  {item.label}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-[#8E939E] truncate max-w-[110px]">
                  {getSectionPreview(item.id)}
                </span>
                <ChevronRight className="w-4 h-4 text-[#8E939E]" />
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const activeMobileItem = SETTINGS_ITEMS.find(
    (s) => s.id === mobileSubSection
  );

  const content = (
    <div
      className={`flex-1 flex flex-col min-h-0 overflow-hidden ${
        isDark ? 'bg-[#121316] text-[#ECECEC]' : 'bg-white text-neutral-900'
      }`}
    >
      {/* Top Sticky Settings Header (Claude Mobile + Desktop style) */}
      <div
        className={`px-3.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b flex items-center justify-between gap-3 shrink-0 ${
          isDark
            ? 'border-[#25272E] bg-[#121316]'
            : 'border-neutral-200 bg-white'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (mobileSubSection && typeof window !== 'undefined' && window.innerWidth < 768) {
                setMobileSubSection(null);
              } else {
                onClose();
              }
            }}
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'border-[#2C2E35] hover:bg-[#1E1F23] text-[#ECECEC]'
                : 'border-neutral-200 hover:bg-neutral-100 text-neutral-800'
            }`}
            title="Back"
          >
            {inlinePage || mobileSubSection ? (
              <ArrowLeft className="w-4 h-4" />
            ) : (
              <X className="w-4 h-4" />
            )}
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold tracking-tight truncate">
              <span className="md:hidden">
                {activeMobileItem ? activeMobileItem.label : 'Settings'}
              </span>
              <span className="hidden md:inline">Settings</span>
            </h1>
          </div>
        </div>

        {savedToast && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#4D6BFE]/15 text-[#4D6BFE] text-xs font-medium shrink-0">
            <Check className="w-3.5 h-3.5" />
            <span>{savedToast}</span>
          </span>
        )}
      </div>

      {/* MOBILE CLAUDE-STYLE SETTINGS (Menu list -> Dedicated Section page, zero "All Settings") */}
      <div className="flex-1 overflow-y-auto md:hidden px-3.5 py-3.5 pb-[max(2rem,env(safe-area-inset-bottom))]">
        {mobileSubSection === null ? (
          <div className="space-y-4">
            {renderMobileGroup('Study & Tutor', 'study')}
            {renderMobileGroup('Preferences', 'prefs')}
            {renderMobileGroup('Data & Support', 'data')}
          </div>
        ) : (
          <div className="space-y-4">{renderSectionBody(mobileSubSection)}</div>
        )}
      </div>

      {/* DESKTOP CLAUDE-STYLE 2-PANE SETTINGS (Each system has its own dedicated button, zero "All Settings") */}
      <div className="hidden md:flex flex-1 min-h-0 overflow-hidden">
        <nav
          className={`w-60 p-3 border-r overflow-y-auto shrink-0 space-y-1 ${
            isDark
              ? 'border-[#25272E] bg-[#151619]'
              : 'border-neutral-200 bg-neutral-50'
          }`}
        >
          {SETTINGS_ITEMS.map((item) => {
            const active = desktopSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setDesktopSection(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#4D6BFE] text-white'
                    : isDark
                    ? 'text-[#B4B4B4] hover:bg-[#22242A] hover:text-white'
                    : 'text-neutral-700 hover:bg-neutral-200/70'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </div>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 ${
                    active ? 'opacity-80' : 'opacity-40'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="max-w-2xl mx-auto">
            {renderSectionBody(desktopSection)}
          </div>
        </div>
      </div>
    </div>
  );

  if (inlinePage) {
    return content;
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 backdrop-blur-xs p-2 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90dvh] rounded-2xl border border-[#282A31] shadow-2xl overflow-hidden flex flex-col"
      >
        {content}
      </div>
    </div>
  );
};
