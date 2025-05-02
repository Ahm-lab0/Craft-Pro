// src/types/db.ts
import type { Table } from 'dexie';
import type { FileMetadata } from '@/types/file-metadata'; // Assuming FileMetadata type exists

// Note: FileSystemFileHandle is not directly storable in Dexie by default.
// This type definition is illustrative but storing handles requires custom logic or separate storage (like raw IndexedDB).
// export interface FileHandleRecord {
//   id: string; // Could be composite key like `${fileId}_v${version}`
//   version: number;
//   handle: FileSystemFileHandle; // This field cannot be stored directly
// }

// Define the structure of the Dexie database tables
export interface FileMetadataTable extends Table<FileMetadata, string> {} // Primary key is string (FileMetadata.id)

// Omitted FileHandleTable as handles are not stored directly in Dexie in this implementation.
// export interface FileHandleTable extends Table<FileHandleRecord, string> {}

// Define the overall database type
export interface AppDB {
  files: FileMetadataTable;
  // fileHandles: FileHandleTable; // Omitted
}
