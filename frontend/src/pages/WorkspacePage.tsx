import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowUpDown,
  Briefcase,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  Folder as FolderIcon,
  FolderInput,
  FolderPlus,
  GraduationCap,
  Home,
  Info,
  LayoutGrid,
  List,
  MoreVertical,
  NotebookPen,
  Search,
  Star,
  Trash2,
  Upload,
} from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { DocumentPreviewModal } from "../components/DocumentPreviewModal";
import { FileTypeIcon } from "../components/FileTypeIcon";
import { FolderTreePicker } from "../components/FolderTreePicker";
import { Modal } from "../components/Modal";
import { UploadDropzoneModal } from "../components/UploadDropzoneModal";
import { useToast } from "../contexts/ToastContext";
import { getErrorMessage } from "../services/api";
import {
  documentApi,
  favouriteApi,
  folderApi,
  noteApi,
} from "../services/notebookService";
import {
  BreadcrumbItem,
  DocumentItem,
  Folder,
  NoteItem,
  WorkspaceType,
} from "../types";
import {
  FOLDER_COLOR_STYLES,
  formatBytes,
  formatDate,
  formatRelativeTime,
} from "../utils/format";

const FOLDER_COLORS = ["violet", "blue", "indigo", "emerald", "amber", "rose", "slate"];

export function WorkspacePage({ workspace }: { workspace: WorkspaceType }) {
  const { folderId } = useParams<{ folderId?: string }>();
  const currentFolderId = folderId ? Number(folderId) : null;
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [currentFolder, setCurrentFolder] = useState<Folder | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "updated_at" | "created_at">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Modals & action targets
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [subfolderParentId, setSubfolderParentId] = useState<number | null>(null);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderColor, setNewFolderColor] = useState("violet");
  const [newFolderDesc, setNewFolderDesc] = useState("");

  const [renameFolderTarget, setRenameFolderTarget] = useState<Folder | null>(null);
  const [renameFolderName, setRenameFolderName] = useState("");
  const [renameFolderColor, setRenameFolderColor] = useState("violet");
  const [renameFolderDesc, setRenameFolderDesc] = useState("");

  const [infoFolderTarget, setInfoFolderTarget] = useState<Folder | null>(null);
  const [moveFolderTarget, setMoveFolderTarget] = useState<Folder | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);
  const [editDocTarget, setEditDocTarget] = useState<DocumentItem | null>(null);
  const [editDocName, setEditDocName] = useState("");
  const [editDocDesc, setEditDocDesc] = useState("");
  const [moveDocTarget, setMoveDocTarget] = useState<DocumentItem | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: "folder" | "document" | "note";
    id: number;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [draggingFiles, setDraggingFiles] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    try {
      const [folderList, docList, noteList] = await Promise.all([
        folderApi.list({
          workspace,
          parent_folder_id: currentFolderId,
          search: search || undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
        }),
        documentApi.list({
          workspace,
          folder_id: currentFolderId,
          root_only: currentFolderId === null,
          search: search || undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
        }),
        noteApi.list({
          workspace,
          folder_id: currentFolderId,
          root_only: currentFolderId === null,
          search: search || undefined,
          sort_by: sortBy === "name" ? "title" : sortBy,
          sort_order: sortOrder,
        }),
      ]);

      setFolders(folderList);
      setDocuments(docList);
      setNotes(noteList);

      if (currentFolderId !== null) {
        const [meta, crumbs] = await Promise.all([
          folderApi.get(currentFolderId),
          folderApi.breadcrumbs(currentFolderId),
        ]);
        setCurrentFolder(meta);
        setBreadcrumbs(crumbs);
      } else {
        setCurrentFolder(null);
        setBreadcrumbs([]);
      }
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to load folder contents."), "error");
    } finally {
      setLoading(false);
    }
  }, [workspace, currentFolderId, search, sortBy, sortOrder, showToast]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Handle ?previewDoc=<id> query param from Search / Dashboard
  useEffect(() => {
    const previewId = searchParams.get("previewDoc");
    if (previewId) {
      documentApi
        .get(Number(previewId))
        .then((d) => setPreviewDoc(d))
        .catch(() => {});
      searchParams.delete("previewDoc");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Close context menu when clicking outside
  useEffect(() => {
    const close = () => setOpenMenuKey(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, []);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await folderApi.create({
        name: newFolderName,
        workspace,
        parent_folder_id: subfolderParentId,
        color: newFolderColor,
        description: newFolderDesc || undefined,
      });
      showToast("Folder created.", "success");
      setCreateFolderOpen(false);
      setNewFolderName("");
      setNewFolderDesc("");
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not create folder."), "error");
    }
  };

  const handleRenameFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameFolderTarget) return;
    try {
      await folderApi.update(renameFolderTarget.id, {
        name: renameFolderName,
        color: renameFolderColor,
        description: renameFolderDesc,
      });
      showToast("Folder updated.", "success");
      setRenameFolderTarget(null);
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update folder."), "error");
    }
  };

  const handleCreateNote = async () => {
    try {
      const note = await noteApi.create({
        title: "Untitled Note",
        workspace,
        folder_id: currentFolderId,
        content_html: "",
      });
      navigate(`/notes/${note.id}`);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not create note."), "error");
    }
  };

  const handleUpload = async (
    files: File[],
    description: string,
    onProgress: (p: number) => void
  ) => {
    try {
      await documentApi.upload(
        workspace,
        currentFolderId,
        files,
        description,
        onProgress
      );
      showToast(
        `Uploaded ${files.length} file${files.length > 1 ? "s" : ""}.`,
        "success"
      );
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Upload failed."), "error");
      throw err;
    }
  };

  const handleDropUpload = async (e: React.DragEvent) => {
    e.preventDefault();
    setDraggingFiles(false);
    const dropped = Array.from(e.dataTransfer.files || []);
    if (dropped.length === 0) return;
    try {
      await documentApi.upload(workspace, currentFolderId, dropped);
      showToast(`Uploaded ${dropped.length} file(s).`, "success");
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Drag-and-drop upload failed."), "error");
    }
  };

  const handleEditDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDocTarget) return;
    try {
      await documentApi.update(editDocTarget.id, {
        original_filename: editDocName,
        description: editDocDesc,
      });
      showToast("Document updated.", "success");
      setEditDocTarget(null);
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update document."), "error");
    }
  };

  const handleToggleStar = async (
    type: "folder" | "document" | "note",
    id: number
  ) => {
    try {
      const res = await favouriteApi.toggle(type, id);
      showToast(
        res.is_starred ? "Added to Starred." : "Removed from Starred.",
        "info"
      );
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update favourite."), "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "folder") await folderApi.delete(deleteTarget.id);
      else if (deleteTarget.type === "document")
        await documentApi.delete(deleteTarget.id);
      else await noteApi.delete(deleteTarget.id);
      showToast(`"${deleteTarget.name}" moved to Trash.`, "info");
      setDeleteTarget(null);
      loadWorkspaceData();
    } catch (err) {
      showToast(getErrorMessage(err, "Delete failed."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const workspaceLabel = workspace === "academics" ? "Academics" : "Placement";
  const WorkspaceIcon = workspace === "academics" ? GraduationCap : Briefcase;

  return (
    <div
      className={`space-y-6 relative rounded-2xl transition-colors ${
        draggingFiles ? "ring-2 ring-violet-500 bg-violet-500/5 p-2 -m-2" : ""
      }`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setDraggingFiles(true);
        }
      }}
      onDragLeave={() => setDraggingFiles(false)}
      onDrop={handleDropUpload}
    >
      {/* Breadcrumb + Workspace Header */}
      <div className="flex flex-col gap-4">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1 hover:text-violet-600 dark:hover:text-violet-400"
          >
            <Home className="w-3.5 h-3.5" />
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            to={`/${workspace}`}
            className={`hover:text-violet-600 dark:hover:text-violet-400 ${
              currentFolderId === null
                ? "text-navy-900 dark:text-white font-semibold"
                : ""
            }`}
          >
            {workspaceLabel}
          </Link>
          {breadcrumbs.map((b, idx) => (
            <span key={b.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              {idx === breadcrumbs.length - 1 ? (
                <span className="text-navy-900 dark:text-white font-semibold">
                  {b.name}
                </span>
              ) : (
                <Link
                  to={`/${workspace}/folder/${b.id}`}
                  className="hover:text-violet-600 dark:hover:text-violet-400"
                >
                  {b.name}
                </Link>
              )}
            </span>
          ))}
        </nav>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                workspace === "academics"
                  ? "bg-violet-500/10 text-violet-600 dark:text-violet-400"
                  : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
              }`}
            >
              <WorkspaceIcon className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-navy-900 dark:text-white">
                {currentFolder ? currentFolder.name : workspaceLabel}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {currentFolder?.description ||
                  (workspace === "academics"
                    ? "Organize semesters, subjects, assignments, and lecture PDFs."
                    : "Organize DSA sheets, core CS notes, resumes, and interview prep.")}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setSubfolderParentId(currentFolderId);
                setNewFolderName("");
                setNewFolderDesc("");
                setCreateFolderOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <FolderPlus className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              {currentFolderId ? "New Subfolder" : "New Folder"}
            </button>

            <button
              onClick={handleCreateNote}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-navy-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <NotebookPen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              New Note
            </button>

            <button
              onClick={() => setUploadOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold shadow-sm transition-colors"
            >
              <Upload className="w-4 h-4" />
              Upload Files
            </button>
          </div>
        </div>
      </div>

      {/* Filter / Search / Sort / View Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter items in this folder..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[#FAF8F5] dark:bg-slate-800/70 text-xs sm:text-sm text-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-[#FAF8F5] dark:bg-slate-800/70 rounded-xl px-2.5 py-1.5 text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "name" | "updated_at" | "created_at")
              }
              className="bg-transparent text-slate-700 dark:text-slate-200 font-medium focus:outline-none"
            >
              <option value="name">Name</option>
              <option value="updated_at">Last Modified</option>
              <option value="created_at">Date Created</option>
            </select>
            <button
              onClick={() => setSortOrder((o) => (o === "asc" ? "desc" : "asc"))}
              className="ml-1 px-1.5 py-0.5 rounded bg-white dark:bg-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-200"
            >
              {sortOrder.toUpperCase()}
            </button>
          </div>

          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 ${
                viewMode === "grid"
                  ? "bg-violet-600 text-white"
                  : "bg-white dark:bg-slate-900 text-slate-500"
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 ${
                viewMode === "list"
                  ? "bg-violet-600 text-white"
                  : "bg-white dark:bg-slate-900 text-slate-500"
              }`}
              aria-label="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70"
            />
          ))}
        </div>
      ) : folders.length === 0 && documents.length === 0 && notes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-3">
            <FolderIcon className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-navy-900 dark:text-white">
            {search ? "No matching items" : "This folder is empty"}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            {search
              ? "Try clearing your filter or searching globally with Ctrl+K."
              : "Drag and drop files anywhere here, create a subfolder, or start writing a rich-text note."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* FOLDERS */}
          {folders.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Folders ({folders.length})
              </h2>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5"
                    : "space-y-2"
                }
              >
                {folders.map((folder) => {
                  const style =
                    FOLDER_COLOR_STYLES[folder.color] || FOLDER_COLOR_STYLES.violet;
                  const menuKey = `folder-${folder.id}`;
                  return (
                    <div
                      key={folder.id}
                      onDoubleClick={() =>
                        navigate(`/${workspace}/folder/${folder.id}`)
                      }
                      className={`group relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-violet-400/70 dark:hover:border-violet-500/40 shadow-soft transition-all ${
                        viewMode === "grid"
                          ? "p-4"
                          : "px-4 py-3 flex items-center justify-between gap-4"
                      }`}
                    >
                      <div
                        onClick={() => navigate(`/${workspace}/folder/${folder.id}`)}
                        className={`cursor-pointer flex items-center gap-3 min-w-0 ${
                          viewMode === "list" ? "flex-1" : ""
                        }`}
                      >
                        <div
                          className={`w-10 h-10 rounded-xl ${style.bg} ${style.icon} flex items-center justify-center shrink-0`}
                        >
                          <FolderIcon className="w-5 h-5 fill-current/15" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                            {folder.name}
                          </h3>
                          <p className="text-[11px] text-slate-400 truncate">
                            {folder.subfolder_count} folders • {folder.document_count} files •{" "}
                            {folder.note_count} notes
                          </p>
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-1 ${
                          viewMode === "grid" ? "mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 justify-between" : ""
                        }`}
                      >
                        {viewMode === "grid" && (
                          <span className="text-[11px] text-slate-400">
                            {formatRelativeTime(folder.updated_at)}
                          </span>
                        )}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleStar("folder", folder.id);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title={folder.is_starred ? "Unstar folder" : "Star folder"}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                folder.is_starred
                                  ? "text-amber-500 fill-amber-500"
                                  : ""
                              }`}
                            />
                          </button>

                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuKey(
                                  openMenuKey === menuKey ? null : menuKey
                                );
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                              aria-label="Folder actions"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>

                            {openMenuKey === menuKey && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 mt-1 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-float p-1.5 z-30 text-xs"
                              >
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setSubfolderParentId(folder.id);
                                    setNewFolderName("");
                                    setNewFolderDesc("");
                                    setCreateFolderOpen(true);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                >
                                  <FolderPlus className="w-3.5 h-3.5" />
                                  Create Subfolder
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setRenameFolderTarget(folder);
                                    setRenameFolderName(folder.name);
                                    setRenameFolderColor(folder.color);
                                    setRenameFolderDesc(folder.description || "");
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Rename & Edit
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setMoveFolderTarget(folder);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                >
                                  <FolderInput className="w-3.5 h-3.5" />
                                  Move Folder
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setInfoFolderTarget(folder);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                >
                                  <Info className="w-3.5 h-3.5" />
                                  Folder Info
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setDeleteTarget({
                                      type: "folder",
                                      id: folder.id,
                                      name: folder.name,
                                    });
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-left"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Move to Trash
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* DOCUMENTS */}
          {documents.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Documents ({documents.length})
              </h2>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5"
                    : "space-y-2"
                }
              >
                {documents.map((doc) => {
                  const menuKey = `doc-${doc.id}`;
                  return (
                    <div
                      key={doc.id}
                      className={`group relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-400/70 dark:hover:border-blue-500/40 shadow-soft transition-all ${
                        viewMode === "grid"
                          ? "p-4"
                          : "px-4 py-3 flex items-center justify-between gap-4"
                      }`}
                    >
                      <div
                        onClick={() => setPreviewDoc(doc)}
                        className={`cursor-pointer flex items-center gap-3 min-w-0 ${
                          viewMode === "list" ? "flex-1" : ""
                        }`}
                      >
                        <FileTypeIcon extension={doc.file_extension} />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                            {doc.original_filename}
                          </h3>
                          <p className="text-[11px] text-slate-400 truncate">
                            .{doc.file_extension.toUpperCase()} •{" "}
                            {formatBytes(doc.file_size)}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`flex items-center gap-1 ${
                          viewMode === "grid"
                            ? "mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 justify-between"
                            : ""
                        }`}
                      >
                        {viewMode === "grid" && (
                          <span className="text-[11px] text-slate-400">
                            {formatDate(doc.updated_at)}
                          </span>
                        )}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Preview"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStar("document", doc.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Toggle Star"
                          >
                            <Star
                              className={`w-4 h-4 ${
                                doc.is_starred
                                  ? "text-amber-500 fill-amber-500"
                                  : ""
                              }`}
                            />
                          </button>
                          <div className="relative">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuKey(
                                  openMenuKey === menuKey ? null : menuKey
                                );
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-navy-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            {openMenuKey === menuKey && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 mt-1 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-float p-1.5 z-30 text-xs"
                              >
                                <a
                                  href={documentApi.downloadUrl(doc.id)}
                                  onClick={() => setOpenMenuKey(null)}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                  Download
                                </a>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setEditDocTarget(doc);
                                    setEditDocName(doc.original_filename);
                                    setEditDocDesc(doc.description || "");
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Rename & Description
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setMoveDocTarget(doc);
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                                >
                                  <FolderInput className="w-3.5 h-3.5" />
                                  Move Document
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuKey(null);
                                    setDeleteTarget({
                                      type: "document",
                                      id: doc.id,
                                      name: doc.original_filename,
                                    });
                                  }}
                                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-left"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Move to Trash
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* NOTES */}
          {notes.length > 0 && (
            <section>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                Notes ({notes.length})
              </h2>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"
                    : "space-y-2"
                }
              >
                {notes.map((note) => (
                  <div
                    key={note.id}
                    className={`rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-400/70 dark:hover:border-indigo-500/40 shadow-soft transition-all ${
                      viewMode === "grid"
                        ? "p-4 flex flex-col justify-between"
                        : "px-4 py-3 flex items-center justify-between gap-4"
                    }`}
                  >
                    <div
                      onClick={() => navigate(`/notes/${note.id}`)}
                      className="cursor-pointer min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                          <NotebookPen className="w-4 h-4" />
                        </div>
                        <h3 className="text-sm font-semibold text-navy-900 dark:text-white truncate">
                          {note.title}
                        </h3>
                      </div>
                      {viewMode === "grid" && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-2.5">
                          {note.content_text || "Click to start writing..."}
                        </p>
                      )}
                    </div>

                    <div
                      className={`flex items-center gap-1 ${
                        viewMode === "grid"
                          ? "mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 justify-between"
                          : ""
                      }`}
                    >
                      <span className="text-[11px] text-slate-400">
                        {formatRelativeTime(note.updated_at)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleToggleStar("note", note.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              note.is_starred
                                ? "text-amber-500 fill-amber-500"
                                : ""
                            }`}
                          />
                        </button>
                        <button
                          onClick={() =>
                            setDeleteTarget({
                              type: "note",
                              id: note.id,
                              name: note.title,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Create Folder Modal */}
      <Modal
        open={createFolderOpen}
        onClose={() => setCreateFolderOpen(false)}
        title={subfolderParentId ? "Create Subfolder" : "Create Folder"}
        subtitle={`Workspace: ${workspaceLabel}`}
      >
        <form onSubmit={handleCreateFolder} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Folder Name
            </label>
            <input
              autoFocus
              required
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g., Machine Learning or Graphs"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/40"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Folder Color
            </label>
            <div className="flex items-center gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setNewFolderColor(c)}
                  className={`w-7 h-7 rounded-full ${
                    FOLDER_COLOR_STYLES[c].badge
                  } ${
                    newFolderColor === c
                      ? "ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-slate-900"
                      : "opacity-75 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description (optional)
            </label>
            <input
              value={newFolderDesc}
              onChange={(e) => setNewFolderDesc(e.target.value)}
              placeholder="Short summary of what lives here"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateFolderOpen(false)}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>

      {/* Rename / Edit Folder Modal */}
      <Modal
        open={Boolean(renameFolderTarget)}
        onClose={() => setRenameFolderTarget(null)}
        title="Edit Folder"
      >
        <form onSubmit={handleRenameFolder} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Folder Name
            </label>
            <input
              autoFocus
              required
              value={renameFolderName}
              onChange={(e) => setRenameFolderName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Color
            </label>
            <div className="flex items-center gap-2">
              {FOLDER_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setRenameFolderColor(c)}
                  className={`w-7 h-7 rounded-full ${
                    FOLDER_COLOR_STYLES[c].badge
                  } ${
                    renameFolderColor === c
                      ? "ring-2 ring-offset-2 ring-violet-500 dark:ring-offset-slate-900"
                      : "opacity-75"
                  }`}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <input
              value={renameFolderDesc}
              onChange={(e) => setRenameFolderDesc(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRenameFolderTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Folder Info Modal */}
      <Modal
        open={Boolean(infoFolderTarget)}
        onClose={() => setInfoFolderTarget(null)}
        title="Folder Information"
        maxWidthClass="max-w-md"
      >
        {infoFolderTarget && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Name</span>
              <span className="font-semibold">{infoFolderTarget.name}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Workspace</span>
              <span className="font-semibold capitalize">{infoFolderTarget.workspace}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Contents</span>
              <span className="font-semibold">
                {infoFolderTarget.subfolder_count} folders,{" "}
                {infoFolderTarget.document_count} documents,{" "}
                {infoFolderTarget.note_count} notes
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
              <span className="text-slate-500">Created</span>
              <span>{formatDate(infoFolderTarget.created_at)}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Last Modified</span>
              <span>{formatDate(infoFolderTarget.updated_at)}</span>
            </div>
            {infoFolderTarget.description && (
              <div className="pt-2">
                <p className="text-xs text-slate-500 mb-1">Description</p>
                <p className="text-xs bg-slate-50 dark:bg-slate-800 p-3 rounded-xl">
                  {infoFolderTarget.description}
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Edit Document Modal */}
      <Modal
        open={Boolean(editDocTarget)}
        onClose={() => setEditDocTarget(null)}
        title="Edit Document"
      >
        <form onSubmit={handleEditDoc} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Filename
            </label>
            <input
              autoFocus
              required
              value={editDocName}
              onChange={(e) => setEditDocName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <input
              value={editDocDesc}
              onChange={(e) => setEditDocDesc(e.target.value)}
              placeholder="Optional note about this file"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-navy-900 dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditDocTarget(null)}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 text-white"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      {/* Move Folder Picker */}
      {moveFolderTarget && (
        <FolderTreePicker
          open={Boolean(moveFolderTarget)}
          onClose={() => setMoveFolderTarget(null)}
          title={`Move "${moveFolderTarget.name}"`}
          workspace={workspace}
          excludeFolderId={moveFolderTarget.id}
          onSelect={async (targetParentId) => {
            try {
              await folderApi.move(moveFolderTarget.id, targetParentId);
              showToast("Folder moved.", "success");
              loadWorkspaceData();
            } catch (err) {
              showToast(getErrorMessage(err, "Move failed."), "error");
            }
          }}
        />
      )}

      {/* Move Document Picker */}
      {moveDocTarget && (
        <FolderTreePicker
          open={Boolean(moveDocTarget)}
          onClose={() => setMoveDocTarget(null)}
          title={`Move "${moveDocTarget.original_filename}"`}
          workspace={workspace}
          allowCrossWorkspace
          onSelect={async (targetFolderId, targetWs) => {
            try {
              await documentApi.move(moveDocTarget.id, targetFolderId, targetWs);
              showToast("Document moved.", "success");
              loadWorkspaceData();
            } catch (err) {
              showToast(getErrorMessage(err, "Move failed."), "error");
            }
          }}
        />
      )}

      <UploadDropzoneModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={handleUpload}
        folderLabel={
          currentFolder ? `${workspaceLabel} / ${currentFolder.name}` : workspaceLabel
        }
      />

      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Move to Trash?"
        message={`"${deleteTarget?.name}" will be moved to Trash. You can restore it later from the Trash page.`}
        confirmLabel="Move to Trash"
        danger
        loading={deleting}
      />
    </div>
  );
}
