// src/lib/db.ts
import Dexie, { type Table } from 'dexie';
import type { FileMetadata } from '@/types/file-metadata'; // Assuming this type exists

// Dexie doesn't natively store FileSystemFileHandle objects as they are not serializable.
// Storing handles directly requires custom handling or using raw IndexedDB as currently done in FileManager.
// We will only define the 'files' table for serializable metadata here.
// If handle storage is needed in Dexie, further research into Dexie addons or custom serialization is required.

export class ProjectFilesDB extends Dexie {
  // 'files' table stores the FileMetadata objects.
  // The string is the type of the primary key (id).
  files!: Table<FileMetadata, string>; // Use the imported FileMetadata type

  // Define the structure for the file handles store if you decide to store them (with custom serialization)
  // Using 'string' as the key type (e.g., storageKey from FileVersion)
  // Using `any` for the value type as FileSystemFileHandle isn't directly supported.
  // WARNING: Storing handles directly might not work reliably without addons/serialization.
  // Consider storing metadata only and retrieving handles via FileManager when needed.
  fileHandles!: Table<any, string>;

  constructor() {
    super('ProjectFilesDB'); // Database name
    // Define database schema. Version 2 includes the files store.
    this.version(2).stores({
      // Schema definition: 'primaryKey, index1, index2, ...'
      // 'id' is the primary key. 'projectId' and 'name' are indexed for querying.
      files: 'id, projectId, name',
      // Schema for fileHandles: 'primaryKey' (e.g., storageKey)
      // Indexing might not be necessary if always accessed by key.
      fileHandles: 'id' // Assuming the key is named 'id' in the stored object
    });
  }
}

// Create a singleton instance of the database
export const db = new ProjectFilesDB();

// Define the AppDB type based on the actual class structure
export type AppDB = ProjectFilesDB;


// Example of how you might use this db instance elsewhere:
/*
import { db } from './db';
import type { FileMetadata } from '@/types/file-metadata';

async function addFileMetadata(metadata: FileMetadata) {
  try {
    await db.files.add(metadata);
    console.log(`Metadata added for file ID: ${metadata.id}`);
  } catch (error) {
    console.error(`Failed to add file metadata: ${error}`);
  }
}

async function getFilesForProject(projectId: string): Promise<FileMetadata[]> {
  try {
    // Ensure DB is open before querying
    if (!db.isOpen()) {
       await db.open();
    }
    return await db.files.where('projectId').equals(projectId).toArray();
  } catch (error) {
    console.error(`Failed to get files for project ${projectId}: ${error}`);
    return [];
  }
}
*/
