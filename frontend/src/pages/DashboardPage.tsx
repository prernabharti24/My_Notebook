import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Briefcase,
  Clock,
  FileText,
  Folder,
  FolderPlus,
  GraduationCap,
  HardDrive,
  NotebookPen,
  Star,
} from "lucide-react";
import { DocumentPreviewModal } from "../components/DocumentPreviewModal";
import { FileTypeIcon } from "../components/FileTypeIcon";
import { dashboardApi, documentApi } from "../services/notebookService";
import { DashboardData, DocumentItem } from "../types";
import { formatBytes, formatRelativeTime } from "../utils/format";

export function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    dashboardApi
      .get()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const openDocumentPreview = async (docId: number) => {
    const doc = await documentApi.get(docId);
    setPreviewDoc(doc);
  };

  if (loading || !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-52 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          <div className="h-52 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
          <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        </div>
      </div>
    );
  }

  const storagePercent = Math.min(
    100,
    Math.round((data.storage_used_bytes / data.storage_limit_bytes) * 100)
  );

  return (
    <div className="space-y-8">
      {/* Welcome Section */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white">
            Your Knowledge, Your Space.
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            Everything important to your academic journey and career preparation, organized in one place.
          </p>
        </div>
      </motion.section>

      {/* Two Primary Workspace Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* ACADEMICS */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => navigate("/academics")}
          className="cursor-pointer group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card hover:border-violet-400/70 dark:hover:border-violet-500/50 transition-all"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-navy-900 dark:text-white">
                  ACADEMICS
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your personal academic library.
                </p>
              </div>
            </div>
            <span className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-violet-600 group-hover:text-white transition-colors">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60 px-3 py-2.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Folders</div>
              <div className="text-lg font-bold text-navy-900 dark:text-white">
                {data.academics.folder_count}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60 px-3 py-2.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Documents</div>
              <div className="text-lg font-bold text-navy-900 dark:text-white">
                {data.academics.document_count}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60 px-3 py-2.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Notes</div>
              <div className="text-lg font-bold text-navy-900 dark:text-white">
                {data.academics.note_count}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Recently Updated
            </p>
            {data.academics.recent_items.length === 0 ? (
              <p className="text-xs text-slate-500">
                No documents or notes yet — click to add materials.
              </p>
            ) : (
              <div className="space-y-1.5">
                {data.academics.recent_items.slice(0, 3).map((item) => (
                  <div
                    key={`${item.item_type}-${item.id}`}
                    className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                  >
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="text-slate-400 shrink-0 ml-2">
                      {formatRelativeTime(item.updated_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* PLACEMENT */}
        <motion.div
          whileHover={{ y: -2 }}
          transition={{ duration: 0.16 }}
          onClick={() => navigate("/placement")}
          className="cursor-pointer group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-card hover:border-blue-400/70 dark:hover:border-blue-500/50 transition-all"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <Briefcase className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-navy-900 dark:text-white">
                  PLACEMENT
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Your career preparation workspace.
                </p>
              </div>
            </div>
            <span className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60 px-3 py-2.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Folders</div>
              <div className="text-lg font-bold text-navy-900 dark:text-white">
                {data.placement.folder_count}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60 px-3 py-2.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Documents</div>
              <div className="text-lg font-bold text-navy-900 dark:text-white">
                {data.placement.document_count}
              </div>
            </div>
            <div className="rounded-xl bg-[#FAF8F5] dark:bg-slate-800/60 px-3 py-2.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Notes</div>
              <div className="text-lg font-bold text-navy-900 dark:text-white">
                {data.placement.note_count}
              </div>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Recently Updated
            </p>
            {data.placement.recent_items.length === 0 ? (
              <p className="text-xs text-slate-500">
                No documents or notes yet — click to organize prep.
              </p>
            ) : (
              <div className="space-y-1.5">
                {data.placement.recent_items.slice(0, 3).map((item) => (
                  <div
                    key={`${item.item_type}-${item.id}`}
                    className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300"
                  >
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="text-slate-400 shrink-0 ml-2">
                      {formatRelativeTime(item.updated_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Documents
            </p>
            <p className="text-2xl font-bold text-navy-900 dark:text-white">
              {data.total_documents}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
            <Folder className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Folders
            </p>
            <p className="text-2xl font-bold text-navy-900 dark:text-white">
              {data.total_folders}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <HardDrive className="w-4 h-4" />
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Storage Usage
              </span>
            </div>
            <span className="text-xs font-semibold text-navy-900 dark:text-white">
              {formatBytes(data.storage_used_bytes)}
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-blue-600"
              style={{ width: `${Math.max(storagePercent, data.storage_used_bytes > 0 ? 3 : 0)}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400 mt-1.5">
            {formatBytes(data.storage_used_bytes)} of {formatBytes(data.storage_limit_bytes)} local vault
          </p>
        </div>
      </section>

      {/* Dashboard Widgets Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recently Opened */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Recently Opened
              </h3>
            </div>
            <Link
              to="/recent"
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
            >
              View all
            </Link>
          </div>
          {data.recently_opened.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Upload and open documents to see your recent files here.
            </p>
          ) : (
            <div className="space-y-2">
              {data.recently_opened.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => openDocumentPreview(doc.id)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileTypeIcon extension={doc.file_extension} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900 dark:text-white truncate">
                        {doc.name}
                      </p>
                      <p className="text-[11px] text-slate-400 capitalize">
                        {doc.workspace} • {formatBytes(doc.file_size)}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatRelativeTime(doc.timestamp)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Notes */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <NotebookPen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Recent Notes
              </h3>
            </div>
            <span className="text-xs text-slate-400">{data.total_notes} total</span>
          </div>
          {data.recent_notes.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Create a note inside Academics or Placement to see it here.
            </p>
          ) : (
            <div className="space-y-2">
              {data.recent_notes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => navigate(`/notes/${note.id}`)}
                  className="w-full flex items-start justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-navy-900 dark:text-white truncate">
                      {note.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {note.snippet || "Empty note"}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0">
                    {formatRelativeTime(note.updated_at)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Starred Documents */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Starred Documents
              </h3>
            </div>
            <Link
              to="/starred"
              className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
            >
              View starred
            </Link>
          </div>
          {data.starred_documents.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Star important PDFs, resumes, or assignments for instant access.
            </p>
          ) : (
            <div className="space-y-2">
              {data.starred_documents.map((doc) => (
                <button
                  key={doc.id}
                  onClick={() => openDocumentPreview(doc.id)}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileTypeIcon extension={doc.file_extension} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-navy-900 dark:text-white truncate">
                        {doc.name}
                      </p>
                      <p className="text-[11px] text-slate-400 capitalize">
                        {doc.workspace} • {formatBytes(doc.file_size)}
                      </p>
                    </div>
                  </div>
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recently Created Folders */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <FolderPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-sm font-bold text-navy-900 dark:text-white">
                Recently Created Folders
              </h3>
            </div>
          </div>
          {data.recently_created_folders.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No folders created yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {data.recently_created_folders.map((folder) => (
                <button
                  key={folder.id}
                  onClick={() => navigate(`/${folder.workspace}/folder/${folder.id}`)}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70 text-left transition-colors"
                >
                  <Folder className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-navy-900 dark:text-white truncate">
                      {folder.name}
                    </p>
                    <p className="text-[11px] text-slate-400 capitalize">
                      {folder.workspace}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
    </div>
  );
}
