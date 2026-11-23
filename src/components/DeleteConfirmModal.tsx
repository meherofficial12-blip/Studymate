import React from 'react';
import { X } from 'lucide-react';

interface DeleteConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  theme: 'dark' | 'light';
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
  theme,
}) => {
  if (!isOpen) return null;

  const isDark = theme === 'dark';

  return (
    <div
      onClick={onCancel}
      className="fixed inset-0 z-[250] flex items-start sm:items-center justify-center bg-black/65 backdrop-blur-xs pt-20 sm:pt-4 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`w-full max-w-[380px] rounded-3xl border p-5 sm:p-6 shadow-2xl transition-colors relative animate-menu-pop-up ${
          isDark
            ? 'bg-[#20222A] border-[#323540] text-[#ECECEC] shadow-black/80'
            : 'bg-white border-neutral-200 text-neutral-900 shadow-neutral-500/25'
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-base sm:text-lg font-semibold leading-snug">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            title="Close"
            aria-label="Close"
            className={`p-1 rounded-full transition-colors cursor-pointer shrink-0 ${
              isDark
                ? 'text-[#9CA3AF] hover:text-white hover:bg-[#2F323C]'
                : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p
          className={`text-[13.5px] leading-relaxed mb-5 break-words ${
            isDark ? 'text-[#B4B8C2]' : 'text-neutral-600'
          }`}
        >
          {description}
        </p>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
              isDark
                ? 'border-[#3E4250] bg-transparent hover:bg-[#2B2E38] text-[#ECECEC]'
                : 'border-neutral-300 bg-white hover:bg-neutral-100 text-neutral-800'
            }`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
            }}
            className="px-4 py-2 rounded-full text-sm font-medium bg-[#E02E2A] hover:bg-[#C92622] text-white transition-colors cursor-pointer shadow-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
