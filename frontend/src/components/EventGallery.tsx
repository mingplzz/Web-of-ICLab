import { useState } from 'react';
import { Calendar, ImageIcon } from 'lucide-react';
import type { LabEvent } from '../types';
import { ImageLightbox, type LightboxImage } from './ImageLightbox';

interface EventGalleryProps {
  events: LabEvent[];
}

export function EventGallery({ events }: EventGalleryProps) {
  const [lightboxImages, setLightboxImages] = useState<LightboxImage[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const openEventPhoto = (event: LabEvent, photoIndex: number) => {
    setLightboxImages(
      event.photos.map((p) => ({
        url: p.image_url,
        caption: p.caption || event.title,
        meta: `${event.title} • ${event.event_date}`,
      })),
    );
    setLightboxIndex(photoIndex);
  };

  if (events.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
        <ImageIcon className="mx-auto h-10 w-10 text-slate-300" />
        <p className="mt-3 text-sm font-medium text-slate-600">
          Chưa có sự kiện hoạt động nào được công bố.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="relative space-y-8 before:absolute before:bottom-4 before:left-4 before:top-4 before:hidden before:w-0.5 before:bg-lab-100 md:before:block">
        {events.map((event) => (
          <article
            key={event.id}
            className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:ml-10"
          >
            <span className="absolute -left-[33px] top-7 hidden h-4 w-4 rounded-full border-4 border-white bg-lab-700 shadow md:block" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-lab-950">{event.title}</h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lab-50 px-3 py-1 text-xs font-semibold text-lab-800">
                <Calendar className="h-3.5 w-3.5" />
                {event.event_date}
              </span>
            </div>

            {event.description && (
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {event.description}
              </p>
            )}

            {event.photos.length > 0 ? (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {event.photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => openEventPhoto(event, idx)}
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-lab-600"
                  >
                    <img
                      src={photo.image_url}
                      alt={photo.caption || event.title}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    {photo.caption && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 to-transparent p-2">
                        <p className="truncate text-xs font-medium text-white">{photo.caption}</p>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs italic text-slate-400">
                Sự kiện này chưa có hình ảnh đính kèm.
              </p>
            )}
          </article>
        ))}
      </div>

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </>
  );
}
