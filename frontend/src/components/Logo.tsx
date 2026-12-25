import { BookOpen } from "lucide-react";

export function Logo({
  size = "md",
  showTagline = false,
}: {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}) {
  const iconBox =
    size === "sm"
      ? "w-8 h-8 rounded-lg"
      : size === "lg"
      ? "w-11 h-11 rounded-2xl"
      : "w-9 h-9 rounded-xl";
  const iconSize = size === "sm" ? "w-4 h-4" : size === "lg" ? "w-6 h-6" : "w-5 h-5";
  const titleSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${iconBox} bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 flex items-center justify-center shadow-sm ring-1 ring-inset ring-white/20`}
      >
        <BookOpen className={`${iconSize} text-white`} strokeWidth={2.2} />
      </div>
      <div className="leading-tight">
        <div
          className={`${titleSize} font-bold tracking-tight text-navy-900 dark:text-white`}
        >
          MY NOTEBOOK
        </div>
        {showTagline && (
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Your Personal Knowledge Space
          </div>
        )}
      </div>
    </div>
  );
}
