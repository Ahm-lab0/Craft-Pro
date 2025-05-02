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
// declare global {
//     interface FileSystemFileHandle {
//         // Define necessary properties/methods if not already present
//     }
// }


export function DXFViewer({ fileHandle }: { fileHandle: FileSystemFileHandle | null }) { // Accept handle
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Guard clauses
    if (!fileHandle || !containerRef.current || typeof window === 'undefined') {
      if (containerRef.current) {
        containerRef.current.innerHTML = '<p class="text-muted-foreground p-4 text-center">No DXF file handle provided or viewer cannot initialize.</p>';
      }
      setLoading(false);
      setError(fileHandle ? null : "No file selected.");
      return;
    }

    // Clear previous viewer content and show loading
    const container = containerRef.current;
    container.innerHTML = ''; // Clear previous content before loading skeleton
    setLoading(true);
    setError(null);

    const loadAndRender = async () => {
        try {
            // Verify permission (optional but recommended)
            if (await fileHandle.queryPermission({ mode: 'read' }) !== 'granted') {
              if (await fileHandle.requestPermission({ mode: 'read' }) !== 'granted') {
                throw new Error('Read permission for the file was denied.');
              }
            }

            const file = await fileHandle.getFile(); // Get File from handle
            const reader = new FileReader();

            reader.onload = (e) => {
              const dxfContent = e.target?.result as string;
              if (dxfContent && container) {
                container.innerHTML = ''; // Clear loading message/skeleton
                try {
                    new Viewer(dxfContent, container, {
                        viewer: {
                            backgroundColor: new THREE.Color(0xf0f0f0),
                         },
                         scene:{
                             axes:{visible:true}
                         }
                    });
                    console.log("DXF Viewer initialized successfully for:", file.name);
                    setLoading(false);
                } catch (initError: any) {
                    console.error("Error initializing DXF Viewer:", initError);
                    setError(`Error loading DXF preview: ${initError.message}`);
                    if (container) {
                         container.innerHTML = ''; // Clear skeleton on error too
                    }
                    setLoading(false);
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

            reader.readAsText(file); // Read file from handle

        } catch (loadError: any) {
            console.error("Error getting file from handle:", loadError);
            setError(`Error accessing file: ${loadError.message}`);
            setLoading(false);
        }
    };

    loadAndRender();

     // Cleanup function
     return () => {
         console.log("Cleaning up DXF Viewer container.");
         if (container) {
             while (container.firstChild) {
                container.removeChild(container.firstChild);
            }
         }
     };
  }, [fileHandle]); // Rerun effect when fileHandle changes

  return (
      <div
          ref={containerRef}
          style={{ width: "100%", height: 500, border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--muted))', overflow: 'hidden', position: 'relative' }} // Added position relative for overlay
          aria-label="DXF File Viewer"
          className="dxf-viewer-container"
      >
        {/* Loading Skeleton Overlay */}
        {loading && (
             <div className="absolute inset-0 flex items-center justify-center bg-muted/80 z-10">
                <Loader2 className="h-8 w-8 animate-spin text-primary mr-2" />
                <span className="text-muted-foreground">Loading DXF...</span>
             </div>
        )}
         {/* Error Overlay */}
        {error && !loading && (
             <div className="absolute inset-0 flex items-center justify-center bg-destructive/10 z-10 p-4">
                <AlertCircle className="h-6 w-6 text-destructive mr-2" />
                <span className="text-destructive font-medium">{error}</span>
             </div>
        )}
        {/* Canvas will be rendered here by the Viewer library */}
      </div>
  );
}