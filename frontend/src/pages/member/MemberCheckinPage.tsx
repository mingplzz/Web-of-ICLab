import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Upload,
  Video,
  VideoOff,
} from 'lucide-react';
import { ImageLightbox, type LightboxImage } from '../../components/ImageLightbox';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { extractApiError } from '../../services/apiClient';
import { compressImage } from '../../services/imageCompressor';
import { memberService } from '../../services/memberService';
import type { Checkin } from '../../types';

function formatCheckinTime(isoString: string): string {
  try {
    return new Date(isoString).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return isoString;
  }
}

export function MemberCheckinPage() {
  const [checkins, setCheckins] = useState<Checkin[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [note, setNote] = useState('');
  const [compressedFile, setCompressedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [compressionInfo, setCompressionInfo] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // WebRTC live camera preview state
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Lightbox state
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const loadCheckins = useCallback(async () => {
    setLoadingList(true);
    try {
      const data = await memberService.getCheckins();
      setCheckins(data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải lịch sử điểm danh.'));
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadCheckins();
  }, [loadCheckins]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [stopCamera, previewUrl]);

  const processSelectedFile = async (rawFile: File) => {
    setError(null);
    setSuccessMsg(null);
    setCompressing(true);
    try {
      const compressed = await compressImage(rawFile, 1024, 0.75);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setCompressedFile(compressed);
      setPreviewUrl(URL.createObjectURL(compressed));
      const origKb = Math.round(rawFile.size / 1024);
      const compKb = Math.round(compressed.size / 1024);
      setCompressionInfo(`Đã nén ảnh: ${origKb} KB → ${compKb} KB (JPEG, max 1024px)`);
    } catch (err) {
      setError(extractApiError(err, 'Không thể nén ảnh. Vui lòng chọn ảnh hợp lệ.'));
    } finally {
      setCompressing(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    await processSelectedFile(file);
  };

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Trình duyệt không hỗ trợ WebRTC Camera. Vui lòng dùng nút Chọn/Chụp ảnh.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
    } catch {
      setError('Không thể truy cập camera. Hãy cấp quyền camera hoặc dùng nút Chụp/Tải ảnh.');
    }
  };

  const captureFromWebcam = async () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1024;
    canvas.height = video.videoHeight || 768;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92),
    );
    if (!blob) return;

    const capturedFile = new File([blob], `checkin-${Date.now()}.jpg`, { type: 'image/jpeg' });
    stopCamera();
    await processSelectedFile(capturedFile);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!compressedFile) {
      setError('Vui lòng chụp hoặc chọn ảnh check-in trước khi gửi.');
      return;
    }
    setSubmitting(true);
    setError(null);
    setSuccessMsg(null);
    try {
      await memberService.createCheckin(compressedFile, note);
      setSuccessMsg('Điểm danh thành công! Thời gian check-in đã được ghi nhận.');
      setNote('');
      setCompressedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setCompressionInfo(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadCheckins();
    } catch (err) {
      setError(extractApiError(err, 'Gửi điểm danh thất bại.'));
    } finally {
      setSubmitting(false);
    }
  };

  const lightboxImages: LightboxImage[] = checkins.map((c) => ({
    url: c.photo_url,
    caption: c.note || `Check-in ngày ${c.checkin_date}`,
    meta: formatCheckinTime(c.checkin_time),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-lab-950">Điểm danh hằng ngày</h1>
        <p className="mt-1 text-sm text-slate-500">
          Chụp ảnh tại phòng Lab để ghi nhận thời gian có mặt (múi giờ Việt Nam). Ảnh tự động được
          nén trước khi tải lên.
        </p>
      </div>

      {/* Check-in Form Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-lab-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-lab-900">
            <Camera className="h-4 w-4" />
            Chụp / Chọn ảnh
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Video className="h-4 w-4 text-lab-700" />
              Mở Camera trực tiếp
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-100"
            >
              <VideoOff className="h-4 w-4" />
              Tắt Camera
            </button>
          )}
        </div>

        {/* WebRTC Live Preview */}
        {cameraActive && (
          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="mx-auto max-h-80 w-full object-contain"
            />
            <div className="flex justify-center bg-slate-900 p-3">
              <button
                type="button"
                onClick={captureFromWebcam}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2 text-sm font-semibold text-white shadow transition hover:bg-sky-600"
              >
                <Camera className="h-4 w-4" />
                Chụp ảnh ngay
              </button>
            </div>
          </div>
        )}

        {compressing && (
          <div className="mt-4 flex items-center gap-2 text-sm text-lab-700">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang nén ảnh bằng Canvas...
          </div>
        )}

        {previewUrl && (
          <div className="mt-5 flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
            <img
              src={previewUrl}
              alt="Preview check-in"
              className="h-36 w-48 rounded-lg border border-slate-200 object-cover"
            />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-slate-800">Ảnh sẵn sàng tải lên</p>
              {compressionInfo && <p className="text-xs text-emerald-700">{compressionInfo}</p>}
            </div>
          </div>
        )}

        <div className="mt-5">
          <label htmlFor="checkin-note" className="block text-sm font-medium text-slate-700">
            Ghi chú công việc hôm nay (tùy chọn)
          </label>
          <input
            id="checkin-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ví dụ: Chạy mô phỏng layout Op-Amp trên Cadence..."
            className="mt-1.5 block w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-lab-600 focus:outline-none focus:ring-2 focus:ring-lab-600/20"
          />
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="mt-5">
          <button
            type="submit"
            disabled={submitting || compressing || !compressedFile}
            className="inline-flex items-center gap-2 rounded-xl bg-lab-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-lab-800 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tải ảnh lên...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Xác nhận Check-in
              </>
            )}
          </button>
        </div>
      </form>

      {/* Check-in History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Lịch sử điểm danh của tôi</h2>
          <button
            type="button"
            onClick={loadCheckins}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </button>
        </div>

        {loadingList ? (
          <LoadingSpinner />
        ) : checkins.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Bạn chưa có lượt check-in nào.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {checkins.map((item, idx) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="block aspect-[4/3] w-full overflow-hidden bg-slate-200"
                >
                  <img
                    src={item.photo_url}
                    alt={item.note || 'Check-in photo'}
                    loading="lazy"
                    className="h-full w-full object-cover transition hover:scale-105"
                  />
                </button>
                <div className="p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-lab-800">
                    <Clock className="h-3.5 w-3.5" />
                    {formatCheckinTime(item.checkin_time)}
                  </div>
                  {item.note && (
                    <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{item.note}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
