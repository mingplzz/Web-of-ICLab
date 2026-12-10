import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  AlertCircle,
  Calendar,
  Edit2,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ImageLightbox, type LightboxImage } from '../../components/ImageLightbox';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Modal } from '../../components/Modal';
import { extractApiError } from '../../services/apiClient';
import { adminService } from '../../services/adminService';
import { compressImage } from '../../services/imageCompressor';
import type { EventPayload, LabEvent } from '../../types';

const emptyEvent: EventPayload = {
  title: '',
  description: '',
  event_date: new Date().toISOString().slice(0, 10),
  is_public: true,
};

export function AdminEventsPage() {
  const [events, setEvents] = useState<LabEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create / edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<LabEvent | null>(null);
  const [form, setForm] = useState<EventPayload>(emptyEvent);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete event confirm
  const [deletingEvent, setDeletingEvent] = useState<LabEvent | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Upload multiple photos per event
  const [uploadingEventId, setUploadingEventId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);

  // Lightbox
  const [lightboxImages, setLightboxImages] = useState<LightboxImage[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listEvents({ page: 1, page_size: 50 });
      setEvents(res.data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách sự kiện.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const openCreate = () => {
    setEditingEvent(null);
    setForm(emptyEvent);
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (ev: LabEvent) => {
    setEditingEvent(ev);
    setForm({
      title: ev.title,
      description: ev.description || '',
      event_date: ev.event_date,
      is_public: ev.is_public,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload: EventPayload = {
        title: form.title.trim(),
        description: form.description?.trim() || null,
        event_date: form.event_date,
        is_public: form.is_public,
      };
      if (editingEvent) {
        await adminService.updateEvent(editingEvent.id, payload);
      } else {
        await adminService.createEvent(payload);
      }
      setFormOpen(false);
      await loadEvents();
    } catch (err) {
      setFormError(extractApiError(err, 'Không thể lưu sự kiện.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublic = async (ev: LabEvent) => {
    try {
      await adminService.updateEvent(ev.id, { is_public: !ev.is_public });
      setEvents((prev) =>
        prev.map((item) => (item.id === ev.id ? { ...item, is_public: !ev.is_public } : item)),
      );
    } catch (err) {
      setError(extractApiError(err, 'Không thể cập nhật trạng thái hiển thị.'));
    }
  };

  const handleDeleteEvent = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    try {
      await adminService.deleteEvent(deletingEvent.id);
      setDeletingEvent(null);
      await loadEvents();
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa sự kiện.'));
      setDeletingEvent(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleMultiPhotoUpload = async (
    eventId: string,
    e: ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingEventId(eventId);
    setError(null);
    try {
      for (let i = 0; i < files.length; i += 1) {
        setUploadProgress(`Đang nén & tải ảnh ${i + 1}/${files.length}...`);
        const compressed = await compressImage(files[i], 1024, 0.75);
        await adminService.uploadEventPhoto(eventId, compressed);
      }
      await loadEvents();
    } catch (err) {
      setError(extractApiError(err, 'Một hoặc nhiều ảnh tải lên thất bại.'));
    } finally {
      setUploadingEventId(null);
      setUploadProgress(null);
    }
  };

  const handleDeletePhoto = async (eventId: string, photoId: string) => {
    try {
      await adminService.deleteEventPhoto(eventId, photoId);
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === eventId
            ? { ...ev, photos: ev.photos.filter((p) => p.id !== photoId) }
            : ev,
        ),
      );
    } catch (err) {
      setError(extractApiError(err, 'Không thể xóa ảnh sự kiện.'));
    }
  };

  const openLightbox = (ev: LabEvent, idx: number) => {
    setLightboxImages(
      ev.photos.map((p) => ({
        url: p.image_url,
        caption: p.caption || ev.title,
        meta: `${ev.title} • ${ev.event_date}`,
      })),
    );
    setLightboxIndex(idx);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-lab-950">Sự kiện &amp; Thư viện ảnh Lab</h1>
          <p className="mt-1 text-sm text-slate-500">
            Tạo sự kiện, tải lên nhiều ảnh (tự động nén 1024px) và bật/tắt hiển thị cho chế độ Khách.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-lab-900"
        >
          <Plus className="h-4 w-4" />
          Tạo sự kiện mới
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner />
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center text-sm text-slate-500">
          Chưa có sự kiện nào được tạo.
        </div>
      ) : (
        <div className="space-y-5">
          {events.map((ev) => {
            const isUploading = uploadingEventId === ev.id;
            return (
              <div
                key={ev.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-lg font-bold text-lab-950">{ev.title}</h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-lab-50 px-2.5 py-0.5 text-xs font-semibold text-lab-800">
                        <Calendar className="h-3.5 w-3.5" />
                        {ev.event_date}
                      </span>
                    </div>
                    {ev.description && (
                      <p className="mt-1.5 whitespace-pre-line text-sm text-slate-600">
                        {ev.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleTogglePublic(ev)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        ev.is_public
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          : 'border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {ev.is_public ? (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          Công khai (Khách)
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          Đang ẩn
                        </>
                      )}
                    </button>

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-lab-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-lab-800">
                      {isUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      Thêm nhiều ảnh
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isUploading}
                        onChange={(e) => handleMultiPhotoUpload(ev.id, e)}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-lab-700"
                      title="Sửa sự kiện"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingEvent(ev)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      title="Xóa sự kiện"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {isUploading && uploadProgress && (
                  <p className="mt-3 text-xs font-medium text-lab-700">{uploadProgress}</p>
                )}

                {ev.photos.length > 0 ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                    {ev.photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                      >
                        <button
                          type="button"
                          onClick={() => openLightbox(ev, idx)}
                          className="h-full w-full"
                        >
                          <img
                            src={photo.image_url}
                            alt={photo.caption || ev.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition group-hover:scale-105"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(ev.id, photo.id)}
                          className="absolute right-1.5 top-1.5 rounded-full bg-slate-950/70 p-1 text-white opacity-0 transition hover:bg-red-600 group-hover:opacity-100"
                          title="Xóa ảnh này"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-xs italic text-slate-400">
                    Chưa có ảnh nào. Bấm &ldquo;Thêm nhiều ảnh&rdquo; để tải ảnh sự kiện lên.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Event Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingEvent ? 'Chỉnh sửa sự kiện' : 'Tạo sự kiện Lab mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Tiêu đề sự kiện *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="VD: Seminar Thiết kế Vi mạch Analog 2026"
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Ngày diễn ra *</label>
            <input
              type="date"
              required
              value={form.event_date}
              onChange={(e) => setForm({ ...form, event_date: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Mô tả chi tiết</label>
            <textarea
              rows={3}
              value={form.description || ''}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.is_public}
              onChange={(e) => setForm({ ...form, is_public: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-lab-700"
            />
            Hiển thị công khai cho chế độ Khách (/guest)
          </label>

          {formError && <p className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{formError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-lab-800 px-4 py-2 text-sm font-semibold text-white hover:bg-lab-900 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Lưu sự kiện
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingEvent)}
        onClose={() => setDeletingEvent(null)}
        onConfirm={handleDeleteEvent}
        loading={deleting}
        title="Xóa sự kiện"
        description={`Bạn có chắc muốn xóa sự kiện "${deletingEvent?.title}" cùng toàn bộ ảnh đính kèm?`}
      />

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
