// components/FileImporter.tsx
"use client";
import React, { useState } from 'react'; // Import React and useState
import { FileManager } from '@/services/file-manager';
import { FileViewer } from './FileViewer'; // Import FileViewer to display after import
import { Button } from './ui/button'; // Assuming ShadCN Button
import { Upload } from 'lucide-react'; // Icon
import { Input } from './ui/input'; // Import Input for fallback
import { Label } from './ui/label'; // Import Label for fallback

export function FileImporter({ projectId }: { projectId: string }) {
  const [supportsApi, setSupportsApi] = useState(false); // State to track API support
  const [triggerViewerUpdate, setTriggerViewerUpdate] = useState(0); // State to force FileViewer refresh

  // Check for API support on component mount (client-side only)
  React.useEffect(() => {
    setSupportsApi(typeof window !== 'undefined' && 'showOpenFilePicker' in window);
  }, []);

  // Original import function using File System Access API
  const importFileWithApi = async () => {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{
          description: 'Project Files',
          accept: {
            'application/pdf': ['.pdf'],
            // Add other relevant types
            'application/acad': ['.dwg'],
            'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp']
          }
        }],
         multiple: false,
      });

      await FileManager.saveFileReference(projectId, handle);
      alert(`File "${handle.name}" reference saved successfully!`);
      setTriggerViewerUpdate(prev => prev + 1); // Trigger FileViewer refresh
    } catch (err: any) {
      if (err.name === 'AbortError') {
         console.log('User cancelled file selection.');
      } else {
         console.error('File import failed:', err);
         alert(`Failed to import file: ${err.message}`);
      }
    }
  };

  // Fallback import function using standard input
  const fallbackImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // --- Option 1: Save reference to IndexedDB (if needed for offline access) ---
    // This requires storing the File object itself or its ArrayBuffer in IndexedDB,
    // which FileManager currently doesn't do. Modifying FileManager is complex.

    // --- Option 2: Store in localStorage (Simple, but limited size and potentially insecure) ---
    // Warning: Storing large files or sensitive data in localStorage is not recommended.
    // Converting ArrayBuffer directly to string loses data. Use base64 instead.
    try {
        const reader = new FileReader();
        reader.onload = (event) => {
            if (event.target?.result && typeof event.target.result === 'string') {
                 // Store base64 representation along with file type and name
                 localStorage.setItem(`fallback_project_${projectId}_type`, file.type);
                 localStorage.setItem(`fallback_project_${projectId}_name`, file.name);
                 localStorage.setItem(`fallback_project_${projectId}_data`, event.target.result);
                 console.log(`File "${file.name}" stored in localStorage (fallback).`);
                 alert(`File "${file.name}" stored locally (fallback).`);
                 setTriggerViewerUpdate(prev => prev + 1); // Trigger FileViewer refresh
            } else {
                 throw new Error("Failed to read file as data URL.");
            }
        };
         reader.onerror = (error) => {
            throw error; // Throw error to be caught below
        };
        reader.readAsDataURL(file); // Read as base64 data URL
    } catch (err: any) {
        console.error('Fallback file import failed:', err);
        alert(`Failed to import file using fallback: ${err.message}`);
    }

    // Clear the input value so the same file can be selected again if needed
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {supportsApi ? (
         // Render button for modern browsers
         <Button
           onClick={importFileWithApi}
           variant="outline" // Use ShadCN button variant
         >
           <Upload className="mr-2 h-4 w-4" /> Import Project File
         </Button>
      ) : (
         // Render fallback input for older browsers
         <div className="space-y-2">
            <Label htmlFor={`fallback-import-${projectId}`}>Import Project File (Fallback)</Label>
            <Input
             id={`fallback-import-${projectId}`}
             type="file"
             accept=".pdf,.dwg,.png,.jpg,.jpeg,.gif,.webp" // Match accepted types
             onChange={fallbackImport}
             className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border file:border-input file:bg-background file:text-sm file:font-medium hover:file:bg-accent hover:file:text-accent-foreground"
            />
            <p className="text-xs text-muted-foreground">
             Your browser doesn't fully support modern file access. File will be stored locally.
            </p>
         </div>
      )}
       {/* Display the viewer, passing the key to force re-render */}
       {/* FileViewer needs modification to handle the fallback storage */}
       <FileViewer projectId={projectId} key={triggerViewerUpdate} />
    </div>
  );
}
