export type WorkspaceType = "academics" | "placement";

export interface User {
  id: number;
  full_name: string;
  email: string;
  avatar_color: string;
  created_at: string;
  updated_at: string;
}

export interface Folder {
  id: number;
  workspace: WorkspaceType;
  name: string;
  parent_folder_id: number | null;
  color: string;
  description: string | null;
  is_starred: boolean;
  subfolder_count: number;
  document_count: number;
  note_count: number;
  created_at: string;
  updated_at: string;
}

export interface FolderTreeNode {
  id: number;
  workspace: WorkspaceType;
  name: string;
  parent_folder_id: number | null;
  color: string;
  children: FolderTreeNode[];
}

export interface BreadcrumbItem {
  id: number;
  name: string;
  workspace: WorkspaceType;
}

export interface DocumentItem {
  id: number;
  workspace: WorkspaceType;
  folder_id: number | null;
  folder_name: string | null;
  original_filename: string;
  mime_type: string;
  file_extension: string;
  file_size: number;
  description: string | null;
  is_starred: boolean;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface NoteItem {
  id: number;
  workspace: WorkspaceType;
  folder_id: number | null;
  folder_name: string | null;
  title: string;
  content_html: string;
  content_text: string;
  is_starred: boolean;
  last_opened_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FavouriteItem {
  id: number;
  item_type: "folder" | "document" | "note";
  item_id: number;
  name: string;
  workspace: WorkspaceType;
  parent_folder_id: number | null;
  folder_name: string | null;
  file_extension: string | null;
  file_size: number | null;
  mime_type: string | null;
  updated_at: string;
  starred_at: string;
}

export interface TrashItem {
  id: number;
  item_type: "folder" | "document" | "note";
  item_id: number;
  item_name: string;
  workspace: WorkspaceType;
  original_parent_folder_id: number | null;
  deleted_at: string;
}

export interface SearchResult {
  item_type: "folder" | "document" | "note";
  item_id: number;
  name: string;
  workspace: WorkspaceType;
  parent_folder_id: number | null;
  parent_folder_name: string | null;
  snippet: string | null;
  file_extension: string | null;
  updated_at: string;
}

export interface DashboardData {
  academics: {
    workspace: WorkspaceType;
    folder_count: number;
    document_count: number;
    note_count: number;
    recent_items: Array<{
      item_type: "document" | "note";
      id: number;
      name: string;
      folder_id: number | null;
      updated_at: string;
    }>;
  };
  placement: {
    workspace: WorkspaceType;
    folder_count: number;
    document_count: number;
    note_count: number;
    recent_items: Array<{
      item_type: "document" | "note";
      id: number;
      name: string;
      folder_id: number | null;
      updated_at: string;
    }>;
  };
  recently_opened: Array<{
    id: number;
    item_type: "document";
    name: string;
    workspace: WorkspaceType;
    folder_id: number | null;
    file_extension: string;
    file_size: number;
    mime_type: string;
    timestamp: string;
  }>;
  recently_created_folders: Array<{
    id: number;
    name: string;
    workspace: WorkspaceType;
    parent_folder_id: number | null;
    color: string;
    created_at: string;
  }>;
  starred_documents: Array<{
    id: number;
    name: string;
    workspace: WorkspaceType;
    folder_id: number | null;
    file_extension: string;
    file_size: number;
    mime_type: string;
    updated_at: string;
  }>;
  recent_notes: Array<{
    id: number;
    title: string;
    workspace: WorkspaceType;
    folder_id: number | null;
    snippet: string;
    updated_at: string;
  }>;
  total_documents: number;
  total_folders: number;
  total_notes: number;
  storage_used_bytes: number;
  storage_limit_bytes: number;
}
