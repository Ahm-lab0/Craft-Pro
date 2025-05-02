// components/DXFViewer.tsx
"use client";
import { useEffect, useRef } from "react";
import { Viewer } from "dxf-viewer"; // npm install dxf-viewer
import * as THREE from 'three'; // Import THREE explicitly

// Make THREE available globally for dxf-viewer
if (typeof window !== 'undefined' && !(window as any).THREE) {
    (window as any).THREE = THREE;
}


export function DXFViewer({ file }: { file: File | null }) { // Allow file to be null initially
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Guard clauses
    if (!file || !containerRef.current || typeof window === 'undefined') {
      if (containerRef.current) {
        containerRef.current.innerHTML = '<p class="text-muted-foreground p-4 text-center">No DXF file loaded or viewer cannot initialize.</p>'; // Clear previous or show message
      }
      return;
    }

    // Clear previous viewer content and show loading
    const container = containerRef.current;
    container.innerHTML = '<p class="text-muted-foreground p-4 text-center">Loading DXF...</p>'; // Loading indicator

    const reader = new FileReader();

    reader.onload = (e) => {
      const dxfContent = e.target?.result as string;
      if (dxfContent && container) {
         container.innerHTML = ''; // Clear loading message
        try {
            // Set font explicitly if needed, otherwise viewer might default or require setup
            // Viewer.Setup({ fonts: ['path/to/your/font.ttf'] });
            new Viewer(dxfContent, container, {
                viewer: {
                    backgroundColor: new THREE.Color(0xf0f0f0), // Example: Set background color
                 },
                 scene:{
                     axes:{visible:true} // Example: Show axes
                 }
            });
            console.log("DXF Viewer initialized successfully.");
        } catch (error) {
            console.error("Error initializing DXF Viewer:", error);
            if (container) {
                container.innerHTML = '<p class="text-destructive p-4 text-center">Error loading DXF preview.</p>';
            }
        }
      } else {
         console.error("Failed to read DXF file content from FileReader.");
         if (container) {
             container.innerHTML = '<p class="text-destructive p-4 text-center">Failed to read DXF file.</p>';
         }
      }
    };

     reader.onerror = (e) => {
        console.error("Error reading DXF file:", e);
        if (container) {
            container.innerHTML = '<p class="text-destructive p-4 text-center">Error reading DXF file.</p>';
        }
    };

    reader.readAsText(file);

     // Cleanup function
     return () => {
         console.log("Cleaning up DXF Viewer container on file change or unmount.");
         if (container) {
            // Attempt to remove the viewer if it has a dispose method or similar
            // (Check dxf-viewer documentation for cleanup)
             while (container.firstChild) {
                container.removeChild(container.firstChild);
            }
         }
     };
  }, [file]); // Rerun effect when file changes

  // Added styling for consistency with PDFViewer
  return <div
            ref={containerRef}
            style={{ width: "100%", height: 500, border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--muted))', overflow: 'hidden' }}
            aria-label="DXF File Viewer"
            className="dxf-viewer-container" // Add a class if needed
        />;
}
