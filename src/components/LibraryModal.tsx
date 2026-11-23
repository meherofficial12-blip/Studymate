import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Maximize2,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { LibraryItem } from '../types';
import { processUploadedFiles } from '../utils/fileUpload';

interface LibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: LibraryItem[];
  onAddItems: (newItems: LibraryItem[]) => void;
  onDeleteItem: (id: string) => void;
  onOpenChatFromItem?: (conversationId: string) => void;
  onStartCreateImage?: () => void;
  inlinePage?: boolean;
  theme: 'dark' | 'light';
}

export const LibraryModal: React.FC<LibraryModalProps> = ({
  isOpen,
  onClose,
  items,
  onAddItems,
  onDeleteItem,
  onOpenChatFromItem,
  onStartCreateImage,
  inlinePage = false,
  theme,
}) => {
  const [filter, setFilter] = useState<'all' | 'image' | 'video' | 'file'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewItem, setPreviewItem] = useState<LibraryItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const filteredItems = items.filter((item) => {
    const matchesFilter = filter === 'all' || item.type === filter;
    const matchesSearch =
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.conversationTitle || '')
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const { attachments } = await processUploadedFiles(files, 'lib');
    const uploaded: LibraryItem[] = attachments.map((att) => ({
      id: att.id,
      name: att.name,
      type: att.mimeType.startsWith('image/')
        ? 'image'
        : att.mimeType.startsWith('video/')
        ? 'video'
        : 'file',
      mimeType: att.mimeType,
      dataUrl: att.data,
      createdAt: Date.now(),
      conversationTitle: 'Uploaded to Library',
      size: att.size,
    }));

    if (uploaded.length > 0) {
      onAddItems(uploaded);
    }
    e.target.value = '';
  };

  const handleDownload = (item: LibraryItem) => {
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = item.name;
    a.click();
  };

  return (
    <div
      className={
        inlinePage
          ? 'flex-1 flex flex-col h-full overflow-hidden'
          : 'fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4'
      }
    >
      <div
        className={
          inlinePage
            ? 'flex-1 flex flex-col h-full overflow-hidden'
            : `w-full max-w-5xl rounded-2xl border overflow-hidden shadow-2xl flex flex-col max-h-[86vh] ${
                isDark
                  ? 'bg-[#212121] border-[#333333] text-[#ECECEC]'
                  : 'bg-white border-neutral-200 text-neutral-900'
              }`
        }
      >
        {/* Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 border-b ${
            isDark ? 'border-[#282A31]' : 'border-neutral-200'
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
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold truncate">Library</h2>
              <p className="text-[11px] sm:text-xs text-[#8E939E] truncate">
                All your saved images, videos, and media files
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*,.pdf,.doc,.docx,.txt,.md,.csv,.json"
              onChange={handleUploadMedia}
              className="hidden"
            />
            {onStartCreateImage && (
              <button
                type="button"
                onClick={onStartCreateImage}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  isDark
                    ? 'border-[#2C2E35] bg-[#1E1F23] hover:bg-[#2A2C32] text-white'
                    : 'border-neutral-200 bg-neutral-100 hover:bg-neutral-200 text-neutral-900'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#4D6BFE]" />
                <span>Create image</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Upload</span>
            </button>
            {!inlinePage && (
              <button
                type="button"
                onClick={onClose}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  isDark ? 'hover:bg-[#2F2F2F] text-[#9B9B9B]' : 'hover:bg-neutral-100'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="px-3 sm:px-6 pt-3 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: 'all', label: 'All Media' },
                { id: 'image', label: 'Images' },
                { id: 'video', label: 'Videos' },
                { id: 'file', label: 'Files' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#4D6BFE] text-white'
                    : isDark
                    ? 'bg-[#1E1F23] text-[#B4B4B4] hover:text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#9B9B9B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search images or videos..."
              className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none focus:border-[#4D6BFE] ${
                isDark
                  ? 'bg-[#121316] border-[#2C2E35] text-white'
                  : 'bg-neutral-50 border-neutral-300 text-neutral-900'
              }`}
            />
          </div>
        </div>

        {/* Media Grid */}
        <div className="flex-1 p-3 sm:p-6 overflow-y-auto overflow-x-hidden pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {filteredItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#2A2A2A] text-[#9B9B9B] flex items-center justify-center mx-auto">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div className="text-sm font-medium">No media in Library yet</div>
              <p className="text-xs text-[#9B9B9B] max-w-sm mx-auto">
                Any images, videos, or files you attach in chats or upload here will be automatically saved to your Library.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={`group rounded-2xl border overflow-hidden flex flex-col justify-between transition-colors ${
                    isDark
                      ? 'bg-[#171717] border-[#2E2E2E] hover:border-[#424242]'
                      : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  {/* Thumbnail */}
                  <div className="relative h-44 bg-[#111111] flex items-center justify-center overflow-hidden">
                    {item.type === 'image' ? (
                      <img
                        src={item.dataUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : item.type === 'video' ? (
                      <video
                        src={item.dataUrl}
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-[#9B9B9B]">
                        <FileText className="w-10 h-10 text-[#10A37F]" />
                        <span className="text-xs font-mono uppercase">
                          {item.mimeType.split('/')[1] || 'FILE'}
                        </span>
                      </div>
                    )}

                    {/* Hover Overlay Actions */}
                    <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      {item.type !== 'file' && (
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          title="Preview full screen"
                          className="p-1.5 rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        title="Download"
                        className="p-1.5 rounded-lg bg-black/75 text-white hover:bg-black cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        title="Delete from Library"
                        className="p-1.5 rounded-lg bg-black/75 text-red-400 hover:bg-black cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata Footer */}
                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#9B9B9B] mt-1 flex items-center gap-1.5 truncate">
                        <span className="capitalize">{item.type}</span>
                        <span>·</span>
                        <span className="truncate">
                          {item.conversationTitle || 'Saved Media'}
                        </span>
                      </div>
                    </div>
                    {item.conversationId && onOpenChatFromItem && (
                      <button
                        type="button"
                        onClick={() => onOpenChatFromItem(item.conversationId!)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-[#10A37F]/15 text-[#10A37F] hover:bg-[#10A37F]/25 shrink-0 cursor-pointer flex items-center gap-1"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Open chat</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Preview */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-6"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="max-w-4xl max-h-[82vh] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              className="absolute -top-10 right-0 p-2 text-white hover:text-neutral-300 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            {previewItem.type === 'image' ? (
              <img
                src={previewItem.dataUrl}
                alt={previewItem.name}
                referrerPolicy="no-referrer"
                className="max-h-[78vh] rounded-xl object-contain"
              />
            ) : (
              <video
                src={previewItem.dataUrl}
                controls
                autoPlay
                className="max-h-[78vh] rounded-xl"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
