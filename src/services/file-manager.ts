
// services/file-manager.ts

// Define types for IndexedDB interactions if not using a library
declare global {
  interface IDBTransaction {
    complete: Promise<void>; // Ensure complete is available for transaction completion promise
  }
}

export class FileManager {
  private static DB_NAME = 'ProjectFiles';
  private static STORE_NAME = 'fileReferences';
  private static DB_VERSION = 1; // It's good practice to version your DB schema

  // Helper to promisify IDB requests
  private static promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // Initialize or open the IndexedDB database
  static async initDB(): Promise<IDBDatabase> {
    // Check if running in a browser environment
    if (typeof window === 'undefined' || !window.indexedDB) {
        throw new Error("IndexedDB is not supported or available in this environment.");
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

      request.onupgradeneeded = (event) => {
        console.log("IndexedDB upgrade needed.");
        const db = (event.target as IDBRequest<IDBDatabase>).result;
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          console.log(`Creating object store: ${this.STORE_NAME}`);
          db.createObjectStore(this.STORE_NAME, { keyPath: 'projectId' });
        }
        // Handle other versions and schema changes here if necessary
      };

      request.onsuccess = () => {
        console.log("IndexedDB opened successfully.");
        resolve(request.result);
      };

      request.onerror = (event) => {
        console.error("IndexedDB error:", request.error);
        reject(request.error);
      };

      request.onblocked = (event) => {
         console.warn("IndexedDB upgrade blocked. Please close other tabs using this database.");
         // Handle blocked state appropriately (e.g., notify user)
         reject(new Error("IndexedDB upgrade blocked."));
      };
    });
  }

  // Save a file reference (projectId and fileHandle) to IndexedDB
  static async saveFileReference(projectId: string, fileHandle: FileSystemFileHandle): Promise<void> {
    if (!projectId || !fileHandle) {
        throw new Error("Project ID and File Handle are required to save reference.");
    }
    try {
        const db = await this.initDB(); // Get DB instance
        const tx = db.transaction(this.STORE_NAME, 'readwrite');
        const store = tx.objectStore(this.STORE_NAME);
        await this.promisifyRequest(store.put({ projectId, fileHandle })); // Use put for create/update
        await tx.complete; // Wait for transaction to complete
        console.log(`File reference saved for projectId: ${projectId}`);
    } catch (error) {
        console.error(`Error saving file reference for projectId ${projectId}:`, error);
        throw error; // Re-throw error to be handled by caller
    }
  }

  // Retrieve a file handle reference from IndexedDB by projectId
  static async getFileReference(projectId: string): Promise<FileSystemFileHandle | null> {
    if (!projectId) {
        throw new Error("Project ID is required to get file reference.");
    }
    try {
        const db = await this.initDB(); // Get DB instance
        const tx = db.transaction(this.STORE_NAME, 'readonly'); // Use readonly for gets
        const store = tx.objectStore(this.STORE_NAME);
        const request = store.get(projectId); // Get by key
        const result = await this.promisifyRequest(request);

        if (result && result.fileHandle) {
            console.log(`File reference retrieved for projectId: ${projectId}`);
            return result.fileHandle as FileSystemFileHandle;
        } else {
             console.log(`No file reference found for projectId: ${projectId}`);
            return null;
        }
    } catch (error) {
        console.error(`Error getting file reference for projectId ${projectId}:`, error);
        throw error; // Re-throw error
    }
  }

   // Optional: Delete a file reference
   static async deleteFileReference(projectId: string): Promise<void> {
      if (!projectId) {
        throw new Error("Project ID is required to delete file reference.");
      }
      try {
        const db = await this.initDB();
        const tx = db.transaction(this.STORE_NAME, 'readwrite');
        const store = tx.objectStore(this.STORE_NAME);
        await this.promisifyRequest(store.delete(projectId));
        await tx.complete;
        console.log(`File reference deleted for projectId: ${projectId}`);
      } catch (error) {
        console.error(`Error deleting file reference for projectId ${projectId}:`, error);
        throw error;
      }
   }

    // Optional: List all stored project IDs (useful for "Open Recent")
    static async listProjectIds(): Promise<string[]> {
        try {
            const db = await this.initDB();
            const tx = db.transaction(this.STORE_NAME, 'readonly');
            const store = tx.objectStore(this.STORE_NAME);
            const request = store.getAllKeys(); // Get all keys (projectIds)
            const keys = await this.promisifyRequest(request);
            return keys.map(key => String(key)); // Convert IDBValidKey[] to string[]
        } catch (error) {
            console.error("Error listing project IDs from IndexedDB:", error);
            throw error;
        }
    }
}

// --- Notes ---
// 1. Error Handling: Basic error logging is included. Robust applications might need more sophisticated error handling and user feedback.
// 2. Browser Support: IndexedDB is widely supported, but File System Access API (for FileSystemFileHandle) is limited to modern Chromium browsers.
// 3. Permissions: Storing file handles requires user permission granted via showOpenFilePicker/showSaveFilePicker. These permissions can persist across sessions but are not guaranteed. You'll need logic to re-request permission if a stored handle is no longer valid.
// 4. Type Safety: Added basic type assertions. Ensure `FileSystemFileHandle` is available in your TypeScript environment (check tsconfig.json `lib` includes "dom").
// 5. Async/Await: Uses async/await with Promises for cleaner asynchronous code.
// 6. Transaction Completion: Waits for transaction `complete` to ensure data is written.
