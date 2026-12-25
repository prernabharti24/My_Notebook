import { useEffect, useState } from "react";
import { Clock, Download, Eye } from "lucide-react";
import { DocumentPreviewModal } from "../components/DocumentPreviewModal";
import { FileTypeIcon } from "../components/FileTypeIcon";
import { documentApi } from "../services/notebookService";
import { DocumentItem } from "../types";
import { formatBytes, formatRelativeTime } from "../utils/format";

export function RecentFilesPage() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  useEffect(() => {
    documentApi
      .recent(30)
      .then(setDocs)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2.5">
          <Clock className="w-6 h-6 text-violet-600 dark:text-violet-400" />
          Recent Files
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Documents you opened or uploaded most recently across Academics and Placement.
        </p>
      </div>

      {loading ? (
        <div className="space-y-2.5 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70"
            />
          ))}
        </div>
      ) : docs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            No recent files yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Upload files inside Academics or Placement to see them here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden shadow-soft">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
            >
              <button
                onClick={() => setPreviewDoc(doc)}
                className="flex items-center gap-3.5 min-w-0 flex-1 text-left"
              >
                <FileTypeIcon extension={doc.file_extension} />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                    {doc.original_filename}
                  </p>
                  <p className="text-xs text-slate-400 capitalize truncate">
                    {doc.workspace}
                    {doc.folder_name ? ` / ${doc.folder_name}` : ""} •{" "}
                    {formatBytes(doc.file_size)} •{" "}
                    {formatRelativeTime(doc.last_opened_at || doc.updated_at)}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => setPreviewDoc(doc)}
                  className="p-2 rounded-lg text-slate-500 hover:text-violet-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Preview"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <a
                  href={documentApi.downloadUrl(doc.id)}
                  className="p-2 rounded-lg text-slate-500 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
