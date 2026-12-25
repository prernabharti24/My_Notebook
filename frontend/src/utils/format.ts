export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, idx);
  return `${val >= 10 || idx === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const iso = dateStr.endsWith("Z") ? dateStr : `${dateStr}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatRelativeTime(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const iso = dateStr.endsWith("Z") ? dateStr : `${dateStr}Z`;
  const d = new Date(iso);
  const diffMs = Date.now() - d.getTime();
  if (Number.isNaN(diffMs)) return "—";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(dateStr);
}

export function isImageExtension(ext: string): boolean {
  return ["png", "jpg", "jpeg", "webp"].includes(ext.toLowerCase());
}

export function isPdfExtension(ext: string): boolean {
  return ext.toLowerCase() === "pdf";
}

export function isTextExtension(ext: string): boolean {
  return ext.toLowerCase() === "txt";
}

export const FOLDER_COLOR_STYLES: Record<
  string,
  { bg: string; icon: string; border: string; badge: string }
> = {
  violet: {
    bg: "bg-violet-500/10 dark:bg-violet-500/15",
    icon: "text-violet-600 dark:text-violet-400",
    border: "border-violet-200/70 dark:border-violet-500/20",
    badge: "bg-violet-500",
  },
  blue: {
    bg: "bg-blue-500/10 dark:bg-blue-500/15",
    icon: "text-blue-600 dark:text-blue-400",
    border: "border-blue-200/70 dark:border-blue-500/20",
    badge: "bg-blue-500",
  },
  indigo: {
    bg: "bg-indigo-500/10 dark:bg-indigo-500/15",
    icon: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-200/70 dark:border-indigo-500/20",
    badge: "bg-indigo-500",
  },
  emerald: {
    bg: "bg-emerald-500/10 dark:bg-emerald-500/15",
    icon: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-200/70 dark:border-emerald-500/20",
    badge: "bg-emerald-500",
  },
  amber: {
    bg: "bg-amber-500/10 dark:bg-amber-500/15",
    icon: "text-amber-600 dark:text-amber-400",
    border: "border-amber-200/70 dark:border-amber-500/20",
    badge: "bg-amber-500",
  },
  rose: {
    bg: "bg-rose-500/10 dark:bg-rose-500/15",
    icon: "text-rose-600 dark:text-rose-400",
    border: "border-rose-200/70 dark:border-rose-500/20",
    badge: "bg-rose-500",
  },
  slate: {
    bg: "bg-slate-500/10 dark:bg-slate-500/20",
    icon: "text-slate-600 dark:text-slate-300",
    border: "border-slate-200/80 dark:border-slate-700",
    badge: "bg-slate-500",
  },
};
