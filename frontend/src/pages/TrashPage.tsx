import { useEffect, useState } from "react";
import { FileText, Folder, NotebookPen, RotateCcw, Trash2 } from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../contexts/ToastContext";
import { getErrorMessage } from "../services/api";
import { trashApi } from "../services/notebookService";
import { TrashItem } from "../types";
import { formatDate } from "../utils/format";

export function TrashPage() {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [permDeleteTarget, setPermDeleteTarget] = useState<TrashItem | null>(null);
  const [emptyConfirm, setEmptyConfirm] = useState(false);
  const { showToast } = useToast();

  const load = () => {
    setLoading(true);
    trashApi
      .list()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleRestore = async (item: TrashItem) => {
    try {
      await trashApi.restore(item.id);
      showToast(`"${item.item_name}" restored.`, "success");
      load();
    } catch (err) {
      showToast(getErrorMessage(err, "Restore failed."), "error");
    }
  };

  const handlePermanentDelete = async () => {
    if (!permDeleteTarget) return;
    try {
      await trashApi.permanentDelete(permDeleteTarget.id);
      showToast(`"${permDeleteTarget.item_name}" permanently deleted.`, "info");
      setPermDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err, "Delete failed."), "error");
    }
  };

  const handleEmptyTrash = async () => {
    try {
      await trashApi.empty();
      showToast("Trash emptied permanently.", "info");
      setEmptyConfirm(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to empty trash."), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2.5">
            <Trash2 className="w-6 h-6 text-rose-500" />
            Trash
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Restore accidentally deleted folders, documents, or notes, or delete them permanently.
          </p>
        </div>

        {items.length > 0 && (
          <button
            onClick={() => setEmptyConfirm(true)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors"
          >
            Empty Trash
          </button>
        )}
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
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <Trash2 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            Trash is empty
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Deleted folders, documents, and notes appear here before permanent removal.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 shadow-soft">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                  {item.item_type === "folder" ? (
                    <Folder className="w-5 h-5" />
                  ) : item.item_type === "note" ? (
                    <NotebookPen className="w-5 h-5" />
                  ) : (
                    <FileText className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                    {item.item_name}
                  </p>
                  <p className="text-xs text-slate-400 capitalize">
                    {item.workspace} • {item.item_type} • Deleted{" "}
                    {formatDate(item.deleted_at)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleRestore(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore
                </button>
                <button
                  onClick={() => setPermDeleteTarget(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete Forever
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(permDeleteTarget)}
        onClose={() => setPermDeleteTarget(null)}
        onConfirm={handlePermanentDelete}
        title="Permanently Delete Item?"
        message={`"${permDeleteTarget?.item_name}" and any nested contents will be permanently removed and cannot be recovered.`}
        confirmLabel="Delete Forever"
        danger
      />

      <ConfirmDialog
        open={emptyConfirm}
        onClose={() => setEmptyConfirm(false)}
        onConfirm={handleEmptyTrash}
        title="Empty Trash?"
        message="All items in Trash will be permanently deleted from MySQL and file storage."
        confirmLabel="Empty Trash"
        danger
      />
    </div>
  );
}
