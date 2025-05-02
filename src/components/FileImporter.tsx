// components/FileImporter.tsx
"use client";
import { FileManager } from '@/services/file-manager';
import { FileViewer } from './FileViewer'; // Import FileViewer to display after import
import { Button } from './ui/button'; // Assuming ShadCN Button
import { Upload } from 'lucide-react'; // Icon

export function FileImporter({ projectId }: { projectId: string }) {
  const importFile = async () => {
    // Check for File System Access API support
    if (!window.showOpenFilePicker) {
      alert('File System Access API is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    try {
      const [handle] = await window.showOpenFilePicker({
        types: [{
          description: 'Project Files',
          accept: {
            'application/pdf': ['.pdf'],
            'application/acad': ['.dwg'], // Note: MIME type for DWG can vary
            'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'] // Allow common image types
          }
        }],
         multiple: false, // Only allow selecting one file
      });

      await FileManager.saveFileReference(projectId, handle);
      alert(`File "${handle.name}" reference saved successfully!`);
      // Optionally trigger a refresh or state update to show the FileViewer immediately
    } catch (err: any) {
       // Handle user cancellation gracefully
      if (err.name === 'AbortError') {
         console.log('User cancelled file selection.');
      } else {
         console.error('File import failed:', err);
         alert(`Failed to import file: ${err.message}`);
      }
    }
  };

  return (
    <div className="space-y-4">
      <Button
        onClick={importFile}
        variant="outline" // Use ShadCN button variant
      >
        <Upload className="mr-2 h-4 w-4" /> Import Project File
      </Button>
       {/* Optionally display the viewer here after import, needs state management */}
       {/* <FileViewer projectId={projectId} /> */}
    </div>
  );
}
