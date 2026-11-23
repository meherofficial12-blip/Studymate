import React, { useState } from 'react';
import { Check, Copy, Play, Terminal } from 'lucide-react';
import { CanvasArtifact } from '../types';

interface MarkdownRendererProps {
  content: string;
  onOpenCanvas?: (artifact: CanvasArtifact) => void;
  messageId: string;
  theme: 'dark' | 'light';
}

const isSafeExternalUrl = (rawUrl: string): boolean => {
  try {
    const parsed = new URL(rawUrl, 'https://example.com');
    return (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:'
    );
  } catch {
    return false;
  }
};

// Convert any LaTeX syntax (including partial streaming fragments or expressions wrapped inside **bold**)
// into clean, human-readable textbook math notation — never leaking raw `$` or `\frac{...}{...}` to the student.
const SUBSCRIPT_MAP: Record<string, string> = {
  '0': '₀',
  '1': '₁',
  '2': '₂',
  '3': '₃',
  '4': '₄',
  '5': '₅',
  '6': '₆',
  '7': '₇',
  '8': '₈',
  '9': '₉',
};

const SUPERSCRIPT_MAP: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  n: 'ⁿ',
};

function formatHumanMath(rawExpr: string): string {
  let s = rawExpr.trim();

  // Handle nested or simple \frac{num}{den} cleanly
  for (let pass = 0; pass < 4; pass++) {
    s = s.replace(
      /\\(?:d|t|c)?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g,
      (_m, numRaw, denRaw) => {
        const num = numRaw.trim();
        const den = denRaw.trim();
        const wrapNum = /[+\-\s]/.test(num) && !/^\(.*\)$/.test(num) ? `(${num})` : num;
        const wrapDen = /[+\-\s]/.test(den) && !/^\(.*\)$/.test(den) ? `(${den})` : den;
        return `${wrapNum}/${wrapDen}`;
      }
    );
  }

  s = s
    .replace(/\\(?:text|mathrm|mathbf|mathit|boldsymbol|operatorname)\s*\{([^{}]*)\}/g, '$1')
    .replace(/\\sqrt\s*\[([^\]]+)\]\s*\{([^{}]*)\}/g, (_m, root, inner) => `${root.trim()}√(${inner.trim()})`)
    .replace(/\\sqrt\s*\{([^{}]*)\}/g, (_m, inner) => {
      const t = inner.trim();
      return /^[a-zA-Z0-9]+$/.test(t) ? `√${t}` : `√(${t})`;
    })
    .replace(/\\sqrt\b/g, '√')
    .replace(/\\left\b|\\right\b|\\big\b|\\Big\b|\\bigl\b|\\bigr\b/g, '')
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\pm\b/g, '±')
    .replace(/\\mp\b/g, '∓')
    .replace(/\\neq\b|\\ne\b/g, '≠')
    .replace(/\\leq\b|\\le\b/g, '≤')
    .replace(/\\geq\b|\\ge\b/g, '≥')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\delta\b/g, 'δ')
    .replace(/\\lambda\b/g, 'λ')
    .replace(/\\mu\b/g, 'μ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\degree\b|\\circ\b/g, '°')
    .replace(/\\rightarrow\b|\\to\b|\\implies\b/g, '→')
    .replace(/\\Rightarrow\b/g, '⇒')
    .replace(/\\leftrightarrow\b/g, '↔')
    .replace(/\\therefore\b/g, '∴')
    .replace(/\\because\b/g, '∵')
    .replace(/\\in\b/g, '∈')
    .replace(/\\notin\b/g, '∉')
    .replace(/\\subset\b/g, '⊂')
    .replace(/\\cup\b/g, '∪')
    .replace(/\\cap\b/g, '∩')
    .replace(/\^\s*\{([0-9n]+)\}/g, (_m, exp) =>
      exp
        .split('')
        .map((ch: string) => SUPERSCRIPT_MAP[ch] || ch)
        .join('')
    )
    .replace(/\^([0-9n])\b/g, (_m, ch) => SUPERSCRIPT_MAP[ch] || `^${ch}`)
    .replace(/\^\s*\{([^{}]+)\}/g, '^($1)')
    .replace(/_\s*\{([0-9]+)\}/g, (_m, sub) =>
      sub
        .split('')
        .map((ch: string) => SUBSCRIPT_MAP[ch] || ch)
        .join('')
    )
    .replace(/_([0-9])\b/g, (_m, ch) => SUBSCRIPT_MAP[ch] || `_${ch}`)
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return s;
}

function cleanTextSegmentMath(text: string): string {
  let out = text;

  // Convert \[...\] and \(...\) delimiters cleanly
  out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_m, inner) => formatHumanMath(inner));
  out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_m, inner) => formatHumanMath(inner));

  // Convert complete inline $...$ expressions (skip currency like "$50 and $100")
  out = out.replace(/\$([^$\n]+)\$/g, (full, inner) => {
    if (/^\s|\s$/.test(inner) || /^\d[\d,.\s]*(?:and|or|to)?\s*$/i.test(inner.trim())) {
      return full;
    }
    return formatHumanMath(inner);
  });

  // Clean any partial/unclosed streaming math fragment like "$x = \frac{1}{2}" at line end
  out = out.replace(/\$([a-zA-Z\\][^$\n]*)$/, (_m, partial) =>
    formatHumanMath(partial)
  );

  // Also convert any bare LaTeX tokens outside $ delimiters (e.g. `\frac{1}{2}`, `\sqrt{25}`)
  if (/\\(?:frac|dfrac|tfrac|sqrt|times|div|pm|neq|leq|le|geq|ge|approx|cdot|text|mathrm|mathbf|infty|pi|theta|Delta)/.test(out)) {
    out = out.replace(
      /\\(?:d|t|c)?frac\s*\{[^{}]*\}\s*\{[^{}]*\}|\\sqrt\s*(?:\[[^\]]+\]\s*)?\{[^{}]*\}|\\(?:text|mathrm|mathbf)\s*\{[^{}]*\}|\\(?:times|div|pm|mp|neq|ne|leq|le|geq|ge|approx|cdot|infty|pi|theta|alpha|beta|Delta|rightarrow|Rightarrow|therefore|because|degree|circ)\b/g,
      (token) => ` ${formatHumanMath(token)} `
    );
  }

  return out;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  onOpenCanvas,
  messageId,
  theme,
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Split content into fenced code blocks and text segments (math delimiters inside text render cleanly as normal human textbook notation)
  const segments: Array<{
    type: 'text' | 'code' | 'math';
    content: string;
    language?: string;
  }> = [];

  // Match fenced code blocks ```lang ... ``` and display math $$ ... $$
  const blockRegex = /(?:```([a-zA-Z0-9_-]*)\n([\s\S]*?)(?:```|$))|(?:\$\$([\s\S]*?)\$\$)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: cleanTextSegmentMath(content.slice(lastIndex, match.index)),
      });
    }

    if (match[2] !== undefined) {
      // Code block
      segments.push({
        type: 'code',
        language: (match[1] || 'text').toLowerCase(),
        content: match[2].replace(/\n$/, ''),
      });
    } else if (match[3] !== undefined) {
      // Display math ($$...$$): render cleanly in a subtle highlighted formula card without raw LaTeX
      const cleanFormula = formatHumanMath(match[3]);
      segments.push({
        type: 'math',
        content: cleanFormula,
      });
    }

    lastIndex = blockRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    segments.push({
      type: 'text',
      content: cleanTextSegmentMath(content.slice(lastIndex)),
    });
  }

  const renderInlineFormatting = (text: string, depth = 0): React.ReactNode => {
    const cleaned = cleanTextSegmentMath(text);
    // Parse inline code `...`, bold **...**, italic *...*, and links [text](url)
    const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
    const parts = cleaned.split(tokenRegex);

    return parts.map((part, idx) => {
      // Inline code: `...` (render pure numeric/math expressions as normal highlighted text instead of dark code pills)
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        const inner = formatHumanMath(part.slice(1, -1));
        if (
          inner.length <= 40 &&
          (/^[\d.,+\-*/=%°()√²³ⁿ₀-₉\s×÷±≠≤≥≈a-zA-Z]+$/.test(inner.trim()) &&
            (/\d/.test(inner) || /=/.test(inner)))
        ) {
          return (
            <span key={idx} className="font-semibold">
              {inner}
            </span>
          );
        }
        return (
          <code
            key={idx}
            className={`px-1.5 py-0.5 rounded text-[13.5px] font-mono break-words [overflow-wrap:anywhere] ${
              theme === 'dark'
                ? 'bg-[#25272F] text-white'
                : 'bg-neutral-200/80 text-neutral-900'
            }`}
          >
            {part.slice(1, -1)}
          </code>
        );
      }

      // Bold: **...** (recursively formats inline math/links inside bold, full opacity for real color emojis)
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const innerBold = part.slice(2, -2);
        return (
          <strong
            key={idx}
            className={`font-semibold ${
              theme === 'dark' ? 'text-white' : 'text-neutral-950'
            }`}
          >
            {depth < 2 ? renderInlineFormatting(innerBold, depth + 1) : innerBold}
          </strong>
        );
      }

      // Italic: *...* (no opacity reduction so emojis never appear washed out)
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        const innerItalic = part.slice(1, -1);
        return (
          <em key={idx} className="italic">
            {depth < 2 ? renderInlineFormatting(innerItalic, depth + 1) : innerItalic}
          </em>
        );
      }

      // Links: [text](url) with strict protocol allowlist
      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const href = linkMatch[2].trim();
        if (!isSafeExternalUrl(href)) {
          return linkMatch[1];
        }
        return (
          <a
            key={idx}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4D6BFE] underline underline-offset-2 hover:opacity-80 transition-opacity font-medium"
          >
            {linkMatch[1]}
          </a>
        );
      }

      return part;
    });
  };

  const renderTextBlock = (text: string, blockKey: number) => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Table detection
      if (
        line.trim().startsWith('|') &&
        i + 1 < lines.length &&
        lines[i + 1].trim().match(/^\|?[\s-:|]+\|?$/)
      ) {
        const headerCells = line
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        i += 2; // Skip header and separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          const rowCells = lines[i]
            .trim()
            .replace(/^\||\|$/g, '')
            .split('|')
            .map((c) => c.trim());
          rows.push(rowCells);
          i++;
        }
        elements.push(
          <div
            key={`table-${blockKey}-${i}`}
            className={`my-4 overflow-x-auto rounded-xl border shadow-xs ${
              theme === 'dark' ? 'border-[#333333] bg-[#16171B]' : 'border-neutral-200 bg-white'
            }`}
          >
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className={
                    theme === 'dark'
                      ? 'bg-[#21232B] text-[#ECECEC] border-b border-[#333333]'
                      : 'bg-neutral-100 text-neutral-900 border-b border-neutral-200'
                  }
                >
                  {headerCells.map((cell, cIdx) => (
                    <th key={cIdx} className="py-2.5 px-3.5 font-semibold">
                      {renderInlineFormatting(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2F2F2F]/50">
                {rows.map((r, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      theme === 'dark'
                        ? 'hover:bg-[#1E2028]'
                        : 'hover:bg-neutral-50'
                    }
                  >
                    {r.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="py-2.5 px-3.5 tabular-nums"
                      >
                        {renderInlineFormatting(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      // Headings
      if (line.startsWith('### ')) {
        elements.push(
          <h3
            key={`h3-${blockKey}-${i}`}
            className={`text-base sm:text-lg font-semibold mt-5 mb-2 tracking-tight ${
              theme === 'dark' ? 'text-sky-300' : 'text-[#2563EB]'
            }`}
          >
            {renderInlineFormatting(line.slice(4))}
          </h3>
        );
        i++;
        continue;
      }
      if (line.startsWith('## ')) {
        elements.push(
          <h2
            key={`h2-${blockKey}-${i}`}
            className={`text-lg sm:text-xl font-bold mt-6 mb-2.5 tracking-tight ${
              theme === 'dark' ? 'text-white' : 'text-neutral-900'
            }`}
          >
            {renderInlineFormatting(line.slice(3))}
          </h2>
        );
        i++;
        continue;
      }
      if (line.startsWith('# ')) {
        elements.push(
          <h1
            key={`h1-${blockKey}-${i}`}
            className={`text-xl sm:text-2xl font-bold mt-6 mb-3 tracking-tight ${
              theme === 'dark' ? 'text-white' : 'text-neutral-950'
            }`}
          >
            {renderInlineFormatting(line.slice(2))}
          </h1>
        );
        i++;
        continue;
      }

      // Blockquote
      if (line.startsWith('> ')) {
        elements.push(
          <blockquote
            key={`bq-${blockKey}-${i}`}
            className="border-l-3 border-sky-500 pl-4 py-1.5 my-3 italic opacity-95 bg-sky-500/[0.04] rounded-r-lg"
          >
            {renderInlineFormatting(line.slice(2))}
          </blockquote>
        );
        i++;
        continue;
      }

      // Unordered list
      if (line.match(/^\s*[-*]\s+/)) {
        const listItems: string[] = [];
        while (i < lines.length && lines[i].match(/^\s*[-*]\s+/)) {
          listItems.push(lines[i].replace(/^\s*[-*]\s+/, ''));
          i++;
        }
        elements.push(
          <ul
            key={`ul-${blockKey}-${i}`}
            className="my-3 space-y-1.5 pl-5 list-disc"
          >
            {listItems.map((item, lIdx) => (
              <li key={lIdx} className="leading-relaxed">
                {renderInlineFormatting(item)}
              </li>
            ))}
          </ul>
        );
        continue;
      }

      // Ordered list (preserves explicit step numbers even across separated paragraphs)
      if (line.match(/^\s*\d+\.\s+/)) {
        const listItems: Array<{ num: number; text: string }> = [];
        while (i < lines.length && lines[i].match(/^\s*\d+\.\s+/)) {
          const m = lines[i].match(/^\s*(\d+)\.\s+(.*)$/);
          if (m) {
            listItems.push({ num: parseInt(m[1], 10), text: m[2] });
          }
          i++;
        }
        elements.push(
          <ol
            key={`ol-${blockKey}-${i}`}
            start={listItems[0]?.num ?? 1}
            className="my-2.5 space-y-1.5 pl-6 list-decimal"
          >
            {listItems.map((item, lIdx) => (
              <li
                key={lIdx}
                value={item.num}
                className="leading-relaxed pl-0.5 marker:font-medium"
              >
                {renderInlineFormatting(item.text)}
              </li>
            ))}
          </ol>
        );
        continue;
      }

      // Empty line / paragraph break
      if (!line.trim()) {
        i++;
        continue;
      }

      // Regular paragraph
      elements.push(
        <p key={`p-${blockKey}-${i}`} className="my-1.5 leading-[1.65]">
          {renderInlineFormatting(line)}
        </p>
      );
      i++;
    }

    return elements;
  };

  return (
    <div className="w-full max-w-full min-w-0 text-[15px] sm:text-[15.5px] space-y-1.5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 break-words [overflow-wrap:anywhere] overflow-hidden">
      {segments.map((seg, idx) => {
        // 1. Display formula block ($$...$$) -> clean readable textbook formula box (no raw LaTeX or font mismatch)
        if (seg.type === 'math') {
          return (
            <div
              key={idx}
              className={`my-3 px-4 py-3 rounded-2xl border text-center font-semibold text-[15.5px] sm:text-base overflow-x-auto ${
                theme === 'dark'
                  ? 'bg-[#16171E] border-[#2C2E38] text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              {seg.content}
            </div>
          );
        }

        // 2. Code Block
        if (seg.type === 'code') {
          const lang = seg.language || 'code';
          const isPreviewable =
            lang === 'html' ||
            lang === 'svg' ||
            lang === 'xml' ||
            lang === 'jsx' ||
            lang === 'tsx' ||
            lang === 'javascript' ||
            lang === 'js';

          return (
            <div
              key={idx}
              className="my-3.5 w-full max-w-full min-w-0 rounded-2xl overflow-hidden border border-[#2E2E2E] bg-[#0D0D10] text-[#ECECEC] shadow-sm"
            >
              {/* Code Header */}
              <div className="flex items-center justify-between gap-2 px-3.5 sm:px-4 py-2 bg-[#17181F] border-b border-[#262833] text-xs text-[#B4B4B4] select-none w-full min-w-0">
                <div className="flex items-center gap-1.5 font-mono truncate min-w-0">
                  <Terminal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="truncate font-semibold text-[11.5px] sm:text-xs text-sky-300">
                    {lang}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {onOpenCanvas && isPreviewable && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenCanvas({
                          title: `${lang.toUpperCase()} Snippet`,
                          language: lang,
                          code: seg.content,
                          messageId,
                        })
                      }
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3 text-sky-400 shrink-0" />
                      <span>Run & Preview</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyCode(seg.content, idx)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-white/10 text-[11px] sm:text-xs text-[#B4B4B4] hover:text-white transition-colors cursor-pointer"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="text-emerald-400 font-medium">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Copy code</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Code Body */}
              <div className="w-full max-w-full overflow-x-auto">
                <pre className="p-3.5 sm:p-4 text-[12.5px] sm:text-[13.5px] leading-[1.65] font-mono text-[#E4E4E4] [tab-size:2] m-0">
                  <code className="block whitespace-pre font-mono">
                    {seg.content}
                  </code>
                </pre>
              </div>
            </div>
          );
        }

        // 3. Text & Paragraphs
        return (
          <React.Fragment key={idx}>
            {renderTextBlock(seg.content, idx)}
          </React.Fragment>
        );
      })}
    </div>
  );
};
