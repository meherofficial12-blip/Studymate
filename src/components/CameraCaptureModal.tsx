import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, Smartphone, X } from 'lucide-react';
import { Attachment } from '../types';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (attachment: Attachment) => void;
  theme: 'dark' | 'light';
}

export const CameraCaptureModal: React.FC<CameraCaptureModalProps> = ({
  isOpen,
  onClose,
  onCapture,
  theme,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>(
    'environment'
  );
  const [error, setError] = useState<string>('');
  const [starting, setStarting] = useState<boolean>(false);

  const stopActiveStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startCamera = async (mode: 'user' | 'environment') => {
    setError('');
    setStarting(true);
    stopActiveStream();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStarting(false);
      setError(
        'Live camera preview is unavailable here. Use "Open Device Camera" below to snap or upload a photo.'
      );
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode } },
          audio: false,
        });
      } catch {
        // Fallback to any available video camera if facingMode constraint isn't supported
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
    } catch {
      setError(
        'Camera permission denied or blocked in preview. Tap "Open Device Camera" below to capture directly.'
      );
    } finally {
      setStarting(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      startCamera(facingMode);
    } else {
      stopActiveStream();
    }
    return () => {
      stopActiveStream();
    };
  }, [isOpen, facingMode]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const handleTakePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/png');

    onCapture({
      id: `cam-${Date.now()}`,
      name: `Camera-Scan-${new Date().toLocaleTimeString().replace(/:/g, '-')}.png`,
      mimeType: 'image/png',
      data: dataUrl,
    });
    stopActiveStream();
    onClose();
  };

  const handleNativeCameraFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      onCapture({
        id: `cam-${Date.now()}`,
        name: file.name || `Camera-Scan-${Date.now()}.jpg`,
        mimeType: file.type || 'image/jpeg',
        data: dataUrl,
        size: file.size,
      });
      stopActiveStream();
      onClose();
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4">
      <div
        className={`w-full max-w-xl max-h-[90dvh] rounded-2xl border overflow-hidden shadow-2xl flex flex-col ${
          isDark
            ? 'bg-[#18191D] border-[#2C2E35] text-[#ECECEC]'
            : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        <input
          ref={nativeCameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleNativeCameraFile}
          className="hidden"
        />

        {/* Header */}
        <div
          className={`flex items-center justify-between px-4 sm:px-5 py-3 border-b ${
            isDark ? 'border-[#262830]' : 'border-neutral-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#4D6BFE]" />
            <span className="font-semibold text-sm">Scan / Camera</span>
          </div>
          <button
            type="button"
            onClick={() => {
              stopActiveStream();
              onClose();
            }}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isDark
                ? 'hover:bg-[#262830] text-[#9CA3AF]'
                : 'hover:bg-neutral-100 text-neutral-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="relative bg-black aspect-[4/3] sm:aspect-video flex items-center justify-center overflow-hidden">
          {error ? (
            <div className="p-5 text-center space-y-3 max-w-sm">
              <p className="text-xs text-[#D4D6DC] leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={() => nativeCameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#4D6BFE] text-white hover:bg-[#3B59ED] transition-colors cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Open Device Camera</span>
              </button>
            </div>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}
        </div>

        {/* Footer Controls */}
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setFacingMode((m) => (m === 'user' ? 'environment' : 'user'))
              }
              className={`min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isDark
                  ? 'border-[#323540] hover:bg-[#262830] text-[#ECECEC]'
                  : 'border-neutral-300 hover:bg-neutral-100 text-neutral-800'
              }`}
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Flip</span>
            </button>

            <button
              type="button"
              onClick={() => nativeCameraInputRef.current?.click()}
              className={`min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                isDark
                  ? 'border-[#323540] hover:bg-[#262830] text-[#ECECEC]'
                  : 'border-neutral-300 hover:bg-neutral-100 text-neutral-800'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-[#4D6BFE]" />
              <span>Phone Camera</span>
            </button>
          </div>

          <button
            type="button"
            disabled={Boolean(error) || starting}
            onClick={handleTakePhoto}
            className="min-h-[40px] flex items-center gap-2 px-4 sm:px-5 py-2 rounded-full text-xs font-semibold bg-[#4D6BFE] hover:bg-[#3B59ED] disabled:opacity-40 text-white transition-colors cursor-pointer"
          >
            <Camera className="w-4 h-4" />
            <span>Capture</span>
          </button>
        </div>
      </div>
    </div>
  );
};
