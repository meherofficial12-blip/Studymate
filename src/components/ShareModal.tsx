import React from 'react';
import {
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { OpenAILogo } from './OpenAILogo';
import { APP_NAME } from '../constants';

interface ShareModalProps {
  isOpen: boolean;
  title: string;
  shareText: string;
  onClose: () => void;
  theme: 'dark' | 'light';
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  title,
  shareText,
  onClose,
  theme,
}) => {
  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const encodedText = encodeURIComponent(shareText);
  const encodedTitle = encodeURIComponent(title);

  const handleNativeSystemShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: shareText,
        });
        onClose();
      } catch {
        // User dismissed native share sheet
      }
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([shareText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^a-z0-9-_]/gi, '_').slice(0, 36) || 'chat'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs animate-menu-pop-up">
      <div
        className={`w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-3xl border p-4 sm:p-6 shadow-2xl space-y-4 sm:space-y-5 ${
          isDark
            ? 'bg-[#212121] border-[#383838] text-[#ECECEC]'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <OpenAILogo className="w-7 h-7 rounded-lg shadow-sm" />
            <div>
              <h3 className="text-base font-semibold tracking-tight">
                {title}
              </h3>
              <p className="text-xs text-[#9B9B9B]">
                Share directly to your favorite app
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
              isDark
                ? 'text-[#9B9B9B] hover:text-white hover:bg-[#2F2F2F]'
                : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview Card */}
        <div
          className={`p-3.5 rounded-2xl border max-h-44 overflow-y-auto text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
            isDark
              ? 'bg-[#171717] border-[#2E2E2E] text-[#D4D4D4]'
              : 'bg-neutral-50 border-neutral-200 text-neutral-700'
          }`}
        >
          {shareText}
        </div>

        {/* Direct Share Targets (No Copy!) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* WhatsApp */}
          <a
            href={`https://api.whatsapp.com/send?text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-medium transition-all hover:-translate-y-0.5 cursor-pointer ${
              isDark
                ? 'bg-[#1A1A1A] border-[#333333] hover:border-emerald-500/50 hover:bg-emerald-500/10'
                : 'bg-neutral-50 border-neutral-200 hover:bg-emerald-50'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-[#25D366]/20 text-[#25D366] flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span>WhatsApp</span>
          </a>

          {/* Telegram */}
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(
              window.location.href
            )}&text=${encodedText}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-medium transition-all hover:-translate-y-0.5 cursor-pointer ${
              isDark
                ? 'bg-[#1A1A1A] border-[#333333] hover:border-sky-500/50 hover:bg-sky-500/10'
                : 'bg-neutral-50 border-neutral-200 hover:bg-sky-50'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-[#0088CC]/20 text-[#38BDF8] flex items-center justify-center">
              <Send className="w-5 h-5" />
            </div>
            <span>Telegram</span>
          </a>

          {/* X / Twitter */}
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
              shareText.slice(0, 260)
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-medium transition-all hover:-translate-y-0.5 cursor-pointer ${
              isDark
                ? 'bg-[#1A1A1A] border-[#333333] hover:border-white/40 hover:bg-white/5'
                : 'bg-neutral-50 border-neutral-200 hover:bg-neutral-100'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-white/10 text-white flex items-center justify-center">
              <ExternalLink className="w-5 h-5" />
            </div>
            <span>Post on X</span>
          </a>

          {/* Email */}
          <a
            href={`mailto:?subject=${encodedTitle}&body=${encodedText}`}
            onClick={onClose}
            className={`flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border text-xs font-medium transition-all hover:-translate-y-0.5 cursor-pointer ${
              isDark
                ? 'bg-[#1A1A1A] border-[#333333] hover:border-amber-500/50 hover:bg-amber-500/10'
                : 'bg-neutral-50 border-neutral-200 hover:bg-amber-50'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <span>Email</span>
          </a>
        </div>

        {/* Bottom Actions: System Share Sheet & Download File */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={handleNativeSystemShare}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#10A37F] hover:opacity-95 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#10A37F]/25"
            >
              <Share2 className="w-4 h-4" />
              <span>Share via Device...</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadTxt}
            className={`flex-1 py-2.5 px-4 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              isDark
                ? 'bg-[#2A2A2A] border-[#3E3E3E] hover:bg-[#343434] text-white'
                : 'bg-neutral-100 border-neutral-300 hover:bg-neutral-200 text-neutral-900'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>Save Share File</span>
          </button>
        </div>
      </div>
    </div>
  );
};
