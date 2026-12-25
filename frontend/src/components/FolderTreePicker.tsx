import { useEffect, useState } from "react";
import { ChevronRight, Folder as FolderIcon, Home } from "lucide-react";
import { folderApi } from "../services/notebookService";
import { FolderTreeNode, WorkspaceType } from "../types";
import { Modal } from "./Modal";

interface FolderTreePickerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  workspace: WorkspaceType;
  excludeFolderId?: number | null;
  allowCrossWorkspace?: boolean;
  onSelect: (targetFolderId: number | null, targetWorkspace: WorkspaceType) => Promise<void>;
}

function collectSubtreeIds(node: FolderTreeNode): Set<number> {
  const ids = new Set<number>([node.id]);
  for (const child of node.children) {
    collectSubtreeIds(child).forEach((id) => ids.add(id));
  }
  return ids;
}

function findNode(nodes: FolderTreeNode[], id: number): FolderTreeNode | null {
  for (const n of nodes) {
    if (n.id === id) return n;
    const found = findNode(n.children, id);
    if (found) return found;
  }
  return null;
}

export function FolderTreePicker({
  open,
  onClose,
  title,
  workspace,
  excludeFolderId = null,
  allowCrossWorkspace = false,
  onSelect,
}: FolderTreePickerProps) {
  const [activeWs, setActiveWs] = useState<WorkspaceType>(workspace);
  const [tree, setTree] = useState<FolderTreeNode[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setActiveWs(workspace);
  }, [workspace, open]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    folderApi
      .tree(activeWs)
      .then((data) => setTree(data))
      .finally(() => setLoading(false));
  }, [open, activeWs]);

  const disabledIds = new Set<number>();
  if (excludeFolderId && activeWs === workspace) {
    const targetNode = findNode(tree, excludeFolderId);
    if (targetNode) {
      collectSubtreeIds(targetNode).forEach((id) => disabledIds.add(id));
    } else {
      disabledIds.add(excludeFolderId);
    }
  }

  const renderNode = (node: FolderTreeNode, depth = 0) => {
    const isDisabled = disabledIds.has(node.id);
    const isSelected = selectedId === node.id;
    return (
      <div key={node.id}>
        <button
          type="button"
          disabled={isDisabled}
          onClick={() => setSelectedId(node.id)}
          style={{ paddingLeft: `${depth * 18 + 12}px` }}
          className={`w-full flex items-center gap-2 py-2 pr-3 rounded-xl text-left text-sm transition-colors ${
            isDisabled
              ? "opacity-40 cursor-not-allowed"
              : isSelected
              ? "bg-violet-600/10 text-violet-700 dark:text-violet-300 font-semibold"
              : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
          }`}
        >
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <FolderIcon className="w-4 h-4 text-violet-500 shrink-0" />
          <span className="truncate">{node.name}</span>
        </button>
        {node.children.map((child) => renderNode(child, depth + 1))}
      </div>
    );
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSelect(selectedId, activeWs);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      {allowCrossWorkspace && (
        <div className="flex gap-2 mb-3">
          {(["academics", "placement"] as WorkspaceType[]).map((ws) => (
            <button
              key={ws}
              type="button"
              onClick={() => {
                setActiveWs(ws);
                setSelectedId(null);
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold capitalize border transition-colors ${
                activeWs === ws
                  ? "border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300"
                  : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              }`}
            >
              {ws}
            </button>
          ))}
        </div>
      )}

      <div className="max-h-72 overflow-y-auto border border-slate-200/80 dark:border-slate-800 rounded-xl p-2 space-y-0.5">
        <button
          type="button"
          onClick={() => setSelectedId(null)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-sm transition-colors ${
            selectedId === null
              ? "bg-violet-600/10 text-violet-700 dark:text-violet-300 font-semibold"
              : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
          }`}
        >
          <Home className="w-4 h-4 text-violet-500 shrink-0" />
          <span className="capitalize">{activeWs} Root</span>
        </button>

        {loading ? (
          <p className="text-xs text-slate-500 py-6 text-center">Loading folders...</p>
        ) : (
          tree.map((node) => renderNode(node))
        )}
      </div>

      <div className="mt-5 flex justify-end gap-2.5">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={handleConfirm}
          className="px-5 py-2 text-sm font-semibold rounded-xl bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50"
        >
          {saving ? "Moving..." : "Move Here"}
        </button>
      </div>
    </Modal>
  );
}
