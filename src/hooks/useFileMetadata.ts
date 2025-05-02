// hooks/useFileMetadata.ts
import { useEffect, useState } from 'react';
import { FileMetadata, FileVersion } from '@/types/file-metadata'; // Corrected import path
import { db, AppDB } from '@/lib/db'; // Corrected import path for db and AppDB type
import type { FileSystemFileHandle } from 'native-file-system-adapter'; // Import type if not globally available

// Helper function to check if the DB is ready
async function ensureDbReady() {
  if (!db.isOpen()) {
    console.log("Opening IndexedDB...");
    await db.open();
    console.log("IndexedDB opened successfully.");
  }
  return db as AppDB; // Cast to AppDB type after ensuring it's open
}


export function useFileMetadata(projectId: string) {
  const [metadata, setMetadata] = useState<FileMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Add new file with versioning
  const addFile = async (fileHandle: FileSystemFileHandle) => {
    setError(null);
    if (!projectId) {
        setError(new Error("Project ID is required to add a file."));
        return;
    }
    try {
      const localDb = await ensureDbReady(); // Ensure DB is open and get typed instance
      const file = await fileHandle.getFile(); // Get the file object from the handle

      // Basic check for existing file name within the project
       const existingFile = await localDb.files
         .where({ projectId: projectId, name: file.name })
         .first();

       if (existingFile) {
          console.warn(`File with name "${file.name}" already exists in project ${projectId}. Consider updating version or renaming.`);
          // Optionally, you could throw an error or trigger an update here instead
          // For now, we'll proceed to add it, but a real app might need stricter handling
          // throw new Error(`File with name "${file.name}" already exists.`);
       }


      const newMetadata: FileMetadata = {
        id: crypto.randomUUID(), // Use standard crypto API
        name: file.name,
        type: file.name.toLowerCase().endsWith('.dxf') ? 'dxf' : (file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'unknown'), // Infer type, add fallback
        projectId,
        versions: [{
          version: 1,
          createdAt: new Date(),
          modifiedBy: 'user', // TODO: Replace with actual user ID from auth context
          storageKey: `${crypto.randomUUID()}_${file.name}_v1` // More robust storage key
        }],
        currentVersion: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
        size: file.size
      };

      // Ensure FileHandleTable type usage is correct if you store handles
      // Note: Direct storage of handles in Dexie is problematic. FileManager approach is better.
      // This assumes FileManager handles storage and we only store metadata here.
      await localDb.files.add(newMetadata);
      // If you ARE storing handles in Dexie (requires custom serialization or wrapper):
      // await localDb.fileHandles.add({ id: newMetadata.versions[0].storageKey, version: 1, handle: fileHandle });

      console.log(`Metadata added for file: ${newMetadata.name} (ID: ${newMetadata.id})`);
      setMetadata(prev => [...prev, newMetadata]); // Update local state
    } catch (e: any) {
       console.error("Error adding file metadata:", e);
       setError(e);
       // Consider rolling back or specific error handling
    }
  };

  // Update file version
  const updateFileVersion = async (fileId: string, newHandle: FileSystemFileHandle) => {
     setError(null);
     if (!fileId) {
        setError(new Error("File ID is required to update version."));
        return;
    }
     try {
        const localDb = await ensureDbReady();
        const metadataToUpdate = await localDb.files.get(fileId);

        if (!metadataToUpdate) {
            throw new Error(`File metadata not found for ID: ${fileId}`);
        }

        const file = await newHandle.getFile();

        const newVersionNumber = metadataToUpdate.currentVersion + 1;
        const newVersion: FileVersion = {
            version: newVersionNumber,
            createdAt: new Date(),
            modifiedBy: 'user', // TODO: Replace with actual user ID
            storageKey: `${crypto.randomUUID()}_${file.name}_v${newVersionNumber}` // New storage key for new version
        };

        // Create the updated metadata object
        const updatedMetadata: FileMetadata = {
            ...metadataToUpdate,
            name: file.name, // Update name in case it changed
            type: file.name.toLowerCase().endsWith('.dxf') ? 'dxf' : (file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'unknown'), // Update type
            currentVersion: newVersion.version,
            updatedAt: new Date(),
            size: file.size,
            versions: [...metadataToUpdate.versions, newVersion] // Add the new version
        };

        // Update metadata and add handle reference (if storing handles in Dexie)
         await localDb.files.update(fileId, updatedMetadata);
         // If storing handles in Dexie:
         // await localDb.fileHandles.add({ id: newVersion.storageKey, version: newVersion.version, handle: newHandle });

         console.log(`File version updated for: ${updatedMetadata.name} (ID: ${fileId}), New version: ${newVersionNumber}`);
         setMetadata(prev =>
            prev.map(m => m.id === fileId ? updatedMetadata : m) // Update state
         );
    } catch (e: any) {
         console.error(`Error updating file version for ID ${fileId}:`, e);
         setError(e);
    }
  };

  // Load metadata for project
  useEffect(() => {
    let isMounted = true; // Prevent state updates on unmounted component
    const loadMetadata = async () => {
      if (!projectId) {
         console.log("No projectId provided, skipping metadata load.");
         setMetadata([]); // Clear metadata if no project ID
         setLoading(false);
         return;
      }
      setLoading(true);
      setError(null);
      try {
         const localDb = await ensureDbReady();
         console.log(`Loading metadata for projectId: ${projectId}`);
         const files = await localDb.files
          .where('projectId')
          .equals(projectId)
          .toArray();

         if (isMounted) {
            console.log(`Loaded ${files.length} metadata entries.`);
            setMetadata(files);
         }
      } catch (e: any) {
          console.error(`Error loading metadata for projectId ${projectId}:`, e);
          if (isMounted) {
            setError(e);
            setMetadata([]); // Clear metadata on error
          }
      } finally {
          if (isMounted) {
            setLoading(false);
          }
      }
    };

    loadMetadata();

    return () => { isMounted = false }; // Cleanup function

  }, [projectId]); // Rerun effect when projectId changes

  return { metadata, addFile, updateFileVersion, loading, error };
}
