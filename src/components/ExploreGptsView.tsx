import React, { useState } from 'react';
import {
  Keyboard,
  MessageSquare,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { Conversation } from '../types';

interface SearchChatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  conversations: Conversation[];
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  theme: 'dark' | 'light';
}

export const SearchChatsModal: React.FC<SearchChatsModalProps> = ({
  isOpen,
  onClose,
  conversations,
  onSelectConversation,
  onNewChat,
  theme,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const results = conversations.filter((c) => {
    if (c.archived) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  });

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/65 backdrop-blur-xs pt-14 sm:pt-24 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[75vh] ${
          isDark
            ? 'bg-[#212121] border-[#383838] text-[#ECECEC]'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        {/* Top Search Input */}
        <div
          className={`flex items-center gap-3 px-4 py-3.5 border-b ${
            isDark ? 'border-[#2E2E2E]' : 'border-neutral-200'
          }`}
        >
          <Search className="w-5 h-5 text-[#9B9B9B] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats and messages..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#9B9B9B] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              isDark ? 'hover:bg-[#2F2F2F]' : 'hover:bg-neutral-100'
            }`}
          >
            <Plus className="w-4 h-4 text-[#10A37F]" />
            <span>New chat</span>
          </button>

          <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#8E8E8E]">
            {query.trim() ? `Matching Chats (${results.length})` : 'Recent Chats'}
          </div>

          {results.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#9B9B9B]">
              No matching chats found for "{query}"
            </div>
          ) : (
            results.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.id);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                    isDark ? 'hover:bg-[#2F2F2F]' : 'hover:bg-neutral-100'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MessageSquare className="w-4 h-4 text-[#9B9B9B] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">
                        {conv.title}
                      </div>
                      {lastMsg && (
                        <div className="text-xs text-[#8E8E8E] truncate">
                          {lastMsg.content.slice(0, 90)}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] text-[#8E8E8E] shrink-0">
                    {new Date(conv.updatedAt).toLocaleDateString()}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const KeyboardShortcutsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  theme: 'dark' | 'light';
}> = ({ isOpen, onClose, theme }) => {
  if (!isOpen) return null;
  const isDark = theme === 'dark';

  const shortcuts = [
    { label: 'Search chats', keys: ['Ctrl', 'K'] },
    { label: 'Open new chat', keys: ['Ctrl', 'Shift', 'O'] },
    { label: 'Toggle sidebar', keys: ['Ctrl', 'Shift', 'S'] },
    { label: 'Find in current chat', keys: ['Ctrl', 'F'] },
    { label: 'Open Settings', keys: ['Ctrl', ','] },
    { label: 'Show keyboard shortcuts', keys: ['Ctrl', '/'] },
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl space-y-4 ${
          isDark
            ? 'bg-[#212121] border-[#383838] text-white'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-[#10A37F]" />
            <h3 className="text-base font-bold">Keyboard shortcuts</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-[#9B9B9B] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {shortcuts.map((s, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between text-xs py-1.5 border-b border-[#2E2E2E]/60 last:border-0"
            >
              <span className="text-[#B4B4B4]">{s.label}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono border ${
                      isDark
                        ? 'bg-[#171717] border-[#383838] text-[#ECECEC]'
                        : 'bg-neutral-100 border-neutral-300 text-neutral-800'
                    }`}
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
