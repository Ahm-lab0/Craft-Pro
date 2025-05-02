// components/FileViewer.tsx
"use client";
import React, { useEffect, useState } from 'react'; // Import React, useState, useEffect
import { useFileMetadata } from '@/hooks/useFileMetadata'; // Corrected import path
import type { FileMetadata } from '@/types/file-metadata'; // Import type
import { DXFViewer } from './DXFViewer';
import { PDFViewer } from './PDFViewer';
import { Button } from './ui/button'; // Import ShadCN Button
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"; // Import ShadCN Select
import { Skeleton } from './ui/skeleton'; // Import Skeleton
import { Alert, AlertDescription, AlertTitle } from './ui/alert'; // Import Alert
import { AlertCircle, FilePlus, UploadCloud, History, Loader2 } from 'lucide-react'; // Import icons
import { db, AppDB } from '@/lib/db'; // Import db and AppDB type
import { useToast } from '@/hooks/use-toast'; // Import useToast

// Add type alias for FileSystemFileHandle if needed
// declare global {
//     interface FileSystemFileHandle { }
// }


export function FileViewer({ projectId }: { projectId: string }) {
  const { metadata, addFile, updateFileVersion, loading: loadingMetadata, error: metadataError } = useFileMetadata(projectId);
  const [selectedFileMeta, setSelectedFileMeta] = useState<FileMetadata | null>(null);
  const [selectedVersionKey, setSelectedVersionKey] = useState<string | null>(null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [isLoadingHandle, setIsLoadingHandle] = useState(false);
  const [handleError, setHandleError] = useState<string | null>(null);
  const { toast } = useToast();


  // Effect to load the handle when selectedFileMeta or selectedVersionKey changes
  useEffect(() => {
    const loadFileHandle = async () => {
      if (!selectedFileMeta || !selectedVersionKey) {
        setFileHandle(null); // Clear handle if no version selected
        return;
      }

      setIsLoadingHandle(true);
      setHandleError(null);
      setFileHandle(null); // Clear previous handle

      try {
        const localDb = db as AppDB; // Cast db instance
        if (!localDb.isOpen()) {
            await localDb.open(); // Ensure DB is open
        }
        const handleRecord = await localDb.fileHandles.get(selectedVersionKey);
        if (!handleRecord || !handleRecord.handle) {
          // Handle might not be stored, or record doesn't exist
          // Try to get the initial handle if version 1 is selected and metadata exists
          if (selectedFileMeta.versions[0]?.storageKey === selectedVersionKey) {
               console.warn("Handle not found in IndexedDB for key", selectedVersionKey, " - this might happen if handle storage isn't implemented or failed.");
               // Attempt recovery? Prompt user to re-select?
               // For now, set error.
               throw new Error('File handle not found in local storage. Please re-import the file.');
          } else {
            throw new Error(`File handle for version key ${selectedVersionKey} not found.`);
          }
        }

         // Check and request permission if needed
         const handle = handleRecord.handle as FileSystemFileHandle;
         if (await handle.queryPermission({ mode: 'read' }) !== 'granted') {
              if (await handle.requestPermission({ mode: 'read' }) !== 'granted') {
                throw new Error('Read permission for the file was denied.');
              }
         }

        setFileHandle(handle); // Set the retrieved handle
      } catch (e: any) {
        console.error("Error loading file handle:", e);
        setHandleError(`Failed to load file version: ${e.message}`);
         toast({ title: "Error Loading File", description: `Could not load file handle: ${e.message}`, variant: "destructive" });
      } finally {
        setIsLoadingHandle(false);
      }
    };

    loadFileHandle();
  }, [selectedFileMeta, selectedVersionKey]); // Re-run when selection changes

  // Effect to auto-select the latest version when a file is selected
   useEffect(() => {
    if (selectedFileMeta && selectedFileMeta.versions.length > 0) {
      // Find the latest version (or currentVersion if available)
      const latestVersion = selectedFileMeta.versions.find(v => v.version === selectedFileMeta.currentVersion) ||
                            selectedFileMeta.versions[selectedFileMeta.versions.length - 1];
      setSelectedVersionKey(latestVersion.storageKey);
    } else {
      setSelectedVersionKey(null); // Clear if no file selected or no versions
       setFileHandle(null); // Clear handle if no file selected
    }
   }, [selectedFileMeta]); // Re-run only when the selected file metadata changes

  const handleFileAdd = async () => {
    try {
       if (!window.showOpenFilePicker) {
         toast({ title: "Browser Not Supported", description: "File System Access API is required.", variant: "destructive"});
         return;
       }
      const [handle] = await window.showOpenFilePicker({
        types: [
          { description: 'DXF Files', accept: { 'application/dxf': ['.dxf'], 'image/vnd.dxf': ['.dxf'] } },
          { description: 'PDF Files', accept: { 'application/pdf': ['.pdf'] } }
        ],
         multiple: false,
      });
      await addFile(handle); // Use the hook function
       toast({ title: "File Added", description: `Metadata for ${handle.name} created.` });
    } catch (err: any) {
        if (err.name !== 'AbortError') { // Don't show error if user cancelled
            console.error('Error adding file:', err);
            toast({ title: "Error Adding File", description: err.message || "Could not add file.", variant: "destructive" });
        }
    }
  };

  const handleUpdateVersion = async () => {
    if (!selectedFileMeta) return;
    try {
       if (!window.showOpenFilePicker) {
         toast({ title: "Browser Not Supported", description: "File System Access API is required.", variant: "destructive"});
         return;
       }
      const [handle] = await window.showOpenFilePicker({
        types: [ // Restrict to the same type as the original file if possible
            selectedFileMeta.type === 'dxf'
                ? { description: 'DXF Files', accept: { 'application/dxf': ['.dxf'], 'image/vnd.dxf': ['.dxf'] } }
                : { description: 'PDF Files', accept: { 'application/pdf': ['.pdf'] } }
        ],
         multiple: false,
      });
      await updateFileVersion(selectedFileMeta.id, handle); // Use the hook function
      toast({ title: "Version Updated", description: `New version added for ${handle.name}.` });
      // State will update via the hook's effect triggering a reload
    } catch (err: any) {
       if (err.name !== 'AbortError') {
         console.error('Error updating file version:', err);
         toast({ title: "Error Updating Version", description: err.message || "Could not update file version.", variant: "destructive" });
       }
    }
  };

  const renderViewer = () => {
    if (isLoadingHandle) {
       return <div className="flex items-center justify-center p-4 min-h-[200px]"><Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading file version...</div>;
    }
    if (handleError) {
       return <Alert variant="destructive"><AlertCircle className="h-4 w-4"/><AlertTitle>Load Error</AlertTitle><AlertDescription>{handleError}</AlertDescription></Alert>;
    }
     if (!fileHandle) {
        return <div className="text-center p-4 text-muted-foreground">Select a file and version to view.</div>;
    }
    if (!selectedFileMeta) return null; // Should not happen if fileHandle exists

    if (selectedFileMeta.type === 'dxf') {
      return <DXFViewer fileHandle={fileHandle} />;
    } else if (selectedFileMeta.type === 'pdf') {
      return <PDFViewer fileHandle={fileHandle} />;
    } else {
       return <Alert variant="warning"><AlertTitle>Unsupported File Type</AlertTitle><AlertDescription>Cannot preview this file type.</AlertDescription></Alert>;
    }
  };


  return (
    <div className="space-y-4">
      {/* Action Button */}
      <Button onClick={handleFileAdd} variant="outline">
        <FilePlus className="mr-2 h-4 w-4" /> Add Project File
      </Button>

       {/* Error Loading Metadata */}
       {metadataError && (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Error Loading File List</AlertTitle>
                <AlertDescription>{metadataError.message || "Could not load file metadata."}</AlertDescription>
            </Alert>
       )}

      {/* File List and Viewer Layout */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* File List Sidebar */}
        <div className="col-span-1 border rounded-lg p-2 h-fit shadow-sm bg-card">
          <h3 className="font-semibold mb-2 text-sm px-1 text-card-foreground">Project Files</h3>
          {loadingMetadata ? (
              <div className="space-y-1">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
          ) : metadata.length === 0 && !metadataError ? (
               <p className="text-xs text-muted-foreground px-1 text-center py-2">No files added yet.</p>
          ) : (
              <ul className="space-y-1 max-h-96 overflow-y-auto">
                {metadata.map(file => (
                  <li key={file.id}>
                    <Button
                      variant={selectedFileMeta?.id === file.id ? "secondary" : "ghost"}
                      size="sm"
                      onClick={() => setSelectedFileMeta(file)}
                      className="w-full justify-start text-left h-auto py-1.5 px-2 whitespace-normal"
                      title={file.name}
                    >
                      <span className="truncate flex-1">{file.name}</span>
                      <Badge variant="outline" className="ml-2 text-xs">v{file.currentVersion}</Badge>
                    </Button>
                  </li>
                ))}
              </ul>
          )}
        </div>

        {/* Viewer Area */}
        <div className="md:col-span-3 border rounded-lg shadow-sm bg-card p-4 min-h-[400px]">
          {selectedFileMeta ? (
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b pb-3 mb-3">
                 <h2 className="text-lg font-semibold truncate text-card-foreground" title={selectedFileMeta.name}>{selectedFileMeta.name}</h2>
                <div className="flex items-center gap-2 flex-wrap">
                    {/* Version Selector */}
                    {selectedFileMeta.versions.length > 1 && (
                        <Select
                            value={selectedVersionKey ?? ""}
                            onValueChange={setSelectedVersionKey}
                            disabled={isLoadingHandle}
                        >
                            <SelectTrigger className="w-[200px] h-9 text-xs">
                                <SelectValue placeholder="Select Version" />
                            </SelectTrigger>
                            <SelectContent>
                            {[...selectedFileMeta.versions].reverse().map(v => ( // Show newest first
                                <SelectItem key={v.version} value={v.storageKey} className="text-xs">
                                Version {v.version} <span className="text-muted-foreground ml-2">({v.createdAt.toLocaleDateString()})</span>
                                </SelectItem>
                            ))}
                            </SelectContent>
                        </Select>
                    )}
                   {selectedFileMeta.versions.length <= 1 && (
                       <Badge variant="secondary">Version {selectedFileMeta.currentVersion}</Badge>
                   )}
                  {/* Update Version Button */}
                  <Button onClick={handleUpdateVersion} size="sm" variant="outline" className="h-9">
                     <UploadCloud className="mr-1.5 h-4 w-4" /> Update Version
                  </Button>
                </div>
              </div>

              {/* Render the appropriate viewer */}
              {renderViewer()}

            </div>
          ) : (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                 <History className="h-10 w-10 mb-2" />
                 <p>Select a file from the list to view.</p>
              </div>
          )}
        </div>
      </div>
    </div>
  );
}