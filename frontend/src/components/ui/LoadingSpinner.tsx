import { LoaderCircle } from "lucide-react";

type LoadingSize = "sm" | "md" | "lg";

interface LoadingSpinnerProps {
  label: string;
  size?: LoadingSize;
  className?: string;
}

const SIZE_CLASSES: Record<LoadingSize, string> = {
  sm: "size-4",
  md: "size-7",
  lg: "size-10",
};

export function LoadingSpinner({ label, size = "md", className = "" }: LoadingSpinnerProps) {
  return (
    <span role="status" aria-label={label} className={`inline-flex items-center justify-center ${className}`}>
      <LoaderCircle aria-hidden="true" className={`animate-spin ${SIZE_CLASSES[size]}`} />
      <span className="sr-only">{label}</span>
    </span>
  );
}

interface PageLoaderProps {
  label: string;
  className?: string;
}

export function PageLoader({ label, className = "" }: PageLoaderProps) {
  return (
    <div className={`flex min-h-[35vh] w-full items-center justify-center text-[#5B4BDB] ${className}`}>
      <LoadingSpinner label={label} size="lg" />
    </div>
  );
}
