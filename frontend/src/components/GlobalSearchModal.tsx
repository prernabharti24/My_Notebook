import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Folder, NotebookPen, Search, X } from "lucide-react";
import { searchApi } from "../services/notebookService";
import { SearchResult } from "../types";
import { formatRelativeTime } from "../utils/format";

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await searchApi.search(trimmed);
        setResults(data);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  const handleSelect = (item: SearchResult) => {
    onClose();
    if (item.item_type === "folder") {
      navigate(`/${item.workspace}/folder/${item.item_id}`);
    } else if (item.item_type === "note") {
      navigate(`/notes/${item.item_id}`);
    } else {
      if (item.parent_folder_id) {
        navigate(`/${item.workspace}/folder/${item.parent_folder_id}?previewDoc=${item.item_id}`);
      } else {
        navigate(`/${item.workspace}?previewDoc=${item.item_id}`);
      }
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            className="relative w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-float overflow-hidden"
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <Search className="w-5 h-5 text-violet-600 dark:text-violet-400 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search folders, documents, and notes across Academics & Placement..."
                className="flex-1 bg-transparent text-sm text-navy-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              {query && (
                <button
                  onClick={() => setQuery("")}
                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-medium rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                ESC
              </kbd>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2">
              {!query.trim() ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Type a keyword to search across folder names, document filenames, and note contents.
                </div>
              ) : loading ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Searching your knowledge space...
                </div>
              ) : results.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  No matching items found for "{query}".
                </div>
              ) : (
                <div className="space-y-1">
                  {results.map((r) => (
                    <button
                      key={`${r.item_type}-${r.item_id}`}
                      onClick={() => handleSelect(r)}
                      className="w-full flex items-start gap-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-left transition-colors"
                    >
                      <div className="mt-0.5 shrink-0">
                        {r.item_type === "folder" ? (
                          <Folder className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                        ) : r.item_type === "note" ? (
                          <NotebookPen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                        ) : (
                          <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-navy-900 dark:text-white truncate">
                            {r.name}
                          </span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 capitalize shrink-0">
                            {r.workspace} • {r.item_type}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          <span>
                            {r.parent_folder_name ? `In ${r.parent_folder_name}` : "Workspace Root"}
                          </span>
                          <span>•</span>
                          <span>{formatRelativeTime(r.updated_at)}</span>
                        </div>
                        {r.snippet && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                            {r.snippet}
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
