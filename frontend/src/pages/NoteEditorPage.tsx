import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import {
  ArrowLeft,
  Bold,
  Check,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Save,
  Star,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../contexts/ToastContext";
import { getErrorMessage } from "../services/api";
import { favouriteApi, noteApi } from "../services/notebookService";
import { NoteItem } from "../types";
import { formatRelativeTime } from "../utils/format";

type SaveState = "saved" | "saving" | "failed" | "unsaved";

export function NoteEditorPage() {
  const { noteId } = useParams<{ noteId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [note, setNote] = useState<NoteItem | null>(null);
  const [title, setTitle] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const hydratedRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Highlight.configure({ multicolor: false }),
      Placeholder.configure({
        placeholder: "Start writing your study notes, key formulas, or interview takeaways...",
      }),
    ],
    content: "",
    editorProps: {
      attributes: {
        class:
          "prose prose-slate dark:prose-invert max-w-none focus:outline-none text-sm sm:text-base leading-relaxed",
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (!hydratedRef.current) return;
      const html = ed.getHTML();
      setContentHtml(html);
      setSaveState("unsaved");
    },
  });

  useEffect(() => {
    if (!noteId) return;
    setLoading(true);
    hydratedRef.current = false;
    noteApi
      .get(Number(noteId))
      .then((data) => {
        setNote(data);
        setTitle(data.title);
        setContentHtml(data.content_html);
        setLastSavedAt(data.updated_at);
        if (editor) {
          editor.commands.setContent(data.content_html || "");
        }
        setTimeout(() => {
          hydratedRef.current = true;
        }, 60);
      })
      .catch((err) => {
        showToast(getErrorMessage(err, "Note not found."), "error");
        navigate("/dashboard");
      })
      .finally(() => setLoading(false));
  }, [noteId, editor, navigate, showToast]);

  const persistChanges = async (nextTitle: string, nextHtml: string) => {
    if (!noteId) return;
    setSaveState("saving");
    try {
      const updated = await noteApi.update(Number(noteId), {
        title: nextTitle.trim() || "Untitled Note",
        content_html: nextHtml,
      });
      setNote(updated);
      setLastSavedAt(updated.updated_at);
      setSaveState("saved");
    } catch {
      setSaveState("failed");
    }
  };

  // Debounced autosave whenever title or contentHtml changes after initial hydration
  useEffect(() => {
    if (!hydratedRef.current || saveState !== "unsaved") return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      persistChanges(title, contentHtml);
    }, 900);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [title, contentHtml, saveState]);

  const handleToggleStar = async () => {
    if (!note) return;
    try {
      const res = await favouriteApi.toggle("note", note.id);
      setNote({ ...note, is_starred: res.is_starred });
      showToast(
        res.is_starred ? "Note starred." : "Removed from Starred.",
        "info"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to update star."), "error");
    }
  };

  const handleDelete = async () => {
    if (!note) return;
    try {
      await noteApi.delete(note.id);
      showToast("Note moved to Trash.", "info");
      navigate(
        note.folder_id
          ? `/${note.workspace}/folder/${note.folder_id}`
          : `/${note.workspace}`
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Delete failed."), "error");
    }
  };

  if (loading || !note) {
    return (
      <div className="max-w-4xl mx-auto space-y-4 animate-pulse">
        <div className="h-12 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-[480px] rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() =>
            navigate(
              note.folder_id
                ? `/${note.workspace}/folder/${note.folder_id}`
                : `/${note.workspace}`
            )
          }
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-navy-900 dark:hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {note.folder_name || note.workspace}
        </button>

        <div className="flex items-center gap-2.5">
          {/* Save Status Badge */}
          <div className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
            {saveState === "saving" && (
              <span className="text-amber-600 dark:text-amber-400">Saving...</span>
            )}
            {saveState === "saved" && (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  Saved {lastSavedAt ? `• ${formatRelativeTime(lastSavedAt)}` : ""}
                </span>
              </>
            )}
            {saveState === "unsaved" && (
              <span className="text-slate-500">Editing...</span>
            )}
            {saveState === "failed" && (
              <span className="text-rose-600 dark:text-rose-400">Save Failed</span>
            )}
          </div>

          <button
            onClick={() => persistChanges(title, contentHtml)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold"
          >
            <Save className="w-3.5 h-3.5" />
            Save
          </button>

          <button
            onClick={handleToggleStar}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-amber-500"
            title="Star note"
          >
            <Star
              className={`w-4 h-4 ${
                note.is_starred ? "text-amber-500 fill-amber-500" : ""
              }`}
            />
          </button>

          <button
            onClick={() => setConfirmDelete(true)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:text-rose-500"
            title="Delete note"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor Surface */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-card overflow-hidden">
        {/* Title */}
        <div className="px-6 sm:px-8 pt-7 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400 mb-2">
            <span>{note.workspace}</span>
            {note.folder_name && <span>• {note.folder_name}</span>}
          </div>
          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (hydratedRef.current) setSaveState("unsaved");
            }}
            placeholder="Note title..."
            className="w-full text-2xl sm:text-3xl font-bold bg-transparent text-navy-900 dark:text-white placeholder:text-slate-300 focus:outline-none"
          />
        </div>

        {/* Formatting Toolbar */}
        {editor && (
          <div className="flex flex-wrap items-center gap-1 px-4 sm:px-6 py-2.5 bg-[#FAF8F5] dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
            <ToolbarBtn
              active={editor.isActive("heading", { level: 1 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
              title="Heading 1"
            >
              <Heading1 className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("heading", { level: 2 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              title="Heading 2"
            >
              <Heading2 className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("heading", { level: 3 })}
              onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
              title="Heading 3"
            >
              <Heading3 className="w-4 h-4" />
            </ToolbarBtn>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

            <ToolbarBtn
              active={editor.isActive("bold")}
              onClick={() => editor.chain().focus().toggleBold().run()}
              title="Bold"
            >
              <Bold className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("italic")}
              onClick={() => editor.chain().focus().toggleItalic().run()}
              title="Italic"
            >
              <Italic className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("underline")}
              onClick={() => editor.chain().focus().toggleUnderline().run()}
              title="Underline"
            >
              <UnderlineIcon className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("highlight")}
              onClick={() => editor.chain().focus().toggleHighlight().run()}
              title="Highlight"
            >
              <Highlighter className="w-4 h-4" />
            </ToolbarBtn>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

            <ToolbarBtn
              active={editor.isActive("bulletList")}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              title="Bullet List"
            >
              <List className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={editor.isActive("orderedList")}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              title="Numbered List"
            >
              <ListOrdered className="w-4 h-4" />
            </ToolbarBtn>

            <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-1" />

            <ToolbarBtn
              active={false}
              onClick={() => editor.chain().focus().undo().run()}
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </ToolbarBtn>
            <ToolbarBtn
              active={false}
              onClick={() => editor.chain().focus().redo().run()}
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </ToolbarBtn>
          </div>
        )}

        {/* Editor Canvas */}
        <div className="px-6 sm:px-8 py-6">
          <EditorContent editor={editor} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Note?"
        message={`"${note.title}" will be moved to Trash.`}
        confirmLabel="Move to Trash"
        danger
      />
    </div>
  );
}

function ToolbarBtn({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`p-2 rounded-lg transition-colors ${
        active
          ? "bg-violet-600/15 text-violet-700 dark:text-violet-300"
          : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
      }`}
    >
      {children}
    </button>
  );
}
