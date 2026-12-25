import {
  File,
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
} from "lucide-react";

export function FileTypeIcon({
  extension,
  size = "md",
}: {
  extension: string;
  size?: "sm" | "md" | "lg";
}) {
  const ext = extension.toLowerCase();
  const box =
    size === "sm"
      ? "w-8 h-8 rounded-lg"
      : size === "lg"
      ? "w-12 h-12 rounded-2xl"
      : "w-10 h-10 rounded-xl";
  const icon = size === "sm" ? "w-4 h-4" : size === "lg" ? "w-6 h-6" : "w-5 h-5";

  if (ext === "pdf") {
    return (
      <div className={`${box} bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0`}>
        <FileText className={icon} />
      </div>
    );
  }
  if (["png", "jpg", "jpeg", "webp"].includes(ext)) {
    return (
      <div className={`${box} bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0`}>
        <FileImage className={icon} />
      </div>
    );
  }
  if (["doc", "docx", "txt"].includes(ext)) {
    return (
      <div className={`${box} bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0`}>
        <FileText className={icon} />
      </div>
    );
  }
  if (["ppt", "pptx"].includes(ext)) {
    return (
      <div className={`${box} bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0`}>
        <Presentation className={icon} />
      </div>
    );
  }
  if (["xls", "xlsx"].includes(ext)) {
    return (
      <div className={`${box} bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0`}>
        <FileSpreadsheet className={icon} />
      </div>
    );
  }
  if (ext === "zip") {
    return (
      <div className={`${box} bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0`}>
        <FileArchive className={icon} />
      </div>
    );
  }
  return (
    <div className={`${box} bg-slate-500/10 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0`}>
      <File className={icon} />
    </div>
  );
}
