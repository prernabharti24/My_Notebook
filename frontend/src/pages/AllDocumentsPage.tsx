import { useCallback, useEffect, useState } from "react";
import { Download, Eye, Files, Search, Star, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DocumentPreviewModal } from "../components/DocumentPreviewModal";
import { FileTypeIcon } from "../components/FileTypeIcon";
import { useToast } from "../contexts/ToastContext";
import { getErrorMessage } from "../services/api";
import { documentApi, favouriteApi } from "../services/notebookService";
import { DocumentItem, WorkspaceType } from "../types";
import { formatBytes, formatDate } from "../utils/format";

export function AllDocumentsPage() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [workspaceFilter, setWorkspaceFilter] = useState<"" | WorkspaceType>("");
  const [search, setSearch] = useState("");
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const { showToast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await documentApi.list({
        workspace: workspaceFilter || undefined,
        search: search || undefined,
      });
      setDocs(list);
    } finally {
      setLoading(false);
    }
  }, [workspaceFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggleStar = async (doc: DocumentItem) => {
    try {
      await favouriteApi.toggle("document", doc.id);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await documentApi.delete(deleteTarget.id);
    showToast(`"${deleteTarget.original_filename}" moved to Trash.`, "info");
    setDeleteTarget(null);
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2.5">
            <Files className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            All Documents
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Browse every uploaded PDF, assignment, certificate, and study file.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter documents by filename or description..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#FAF8F5] dark:bg-slate-800/70 text-sm focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { label: "All", value: "" as const },
            { label: "Academics", value: "academics" as const },
            { label: "Placement", value: "placement" as const },
          ].map((tab) => (
            <button
              key={tab.label}
              onClick={() => setWorkspaceFilter(tab.value)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                workspaceFilter === tab.value
                  ? "bg-violet-600 text-white"
                  : "bg-[#FAF8F5] dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70"
            />
          ))}
        </div>
      ) : docs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <Files className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            No documents found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Upload files inside Academics or Placement folders.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 overflow-x-auto shadow-soft">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">File</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Size</th>
                <th className="py-3 px-4">Uploaded</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {docs.map((doc) => (
                <tr
                  key={doc.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <button
                      onClick={() => setPreviewDoc(doc)}
                      className="flex items-center gap-3 text-left"
                    >
                      <FileTypeIcon extension={doc.file_extension} size="sm" />
                      <span className="font-semibold text-navy-900 dark:text-white truncate max-w-[260px]">
                        {doc.original_filename}
                      </span>
                    </button>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {doc.workspace}
                    {doc.folder_name ? ` / ${doc.folder_name}` : ""}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {formatBytes(doc.file_size)}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-500">
                    {formatDate(doc.created_at)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => setPreviewDoc(doc)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600"
                        title="Preview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <a
                        href={documentApi.downloadUrl(doc.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 dark:hover:text-white"
                        title="Download"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => handleToggleStar(doc)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500"
                        title="Star"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            doc.is_starred ? "text-amber-500 fill-amber-500" : ""
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(doc)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        title="Move to Trash"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Move Document to Trash?"
        message={`"${deleteTarget?.original_filename}" will be moved to Trash.`}
        confirmLabel="Move to Trash"
        danger
      />
    </div>
  );
}
