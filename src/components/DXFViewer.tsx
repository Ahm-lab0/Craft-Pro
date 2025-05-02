// components/DXFViewer.tsx
"use client";
import React, { useEffect, useRef, useState } from "react"; // Added React and useState
import { Viewer } from "dxf-viewer"; // npm install dxf-viewer
import * as THREE from 'three'; // Import THREE explicitly
import { Skeleton } from "./ui/skeleton"; // Import Skeleton
import { Loader2, AlertCircle } from "lucide-react"; // Import icons

// Make THREE available globally for dxf-viewer
if (typeof window !== 'undefined' && !(window as any).THREE) {
    (window as any).THREE = THREE;
}

// Add type alias for FileSystemFileHandle if not globally available
declare global {
    interface FileSystemFileHandle {
        // Define necessary properties/methods if not already present
        // getFile(): Promise<File>;
        // queryPermission(options?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
        // requestPermission(options?: { mode?: 'read' | 'readwrite' }): Promise<PermissionState>;
        // name: string;
    }
}


export function DXFViewer({ fileHandle }: { fileHandle: FileSystemFileHandle | null }) { // Accept handle
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null); // State to hold the File object

  // Effect to load the File object from the handle
  useEffect(() => {
    setLoading(true);
    setError(null);
    setFile(null); // Clear previous file

    if (!fileHandle) {
      console.log("DXFViewer: No file handle provided.");
      setError("No file selected.");
      setLoading(false);
      return;
    }

    const loadFileFromHandle = async () => {
      try {
        // Verify permission (optional but recommended)
        if (typeof fileHandle.queryPermission === 'function' && await fileHandle.queryPermission({ mode: 'read' }) !== 'granted') {
          if (typeof fileHandle.requestPermission === 'function' && await fileHandle.requestPermission({ mode: 'read' }) !== 'granted') {
            throw new Error('Read permission for the file was denied.');
          }
        }
        const loadedFile = await fileHandle.getFile(); // Get File from handle
        setFile(loadedFile);
        console.log(`DXFViewer: File object loaded for ${fileHandle.name}`);
      } catch (loadError: any) {
        console.error("Error getting file from handle:", loadError);
        setError(`Error accessing file: ${loadError.message}`);
        setLoading(false); // Stop loading on error
      }
    };

    loadFileFromHandle();
  }, [fileHandle]); // Rerun when fileHandle changes

  // Effect to render the DXF when the File object is available
  useEffect(() => {
    if (!file || !containerRef.current || typeof window === 'undefined') {
      setLoading(false); // Ensure loading stops if file or container isn't ready
      return;
    }

    // Clear previous viewer content and set loading state for rendering
    const container = containerRef.current;
    container.innerHTML = ''; // Clear previous content
    setLoading(true); // Set loading true while FileReader runs
    setError(null);

    console.log(`DXFViewer: Reading file content for ${file.name}`);
    const reader = new FileReader();

    reader.onload = (e) => {
      const dxfContent = e.target?.result as string;
      if (dxfContent && container) {
        container.innerHTML = ''; // Clear any temporary messages
        try {
          new Viewer(dxfContent, container, {
            viewer: {
              backgroundColor: new THREE.Color(0xf0f0f0), // Example customization
             },
             scene:{
                 axes:{visible:true} // Example customization
             }
          });
          console.log("DXF Viewer initialized successfully for:", file.name);
          setError(null);
        } catch (initError: any) {
          console.error("Error initializing DXF Viewer:", initError);
          setError(`Error loading DXF preview: ${initError.message}`);
          if (container) {
             container.innerHTML = ''; // Clear potentially broken canvas/SVG
          }
        } finally {
            setLoading(false); // Stop loading after initialization attempt
        }
      } else {
         setError("Failed to read DXF file content from FileReader.");
         setLoading(false);
      }
    };

    reader.onerror = (e) => {
      console.error("Error reading DXF file:", e);
      setError("Error reading DXF file.");
      setLoading(false);
    };

    reader.readAsText(file); // Read file from state

    // Cleanup function for the renderer (if Viewer provided one)
    return () => {
       if (container) {
           // Viewer might have a destroy method, check its documentation
           // Example: if (viewerInstance && viewerInstance.destroy) viewerInstance.destroy();
           console.log("Cleaning up DXF Viewer container (content only).");
           while (container.firstChild) {
              container.removeChild(container.firstChild);
          }
       }
    };

  }, [file]); // Rerun this effect only when the file object changes

  return (
      <div
          ref={containerRef}
          style={{ width: "100%", height: 500, border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--muted))', overflow: 'hidden', position: 'relative' }}
          aria-label="DXF File Viewer"
          className="dxf-viewer-container"
      >
        {/* Loading Overlay */}
        {loading && (
             <div className="absolute inset-0 flex items-center justify-center bg-muted/80 z-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary mr-2" />
                <span className="text-muted-foreground">Loading DXF...</span>
             </div>
        )}
         {/* Error Overlay */}
        {error && !loading && (
             <div className="absolute inset-0 flex items-center justify-center bg-destructive/10 z-10 p-4 text-center">
                <AlertCircle className="h-6 w-6 text-destructive mr-2" />
                <span className="text-destructive font-medium">{error}</span>
             </div>
        )}
        {/* Canvas will be rendered here by the Viewer library */}
      </div>
  );
}

    