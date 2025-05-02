// components/FileViewer.tsx
"use client";
import React, { useEffect, useState } from 'react'; // Import React
import { FileManager } from '@/services/file-manager'; // Assuming this exists and works
import { PDFViewer } from './PDFViewer'; // Import the PDFViewer component
import { DXFViewer } from './DXFViewer'; // Import the DXFViewer component
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton'; // For loading state
import { Alert, AlertDescription, AlertTitle } from './ui/alert'; // For error state
import { AlertCircle, FileDown, Loader2 } from 'lucide-react'; // For error state and download icon

// Helper function to convert base64 data URI to ArrayBuffer (kept for localStorage fallback)
function dataUriToArrayBuffer(dataUri: string): ArrayBuffer | null {
  try {
    const byteString = atob(dataUri.split(',')[1]);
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
  const [file, setFile] = useState<File | null>(null); // Store the File object
  const [fileContent, setFileContent] = useState<ArrayBuffer | null>(null); // Keep ArrayBuffer for download fallback
  const [fileType, setFileType] = useState<string | null>(null); // Store file type
  const [fileName, setFileName] = useState<string | null>(null); // Store file name
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true; // Track mount status for async operations
    const loadFile = async () => {
      setError(null);
      setLoading(true);
      setFile(null);
      setFileContent(null);
      setFileType(null);
      setFileName(null);

      try {
        // --- Try File System Access API first ---
        if (typeof window !== 'undefined' && 'showOpenFilePicker' in window && FileManager.getFileReference) {
          const handle = await FileManager.getFileReference(projectId) as FileSystemFileHandle | null;
          if (handle && isMounted) {
             console.log(`File handle found for project ${projectId}, verifying permission...`);
            // Check and request permission IF NEEDED. Handle potential errors.
            if (await handle.queryPermission({ mode: 'read' }) !== 'granted') {
              if (await handle.requestPermission({ mode: 'read' }) !== 'granted') {
                throw new Error('Read permission for the file was denied.');
              }
            }
            const loadedFile = await handle.getFile();
            if (isMounted) {
                setFile(loadedFile); // Store the File object (needed for DXFViewer and PDFViewer)
                const determinedType = loadedFile.name.toLowerCase().endsWith('.dxf') ? 'dxf' : loadedFile.type;
                setFileType(determinedType);
                setFileName(loadedFile.name);
                // Load ArrayBuffer for potential download fallback
                const buffer = await loadedFile.arrayBuffer();
                setFileContent(buffer);
                console.log(`File loaded via File System Access API: ${loadedFile.name}, Type: ${determinedType}`);
                setLoading(false);
                return; // Exit if loaded successfully via API
            }
          } else {
             console.log(`No file handle found for project ${projectId} via API or FileManager not available.`);
          }
        } else {
             console.log("File System Access API not supported or FileManager not ready, checking fallback.");
        }

        // --- Fallback to localStorage ---
        if (isMounted) {
            const storedDataType = localStorage.getItem(`fallback_project_${projectId}_type`);
            const storedDataName = localStorage.getItem(`fallback_project_${projectId}_name`);
            const storedDataUri = localStorage.getItem(`fallback_project_${projectId}_data`);

            if (storedDataType && storedDataUri && storedDataName) {
                const buffer = dataUriToArrayBuffer(storedDataUri);
                if (buffer) {
                    const determinedType = storedDataName.toLowerCase().endsWith('.dxf') ? 'dxf' : storedDataType;
                    setFileType(determinedType);
                    setFileName(storedDataName);
                    setFileContent(buffer); // Set the buffer for PDFViewer (via conversion to Blob/File) or download
                    // Convert buffer back to File for PDFViewer/DXFViewer (if possible)
                    const blob = new Blob([buffer], { type: determinedType });
                    const fallbackFile = new File([blob], storedDataName, { type: determinedType });
                    setFile(fallbackFile); // Create a File object from the buffer
                    console.log(`File loaded via localStorage fallback: ${storedDataName}, Type: ${determinedType}`);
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
        <div className="border rounded-lg p-4 shadow-sm min-h-[300px] flex items-center justify-center bg-muted">
            <Loader2 className="h-6 w-6 animate-spin mr-3" />
            <span className="text-muted-foreground">Loading attached file...</span>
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

  if (!file) { // Primarily check if File object is available for viewers
      return (
          <div className="border rounded-lg p-4 shadow-sm text-center text-muted-foreground min-h-[100px] flex items-center justify-center">
              No file attached or loaded for this project.
          </div>
      );
  }

  const handleDownload = () => {
     // Prefer File object for accurate type, fallback to stored type/buffer
     if (file) {
         const url = URL.createObjectURL(file);
         const a = document.createElement('a');
         a.href = url;
         a.download = file.name;
         document.body.appendChild(a);
         a.click();
         document.body.removeChild(a);
         URL.revokeObjectURL(url);
     } else if (fileContent) { // Fallback if File object creation failed but buffer exists
         const blob = new Blob([fileContent], { type: fileType || 'application/octet-stream' });
         const url = URL.createObjectURL(blob);
         const a = document.createElement('a');
         a.href = url;
         a.download = fileName || `download_${projectId}`;
         document.body.appendChild(a);
         a.click();
         document.body.removeChild(a);
         URL.revokeObjectURL(url);
     } else {
         alert("No file data available to download.");
     }
  }

  // Determine which viewer to render based on File object
  const renderViewer = () => {
      if (fileType === 'application/pdf') {
        return <PDFViewer file={file} />; // Pass File object
      } else if (fileType === 'dxf') {
          return <DXFViewer file={file} />; // Pass File object
      } else {
         // Fallback for other types
        return (
            <div className="text-center p-4 bg-secondary rounded-md min-h-[200px] flex flex-col items-center justify-center">
                <p className="text-sm text-muted-foreground mb-3">Preview not available for this file type ({fileType || 'unknown'}).</p>
                <Button onClick={handleDownload} variant="outline" size="sm">
                    <FileDown className="mr-2 h-4 w-4"/>
                    Download File
                </Button>
            </div>
        );
      }
  };

  return (
    <div className="border rounded-lg p-4 shadow-sm space-y-3 bg-card text-card-foreground">
      <h4 className="text-md font-semibold">Attached File: {fileName || file.name || 'Unknown File'}</h4>
      {renderViewer()}
    </div>
  );
}
