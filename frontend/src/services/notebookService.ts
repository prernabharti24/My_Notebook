import { api } from "./api";
import {
  BreadcrumbItem,
  DashboardData,
  DocumentItem,
  FavouriteItem,
  Folder,
  FolderTreeNode,
  NoteItem,
  SearchResult,
  TrashItem,
  WorkspaceType,
} from "../types";

export const dashboardApi = {
  get: () => api.get<DashboardData>("/dashboard").then((r) => r.data),
};

export const folderApi = {
  list: (params: {
    workspace: WorkspaceType;
    parent_folder_id?: number | null;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }) => {
    const query: Record<string, string | number> = {
      workspace: params.workspace,
      sort_by: params.sort_by || "name",
      sort_order: params.sort_order || "asc",
    };
    if (params.parent_folder_id !== null && params.parent_folder_id !== undefined) {
      query.parent_folder_id = params.parent_folder_id;
    }
    if (params.search) query.search = params.search;
    return api.get<Folder[]>("/folders", { params: query }).then((r) => r.data);
  },
  tree: (workspace: WorkspaceType) =>
    api.get<FolderTreeNode[]>("/folders/tree", { params: { workspace } }).then((r) => r.data),
  get: (folderId: number) => api.get<Folder>(`/folders/${folderId}`).then((r) => r.data),
  breadcrumbs: (folderId: number) =>
    api.get<BreadcrumbItem[]>(`/folders/${folderId}/breadcrumbs`).then((r) => r.data),
  create: (payload: {
    name: string;
    workspace: WorkspaceType;
    parent_folder_id?: number | null;
    color?: string;
    description?: string;
  }) => api.post<Folder>("/folders", payload).then((r) => r.data),
  update: (
    folderId: number,
    payload: { name?: string; color?: string; description?: string }
  ) => api.patch<Folder>(`/folders/${folderId}`, payload).then((r) => r.data),
  move: (folderId: number, targetParentId: number | null) =>
    api
      .post<Folder>(`/folders/${folderId}/move`, { target_parent_id: targetParentId })
      .then((r) => r.data),
  delete: (folderId: number) => api.delete(`/folders/${folderId}`).then((r) => r.data),
};

export const documentApi = {
  list: (params: {
    workspace?: WorkspaceType;
    folder_id?: number | null;
    root_only?: boolean;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }) => api.get<DocumentItem[]>("/documents", { params }).then((r) => r.data),
  recent: (limit = 25) =>
    api.get<DocumentItem[]>("/documents/recent", { params: { limit } }).then((r) => r.data),
  get: (docId: number) => api.get<DocumentItem>(`/documents/${docId}`).then((r) => r.data),
  upload: (
    workspace: WorkspaceType,
    folderId: number | null,
    files: File[],
    description?: string,
    onProgress?: (percent: number) => void
  ) => {
    const formData = new FormData();
    formData.append("workspace", workspace);
    if (folderId !== null) formData.append("folder_id", String(folderId));
    if (description) formData.append("description", description);
    files.forEach((file) => formData.append("files", file));
    return api
      .post<DocumentItem[]>("/documents/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          if (evt.total && onProgress) {
            onProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      })
      .then((r) => r.data);
  },
  update: (docId: number, payload: { original_filename?: string; description?: string }) =>
    api.patch<DocumentItem>(`/documents/${docId}`, payload).then((r) => r.data),
  move: (
    docId: number,
    targetFolderId: number | null,
    targetWorkspace?: WorkspaceType
  ) =>
    api
      .post<DocumentItem>(`/documents/${docId}/move`, {
        target_folder_id: targetFolderId,
        target_workspace: targetWorkspace,
      })
      .then((r) => r.data),
  delete: (docId: number) => api.delete(`/documents/${docId}`).then((r) => r.data),
  previewUrl: (docId: number) => `/api/documents/${docId}/preview`,
  downloadUrl: (docId: number) => `/api/documents/${docId}/download`,
};

export const noteApi = {
  list: (params: {
    workspace?: WorkspaceType;
    folder_id?: number | null;
    root_only?: boolean;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }) => api.get<NoteItem[]>("/notes", { params }).then((r) => r.data),
  get: (noteId: number) => api.get<NoteItem>(`/notes/${noteId}`).then((r) => r.data),
  create: (payload: {
    title: string;
    workspace: WorkspaceType;
    folder_id?: number | null;
    content_html?: string;
  }) => api.post<NoteItem>("/notes", payload).then((r) => r.data),
  update: (
    noteId: number,
    payload: {
      title?: string;
      content_html?: string;
      folder_id?: number | null;
      workspace?: WorkspaceType;
    }
  ) => api.patch<NoteItem>(`/notes/${noteId}`, payload).then((r) => r.data),
  delete: (noteId: number) => api.delete(`/notes/${noteId}`).then((r) => r.data),
};

export const searchApi = {
  search: (q: string, workspace?: WorkspaceType) =>
    api
      .get<SearchResult[]>("/search", { params: { q, workspace } })
      .then((r) => r.data),
};

export const favouriteApi = {
  list: () => api.get<FavouriteItem[]>("/favourites").then((r) => r.data),
  toggle: (itemType: "folder" | "document" | "note", itemId: number) =>
    api
      .post<{ is_starred: boolean }>("/favourites/toggle", {
        item_type: itemType,
        item_id: itemId,
      })
      .then((r) => r.data),
};

export const trashApi = {
  list: () => api.get<TrashItem[]>("/trash").then((r) => r.data),
  restore: (trashId: number) =>
    api.post(`/trash/${trashId}/restore`).then((r) => r.data),
  permanentDelete: (trashId: number) =>
    api.delete(`/trash/${trashId}`).then((r) => r.data),
  empty: () => api.delete("/trash").then((r) => r.data),
};
