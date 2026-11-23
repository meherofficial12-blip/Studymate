import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  RefreshCw,
  X,
} from 'lucide-react';
import { CanvasArtifact } from '../types';

interface CanvasPanelProps {
  artifact: CanvasArtifact;
  onClose: () => void;
  onUpdateCode: (newCode: string) => void;
  theme: 'dark' | 'light';
}

export const CanvasPanel: React.FC<CanvasPanelProps> = ({
  artifact,
  onClose,
  onUpdateCode,
  theme,
}) => {
  const isHtmlPreviewable =
    artifact.language === 'html' ||
    artifact.language === 'svg' ||
    artifact.code.trim().startsWith('<');

  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'split'>(
    isHtmlPreviewable ? 'preview' : 'code'
  );
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const handleCopy = () => {
    navigator.clipboard.writeText(artifact.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext =
      artifact.language === 'html'
        ? 'html'
        : artifact.language === 'python'
        ? 'py'
        : artifact.language === 'typescript' || artifact.language === 'tsx'
        ? 'tsx'
        : 'txt';
    const blob = new Blob([artifact.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `canvas-snippet.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={`${
        expanded ? 'fixed inset-0 z-50' : 'w-full lg:w-[48%] xl:w-[50%] shrink-0'
      } h-full flex flex-col border-l transition-colors ${
        theme === 'dark'
          ? 'bg-[#171717] border-[#2E2E2E] text-[#ECECEC]'
          : 'bg-neutral-50 border-neutral-200 text-neutral-900'
      }`}
    >
      {/* Simple Canvas Header */}
      <div
        className={`flex items-center justify-between px-4 py-2.5 border-b ${
          theme === 'dark' ? 'border-[#2E2E2E]' : 'border-neutral-200'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Code2 className="w-4 h-4 text-[#10A37F] shrink-0" />
          <span className="font-semibold text-xs sm:text-sm truncate">
            {artifact.title}
          </span>
          <span
            className={`text-[11px] font-mono uppercase px-1.5 py-0.5 rounded ${
              theme === 'dark'
                ? 'bg-[#262626] text-[#9B9B9B]'
                : 'bg-neutral-200 text-neutral-600'
            }`}
          >
            {artifact.language}
          </span>
        </div>

        {/* Simple Actions */}
        <div className="flex items-center gap-1.5">
          {isHtmlPreviewable && (
            <div
              className={`flex items-center p-0.5 rounded-lg border ${
                theme === 'dark'
                  ? 'bg-[#212121] border-[#333333]'
                  : 'bg-neutral-200/70 border-neutral-300'
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'code'
                    ? theme === 'dark'
                      ? 'bg-[#2F2F2F] text-white'
                      : 'bg-white text-neutral-900 shadow-xs'
                    : 'text-[#9B9B9B] hover:text-white'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Code</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('split')}
                className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'split'
                    ? theme === 'dark'
                      ? 'bg-[#2F2F2F] text-white'
                      : 'bg-white text-neutral-900 shadow-xs'
                    : 'text-[#9B9B9B] hover:text-white'
                }`}
              >
                <span>Split</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === 'preview'
                    ? theme === 'dark'
                      ? 'bg-[#2F2F2F] text-white'
                      : 'bg-white text-neutral-900 shadow-xs'
                    : 'text-[#9B9B9B] hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
            </div>
          )}

          {(activeTab === 'preview' || activeTab === 'split') &&
            isHtmlPreviewable && (
              <button
                type="button"
                onClick={() => setIframeKey((k) => k + 1)}
                title="Reload preview"
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'hover:bg-[#2A2A2A] text-[#B4B4B4]'
                    : 'hover:bg-neutral-200 text-neutral-600'
                }`}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}

          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-[#2A2A2A] text-[#B4B4B4]'
                : 'hover:bg-neutral-200 text-neutral-600'
            }`}
          >
            {copied ? (
              <Check className="w-4 h-4 text-[#10A37F]" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Download file"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-[#2A2A2A] text-[#B4B4B4]'
                : 'hover:bg-neutral-200 text-neutral-600'
            }`}
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            title={expanded ? 'Exit fullscreen' : 'Fullscreen'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-[#2A2A2A] text-[#B4B4B4]'
                : 'hover:bg-neutral-200 text-neutral-600'
            }`}
          >
            {expanded ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close Canvas"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              theme === 'dark'
                ? 'hover:bg-[#2A2A2A] text-[#B4B4B4]'
                : 'hover:bg-neutral-200 text-neutral-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Simple Canvas Body */}
      <div className="flex-1 flex flex-col sm:flex-row overflow-hidden relative">
        {(activeTab === 'code' || activeTab === 'split' || !isHtmlPreviewable) && (
          <textarea
            value={artifact.code}
            onChange={(e) => onUpdateCode(e.target.value)}
            spellCheck={false}
            className={`flex-1 h-full p-4 font-mono text-[13px] leading-relaxed resize-none focus:outline-none ${
              activeTab === 'split' && isHtmlPreviewable
                ? 'border-b sm:border-b-0 sm:border-r border-[#2E2E2E]'
                : ''
            } ${
              theme === 'dark'
                ? 'bg-[#0F0F0F] text-[#E4E4E4]'
                : 'bg-neutral-900 text-neutral-100'
            }`}
          />
        )}

        {(activeTab === 'preview' || activeTab === 'split') &&
          isHtmlPreviewable && (
            <iframe
              key={iframeKey}
              title="Canvas Live Preview"
              srcDoc={artifact.code}
              sandbox="allow-scripts allow-forms"
              className="flex-1 h-full border-0 bg-white"
            />
          )}
      </div>
    </div>
  );
};
