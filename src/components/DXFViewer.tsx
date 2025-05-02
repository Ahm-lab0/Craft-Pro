// components/DXFViewer.tsx
"use client";

import React, { useRef, useEffect } from 'react';
import { Viewer } from 'dxf-viewer'; // Import the viewer
import * as THREE from 'three'; // Import THREE explicitly

interface DXFViewerProps {
  file: File | null; // Accept File object or null
  fileContent?: ArrayBuffer | null; // Optionally accept ArrayBuffer content
}

export function DXFViewer({ file, fileContent }: DXFViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Ensure window and THREE are available (client-side only)
    if (typeof window === 'undefined' || !THREE) {
      console.error("THREE.js not loaded or not in browser environment.");
      return;
    }
     // DXF Viewer needs the window.THREE object to be set
     if (!window.THREE) {
        window.THREE = THREE;
     }

    if (!containerRef.current) {
        console.log("DXF Viewer: Container ref not ready.");
        return;
    }
     // Clear previous viewer instance if container has children
     while (containerRef.current.firstChild) {
        containerRef.current.removeChild(containerRef.current.firstChild);
    }

    // Function to initialize the viewer
    const initializeViewer = (dxfText: string) => {
        if (containerRef.current) {
           try {
                console.log("Initializing DXF Viewer...");
                // Make sure fonts are loaded or use fallback
                Viewer.Setup({ fonts: [] }); // Setup with empty fonts array for now
                new Viewer(dxfText, containerRef.current);
                console.log("DXF Viewer initialized.");
           } catch (error) {
                console.error("Error initializing DXF Viewer:", error);
                // Optionally display an error message in the container
                containerRef.current.innerText = "Error loading DXF preview.";
           }
        }
    };

    // Decide whether to use File object or ArrayBuffer content
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dxfContent = e.target?.result as string;
        if (dxfContent) {
          initializeViewer(dxfContent);
        } else {
            console.error("Failed to read DXF file content.");
        }
      };
       reader.onerror = (e) => {
          console.error("Error reading DXF file:", e);
      };
      reader.readAsText(file); // Read the File object as text
    } else if (fileContent) {
      // Decode ArrayBuffer to string (assuming UTF-8)
      try {
        const decoder = new TextDecoder('utf-8');
        const dxfText = decoder.decode(fileContent);
        initializeViewer(dxfText);
      } catch (error) {
         console.error("Error decoding DXF ArrayBuffer:", error);
          if (containerRef.current) {
             containerRef.current.innerText = "Error decoding DXF data.";
          }
      }
    } else {
        console.log("DXF Viewer: No file or file content provided.");
    }

     // Cleanup function to potentially dispose of resources if the viewer library supports it
     return () => {
         console.log("Cleaning up DXF Viewer container.");
         if (containerRef.current) {
            // Attempt to remove the viewer if it has a dispose method or similar
            // (Check dxf-viewer documentation for cleanup)
             while (containerRef.current.firstChild) {
                containerRef.current.removeChild(containerRef.current.firstChild);
            }
         }
     };

  }, [file, fileContent]); // Rerun effect if file or fileContent changes

  return (
    <div
        ref={containerRef}
        style={{ width: '100%', height: '500px', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)', backgroundColor: 'hsl(var(--muted))' }}
        aria-label="DXF File Viewer"
    />
    );
}
