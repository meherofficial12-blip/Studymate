import React, { useEffect, useState } from 'react';
import { Brain, ChevronDown, ChevronUp, Copy, Check, Sparkles } from 'lucide-react';

interface ThinkingBlockProps {
  thought: string;
  isThinking?: boolean;
  thoughtDuration?: number;
  theme?: 'dark' | 'light';
}

export const ThinkingBlock: React.FC<ThinkingBlockProps> = ({
  thought,
  isThinking = false,
  thoughtDuration,
  theme = 'dark',
}) => {
  // DeepSeek style: auto-expanded while thinking, can be collapsed/expanded by user
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [elapsed, setElapsed] = useState<number>(thoughtDuration || 0);
  const [copied, setCopied] = useState(false);

  // Live timer while thinking is active
  useEffect(() => {
    if (!isThinking) {
      if (thoughtDuration) setElapsed(thoughtDuration);
      return;
    }
    const start = Date.now();
    const interval = setInterval(() => {
      setElapsed(Number(((Date.now() - start) / 1000).toFixed(1)));
    }, 100);
    return () => clearInterval(interval);
  }, [isThinking, thoughtDuration]);

  // When thinking finishes, auto-collapse or keep as user prefers (standard DeepSeek keeps it collapsed by default once done)
  useEffect(() => {
    if (!isThinking && thought && !thoughtDuration) {
      // Completed just now
      setIsExpanded(false);
    }
  }, [isThinking, thought, thoughtDuration]);

  if (!thought && !isThinking) return null;

  const isDark = theme === 'dark';

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(thought);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedDuration =
    elapsed > 0 ? `${elapsed.toFixed(1)}s` : 'a few seconds';

  return (
    <div className="my-2.5 w-full max-w-full min-w-0 transition-all duration-300">
      <div
        className={`rounded-2xl border transition-colors overflow-hidden ${
          isDark
            ? 'bg-[#18191E] border-[#2C2E38] text-[#ECECEC]'
            : 'bg-slate-50 border-slate-200 text-slate-800'
        }`}
      >
        {/* DeepSeek R1 Thinking Header */}
        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium cursor-pointer transition-colors select-none ${
            isDark
              ? 'hover:bg-white/[0.03] text-slate-300'
              : 'hover:bg-slate-100 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2 truncate min-w-0">
            {isThinking ? (
              <div className="relative flex items-center justify-center shrink-0 w-4 h-4">
                <Brain className="w-3.5 h-3.5 text-sky-400 animate-pulse" />
                <span className="absolute inset-0 rounded-full border border-sky-400/50 animate-ping opacity-75" />
              </div>
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            )}

            <span className="font-semibold text-sky-400">
              {isThinking ? 'Thinking Process' : 'Thought for'}
            </span>
            <span
              className={`text-[11px] px-2 py-0.5 rounded-full font-mono ${
                isDark
                  ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                  : 'bg-sky-100 text-sky-700 border border-sky-200'
              }`}
            >
              {formattedDuration}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 text-slate-400">
            {isExpanded && thought && (
              <span
                onClick={handleCopy}
                title="Copy thinking process"
                className={`p-1 rounded-md transition-colors ${
                  isDark ? 'hover:bg-white/10 hover:text-white' : 'hover:bg-slate-200 text-slate-600'
                }`}
              >
                {copied ? (
                  <Check className="w-3 h-3 text-emerald-400" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </span>
            )}
            <span className="text-[11px] opacity-75">
              {isExpanded ? 'Collapse' : 'Expand'}
            </span>
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </div>
        </button>

        {/* Collapsible Thinking Body */}
        {isExpanded && (
          <div
            className={`px-4 py-3 border-t text-[12.5px] sm:text-[13px] leading-relaxed font-mono whitespace-pre-wrap break-words border-dashed transition-all ${
              isDark
                ? 'border-[#2C2E38] text-[#9EA3B0] bg-[#121318]/60'
                : 'border-slate-200 text-slate-600 bg-white/70'
            }`}
          >
            {thought ? (
              thought
            ) : (
              <div className="flex items-center gap-2 py-1 text-sky-400 italic font-sans text-xs">
                <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
                <span>Analyzing request, decomposing into sub-problems, and formulating proof...</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
