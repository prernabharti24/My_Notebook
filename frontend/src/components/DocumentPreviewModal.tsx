import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, ExternalLink, FileText, X } from "lucide-react";
import { documentApi } from "../services/notebookService";
import { DocumentItem } from "../types";
import {
  formatBytes,
  formatDate,
  isImageExtension,
  isPdfExtension,
  isTextExtension,
} from "../utils/format";
import { FileTypeIcon } from "./FileTypeIcon";

interface DocumentPreviewModalProps {
  document: DocumentItem | null;
  onClose: () => void;
}

export function DocumentPreviewModal({
  document: doc,
  onClose,
}: DocumentPreviewModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, onClose]);

  useEffect(() => {
    if (!doc || !isTextExtension(doc.file_extension)) {
      setTextContent(null);
      return;
    }
    setLoadingText(true);
    fetch(documentApi.previewUrl(doc.id), { credentials: "include" })
      .then((r) => r.text())
      .then((txt) => setTextContent(txt))
      .catch(() => setTextContent("Unable to load text preview."))
      .finally(() => setLoadingText(false));
  }, [doc]);

  return (
    <AnimatePresence>
      {doc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            className="relative w-full max-w-5xl h-[86vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-float overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <FileTypeIcon extension={doc.file_extension} size="sm" />
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                    {doc.original_filename}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatBytes(doc.file_size)} • Uploaded {formatDate(doc.created_at)}
                    {doc.folder_name ? ` • ${doc.folder_name}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={documentApi.previewUrl(doc.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Tab
                </a>
                <a
                  href={documentApi.downloadUrl(doc.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-auto bg-[#F6F4EF] dark:bg-[#080C14] flex items-center justify-center p-4">
              {isPdfExtension(doc.file_extension) ? (
                <iframe
                  src={documentApi.previewUrl(doc.id)}
                  title={doc.original_filename}
                  className="w-full h-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : isImageExtension(doc.file_extension) ? (
                <img
                  src={documentApi.previewUrl(doc.id)}
                  alt={doc.original_filename}
                  className="max-w-full max-h-full object-contain rounded-xl shadow-card"
                />
              ) : isTextExtension(doc.file_extension) ? (
                <div className="w-full h-full max-w-4xl rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 overflow-auto">
                  {loadingText ? (
                    <p className="text-sm text-slate-500">Loading text...</p>
                  ) : (
                    <pre className="text-xs sm:text-sm font-mono whitespace-pre-wrap text-slate-800 dark:text-slate-200 leading-relaxed">
                      {textContent}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="max-w-md w-full rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center shadow-card">
                  <div className="flex justify-center mb-4">
                    <FileTypeIcon extension={doc.file_extension} size="lg" />
                  </div>
                  <h4 className="text-base font-semibold text-navy-900 dark:text-white mb-1 truncate">
                    {doc.original_filename}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    .{doc.file_extension.toUpperCase()} • {formatBytes(doc.file_size)}
                  </p>
                  {doc.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 rounded-xl p-3 mb-5">
                      {doc.description}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 flex items-center justify-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Inline browser preview is available for PDF, Images, and TXT files.
                  </p>
                  <a
                    href={documentApi.downloadUrl(doc.id)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Original File
                  </a>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
