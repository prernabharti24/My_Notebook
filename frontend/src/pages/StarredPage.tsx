import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Folder, NotebookPen, Star } from "lucide-react";
import { DocumentPreviewModal } from "../components/DocumentPreviewModal";
import { documentApi, favouriteApi } from "../services/notebookService";
import { useToast } from "../contexts/ToastContext";
import { DocumentItem, FavouriteItem } from "../types";
import { formatBytes, formatRelativeTime } from "../utils/format";

export function StarredPage() {
  const [items, setItems] = useState<FavouriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const load = () => {
    setLoading(true);
    favouriteApi
      .list()
      .then(setItems)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleOpen = async (item: FavouriteItem) => {
    if (item.item_type === "folder") {
      navigate(`/${item.workspace}/folder/${item.item_id}`);
    } else if (item.item_type === "note") {
      navigate(`/notes/${item.item_id}`);
    } else {
      const doc = await documentApi.get(item.item_id);
      setPreviewDoc(doc);
    }
  };

  const handleUnstar = async (item: FavouriteItem) => {
    await favouriteApi.toggle(item.item_type, item.item_id);
    showToast("Removed from Starred.", "info");
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white flex items-center gap-2.5">
          <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
          Starred Items
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Quick access to your favourite folders, documents, and notes.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <Star className="w-8 h-8 text-amber-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-navy-900 dark:text-white">
            No starred items yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Click the star icon on any folder, document, or note to pin it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {items.map((item) => (
            <div
              key={`${item.item_type}-${item.item_id}`}
              className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3 shadow-soft hover:border-amber-400/70 transition-colors"
            >
              <button
                onClick={() => handleOpen(item)}
                className="flex items-center gap-3 min-w-0 flex-1 text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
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
                    {item.name}
                  </p>
                  <p className="text-[11px] text-slate-400 capitalize truncate">
                    {item.workspace} • {item.item_type}
                    {item.file_size ? ` • ${formatBytes(item.file_size)}` : ""} •{" "}
                    {formatRelativeTime(item.updated_at)}
                  </p>
                </div>
              </button>
              <button
                onClick={() => handleUnstar(item)}
                className="p-2 rounded-lg text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Remove star"
              >
                <Star className="w-4 h-4 fill-amber-500" />
              </button>
            </div>
          ))}
        </div>
      )}

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
