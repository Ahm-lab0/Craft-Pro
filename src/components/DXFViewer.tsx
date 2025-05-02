// components/DXFViewer.tsx
"use client";

import React, { useRef, useEffect } from 'react';
import { Viewer } from 'dxf-viewer'; // Import the viewer
import * as THREE from 'three'; // Import THREE explicitly

interface DXFViewerProps {
  file: File | null; // Accept File object or null
  // Remove fileContent as we'll read the File object directly
  // fileContent?: ArrayBuffer | null;
}

export function DXFViewer({ file }: DXFViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Ensure window and THREE are available (client-side only)
    if (typeof window === 'undefined') {
      console.error("Not in browser environment.");
      return;
    }
     if (!THREE) {
       console.error("THREE.js not loaded.");
       return;
    }

     // DXF Viewer needs the window.THREE object to be set
     // Assign if not already present
     if (!(window as any).THREE) {
        (window as any).THREE = THREE;
     }

    if (!containerRef.current) {
        console.log("DXF Viewer: Container ref not ready.");
        return;
    }

    // Clear previous viewer instance if container has children
    const container = containerRef.current;
     while (container.firstChild) {
        container.removeChild(container.firstChild);
    }
     // Add a loading indicator
     container.innerText = "Loading DXF preview...";
     container.style.textAlign = "center";
     container.style.padding = "20px";


    // Function to initialize the viewer
    const initializeViewer = (dxfText: string) => {
        if (container) {
           container.innerText = ""; // Clear loading message
           container.style.textAlign = "initial";
           container.style.padding = "0";
           try {
                console.log("Initializing DXF Viewer...");
                // Set font explicitly if needed, otherwise viewer might default or require setup
                // Viewer.Setup({ fonts: ['path/to/your/font.ttf'] });
                new Viewer(dxfText, container, {
                    viewer: {
                        backgroundColor: new THREE.Color(0xf0f0f0), // Example: Set background color
                     },
                     scene:{
                         axes:{visible:true} // Example: Show axes
                     }
                });
                console.log("DXF Viewer initialized.");
           } catch (error) {
                console.error("Error initializing DXF Viewer:", error);
                // Optionally display an error message in the container
                container.innerText = "Error loading DXF preview.";
                container.style.textAlign = "center";
                container.style.padding = "20px";
           }
        }
    };

    // Use the File object
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dxfContent = e.target?.result as string;
        if (dxfContent) {
          initializeViewer(dxfContent);
        } else {
            console.error("Failed to read DXF file content.");
             if (container) container.innerText = "Failed to read DXF file.";
        }
      };
       reader.onerror = (e) => {
          console.error("Error reading DXF file:", e);
           if (container) container.innerText = "Error reading DXF file.";
      };
      reader.readAsText(file); // Read the File object as text
    } else {
        console.log("DXF Viewer: No file provided.");
         if (container) container.innerText = "No DXF file loaded.";
    }

     // Cleanup function
     return () => {
         console.log("Cleaning up DXF Viewer container.");
         if (container) {
            // Attempt to remove the viewer if it has a dispose method or similar
            // (Check dxf-viewer documentation for cleanup)
             while (container.firstChild) {
                container.removeChild(container.firstChild);
            }
         }
     };

  }, [file]); // Rerun effect only if the file object changes

  return (
    <div
        ref={containerRef}
        style={{ width: '100%', height: '500px', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--muted))', overflow: 'hidden' }} // Added overflow hidden
        aria-label="DXF File Viewer"
        className="dxf-viewer-container" // Add a class if needed for specific styling
    />
    );
}
