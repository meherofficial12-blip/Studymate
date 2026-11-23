import { Attachment } from '../types';

const MAX_NON_IMAGE_BYTES = 20 * 1024 * 1024; // 20 MB limit per document/video
const IMAGE_COMPRESS_THRESHOLD = 900 * 1024; // Compress images above ~900 KB
const MAX_IMAGE_DIMENSION = 1920;

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function resolveAttachmentMime(file: File): string {
  const rawType = (file.type || '').toLowerCase();
  if (rawType && rawType !== 'application/octet-stream') {
    return rawType === 'image/jpg' ? 'image/jpeg' : rawType;
  }

  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) return 'application/pdf';
  if (name.endsWith('.docx'))
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (name.endsWith('.doc')) return 'application/msword';
  if (name.endsWith('.pptx'))
    return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  if (name.endsWith('.xlsx'))
    return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (name.endsWith('.png')) return 'image/png';
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg';
  if (name.endsWith('.webp')) return 'image/webp';
  if (name.endsWith('.gif')) return 'image/gif';
  if (name.endsWith('.heic')) return 'image/heic';
  if (name.endsWith('.txt') || name.endsWith('.log')) return 'text/plain';
  if (name.endsWith('.md')) return 'text/markdown';
  if (name.endsWith('.csv')) return 'text/csv';
  if (name.endsWith('.json')) return 'application/json';
  if (name.endsWith('.html') || name.endsWith('.htm')) return 'text/html';
  if (name.endsWith('.xml')) return 'application/xml';
  if (name.endsWith('.py')) return 'text/x-python';
  if (name.endsWith('.js')) return 'text/javascript';
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'text/typescript';
  if (name.endsWith('.mp4')) return 'video/mp4';
  if (name.endsWith('.webm')) return 'video/webm';

  return 'application/octet-stream';
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

async function compressImageIfNeeded(
  file: File,
  dataUrl: string,
  mimeType: string
): Promise<{ dataUrl: string; mimeType: string; size: number }> {
  const skipCompress =
    mimeType === 'image/gif' ||
    mimeType === 'image/svg+xml' ||
    (file.size <= IMAGE_COMPRESS_THRESHOLD && mimeType !== 'image/heic');

  if (skipCompress) {
    return { dataUrl, mimeType, size: file.size };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
          const ratio = Math.min(
            MAX_IMAGE_DIMENSION / width,
            MAX_IMAGE_DIMENSION / height
          );
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl, mimeType, size: file.size });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = mimeType === 'image/png' ? 'image/png' : 'image/jpeg';
        const compressed =
          outMime === 'image/png'
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', 0.86);

        const approxBytes = Math.round((compressed.length * 3) / 4);
        if (compressed && compressed.length < dataUrl.length) {
          resolve({
            dataUrl: compressed,
            mimeType: outMime,
            size: approxBytes,
          });
        } else {
          resolve({ dataUrl, mimeType, size: file.size });
        }
      } catch {
        resolve({ dataUrl, mimeType, size: file.size });
      }
    };
    img.onerror = () => resolve({ dataUrl, mimeType, size: file.size });
    img.src = dataUrl;
  });
}

export async function processUploadedFiles(
  fileList: FileList | File[],
  idPrefix = 'att'
): Promise<{
  attachments: Attachment[];
  rejected: string[];
}> {
  const files = Array.from(fileList || []);
  const attachments: Attachment[] = [];
  const rejected: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const resolvedMime = resolveAttachmentMime(file);
    const isImage = resolvedMime.startsWith('image/');

    if (!isImage && file.size > MAX_NON_IMAGE_BYTES) {
      rejected.push(`${file.name} (max 20 MB)`);
      continue;
    }

    if (file.size === 0) {
      rejected.push(`${file.name} (empty file)`);
      continue;
    }

    try {
      const rawDataUrl = await readAsDataUrl(file);
      if (!rawDataUrl) {
        rejected.push(file.name);
        continue;
      }

      if (isImage) {
        const processed = await compressImageIfNeeded(
          file,
          rawDataUrl,
          resolvedMime
        );
        attachments.push({
          id: `${idPrefix}-${Date.now()}-${i}-${Math.random()
            .toString(36)
            .slice(2, 6)}`,
          name: file.name,
          mimeType: processed.mimeType,
          data: processed.dataUrl,
          size: processed.size,
        });
      } else {
        attachments.push({
          id: `${idPrefix}-${Date.now()}-${i}-${Math.random()
            .toString(36)
            .slice(2, 6)}`,
          name: file.name,
          mimeType: resolvedMime,
          data: rawDataUrl,
          size: file.size,
        });
      }
    } catch {
      rejected.push(file.name);
    }
  }

  return { attachments, rejected };
}
