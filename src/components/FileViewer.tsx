// components/FileViewer.tsx
"use client";
import React, { useEffect, useState } from 'react'; // Import React
import { FileManager } from '@/services/file-manager';
import { PDFViewer } from './PDFViewer'; // Import the new PDFViewer component
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton'; // For loading state
import { Alert, AlertDescription, AlertTitle } from './ui/alert'; // For error state
import { AlertCircle } from 'lucide-react'; // For error state

// Helper function to convert base64 data URI to ArrayBuffer
function dataUriToArrayBuffer(dataUri: string): ArrayBuffer | null {
  try {
    const byteString = atob(dataUri.split(',')[1]);
    const mimeString = dataUri.split(',')[0].split(':')[1].split(';')[0]; // Not used here, but useful context
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    return ab;
  } catch (error) {
    console.error("Error converting data URI to ArrayBuffer:", error);
    return null;
  }
}


export function FileViewer({ projectId }: { projectId: string }) {
  const [fileContent, setFileContent] = useState<ArrayBuffer | null>(null);
  const [fileType, setFileType] = useState<string | null>(null); // Store file type
  const [fileName, setFileName] = useState<string | null>(null); // Store file name
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true; // Track mount status for async operations
    const loadFile = async () => {
      setError(null);
      setLoading(true);
      setFileContent(null);
      setFileType(null);
      setFileName(null);

      try {
        // --- Try File System Access API first ---
        if (typeof window !== 'undefined' && 'showOpenFilePicker' in window) {
          // Use type assertion carefully, check for null explicitly
          const handle = await FileManager.getFileReference(projectId) as FileSystemFileHandle | null;
          if (handle && isMounted) {
            if (await handle.queryPermission({ mode: 'read' }) !== 'granted') {
              if (await handle.requestPermission({ mode: 'read' }) !== 'granted') {
                throw new Error('Read permission for the file was denied.');
              }
            }
            const file = await handle.getFile();
            if (isMounted) {
                setFileType(file.type);
                setFileName(file.name);
                setFileContent(await file.arrayBuffer());
                console.log(`File loaded via File System Access API: ${file.name}`);
                setLoading(false);
                return; // Exit if loaded successfully via API
            }
          } else {
             console.log(`No file handle found for project ${projectId} via API.`);
          }
        } else {
             console.log("File System Access API not supported, checking fallback.");
        }

        // --- Fallback to localStorage ---
        if (isMounted) {
            const storedDataType = localStorage.getItem(`fallback_project_${projectId}_type`);
            const storedDataName = localStorage.getItem(`fallback_project_${projectId}_name`);
            const storedDataUri = localStorage.getItem(`fallback_project_${projectId}_data`);

            if (storedDataType && storedDataUri && storedDataName) {
                const buffer = dataUriToArrayBuffer(storedDataUri);
                if (buffer) {
                    setFileType(storedDataType);
                    setFileName(storedDataName);
                    setFileContent(buffer);
                    console.log(`File loaded via localStorage fallback: ${storedDataName}`);
                } else {
                     throw new Error("Failed to convert stored data URI to buffer.");
                }
            } else {
                console.log(`No file data found for project ${projectId} in localStorage.`);
                // No file found either way
            }
        }

      } catch (err: any) {
         if (isMounted) {
            console.error("Error loading file:", err);
            setError(`Failed to load file: ${err.message}`);
         }
      } finally {
          if (isMounted) {
            setLoading(false);
          }
      }
    };

    if (projectId) {
      loadFile();
    } else {
      setError("Project ID is missing.");
      setLoading(false);
    }

    return () => { isMounted = false; } // Cleanup function for async operations

  }, [projectId]); // Rerun when projectId changes

  if (loading) {
      return (
        <div className="border rounded-lg p-4 shadow-sm">
            <Skeleton className="h-6 w-1/4 mb-3" /> {/* Title Skeleton */}
            <Skeleton className="h-48 w-full" /> {/* Content Placeholder */}
        </div>
      );
  }

  if (error) {
      return (
          <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error Loading File</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
          </Alert>
      );
  }

  if (!fileContent || !fileType) {
      return (
          <div className="border rounded-lg p-4 shadow-sm text-center text-muted-foreground">
              No file attached or loaded for this project.
          </div>
      );
  }

  return (
    <div className="border rounded-lg p-4 shadow-sm space-y-3">
      <h4 className="text-md font-semibold">Attached File: {fileName || 'Unknown File'}</h4>
      {fileType === 'application/pdf' ? (
        // Use the dedicated PDFViewer component
        <PDFViewer file={fileContent} />
      ) : (
        <div className="text-center p-4 bg-secondary rounded-md">
            <p className="text-sm text-muted-foreground mb-2">Preview not available for file type ({fileType}).</p>
            <Button asChild variant="outline">
                <a
                    href={URL.createObjectURL(new Blob([fileContent], { type: fileType }))}
                    download={fileName || `download_${projectId}`} // Use original filename if available
                >
                    Download File
                </a>
            </Button>
        </div>
      )}
    </div>
  );
}
