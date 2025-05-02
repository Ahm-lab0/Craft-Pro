// types/file-metadata.ts
export interface FileVersion {
  version: number;
  createdAt: Date;
  modifiedBy: string; // User ID or "system"
  storageKey: string; // IndexedDB key for the file handle or data
}

export interface FileMetadata {
  id: string; // UUID or custom ID
  name: string;
  type: 'dxf' | 'pdf' | 'unknown'; // Added 'unknown' type
  projectId: string; // Ensure projectId is explicitly a string
  versions: FileVersion[];
  currentVersion: number;
  createdAt: Date;
  updatedAt: Date;
  size: number;
  tags?: string[];
}
