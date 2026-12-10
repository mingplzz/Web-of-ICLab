import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxImage {
  url: string;
  caption?: string | null;
  meta?: string | null;
}

interface ImageLightboxProps {
  images: LightboxImage[];
  currentIndex: number | null;
  onClose: () => void;
  onChangeIndex?: (nextIndex: number) => void;
}

export function ImageLightbox({
  images,
  currentIndex,
  onClose,
  onChangeIndex,
}: ImageLightboxProps) {
  const isOpen = currentIndex !== null && currentIndex >= 0 && currentIndex < images.length;

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && onChangeIndex && images.length > 1) {
        onChangeIndex((currentIndex + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && onChangeIndex && images.length > 1) {
        onChangeIndex((currentIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, currentIndex, images.length, onClose, onChangeIndex]);

  if (!isOpen || currentIndex === null) return null;

  const active = images[currentIndex];
  const hasMultiple = images.length > 1 && Boolean(onChangeIndex);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-white/20"
        aria-label="Đóng ảnh"
      >
        <X className="h-6 w-6" />
      </button>

      {hasMultiple && onChangeIndex && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((currentIndex - 1 + images.length) % images.length);
            }}
            className="absolute left-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeIndex((currentIndex + 1) % images.length);
            }}
            className="absolute right-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
            aria-label="Ảnh tiếp theo"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </>
      )}

      <div
        className="flex max-h-[90vh] max-w-5xl flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={active.url}
          alt={active.caption || 'Lab photo'}
          className="max-h-[78vh] w-auto rounded-xl object-contain shadow-2xl"
        />
        {(active.caption || active.meta || hasMultiple) && (
          <div className="mt-3 text-center text-white">
            {active.caption && <p className="text-sm font-medium">{active.caption}</p>}
            {active.meta && <p className="mt-0.5 text-xs text-slate-300">{active.meta}</p>}
            {hasMultiple && (
              <p className="mt-1 text-xs text-slate-400">
                {currentIndex + 1} / {images.length}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
