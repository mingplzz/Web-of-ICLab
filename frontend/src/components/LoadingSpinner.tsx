import { Loader2 } from 'lucide-react';

interface LoadingSpinnerProps {
  label?: string;
  className?: string;
}

export function LoadingSpinner({ label = 'Đang tải dữ liệu...', className = '' }: LoadingSpinnerProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 text-slate-500 ${className}`}>
      <Loader2 className="h-8 w-8 animate-spin text-lab-700" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}
