// components/ProjectFileManager.tsx
"use client";
import React, { useState, useEffect } from "react"; // Import React
import { DXFViewer } from "./DXFViewer";
import { PDFViewer } from "./PDFViewer";
import { Button } from "./ui/button"; // Assuming ShadCN button
import { Input } from "./ui/input"; // Assuming ShadCN input
import { Upload, File as FileIcon, Loader } from "lucide-react"; // Import icons

interface ProjectFileRef {
  name: string;
  handle: FileSystemFileHandle;
  type: "dxf" | "pdf";
}

// Inner component to display the viewer based on file type
function FileViewer({ fileRef }: { fileRef: ProjectFileRef }) {
  const [file, setFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<ArrayBuffer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      setFile(null);
      setFileContent(null);
      try {
        // Ensure permission before getting the file
        if (await fileRef.handle.queryPermission({ mode: 'read' }) !== 'granted') {
          if (await fileRef.handle.requestPermission({ mode: 'read' }) !== 'granted') {
            throw new Error('Read permission for the file was denied.');
          }
        }
        const loadedFile = await fileRef.handle.getFile();
        setFile(loadedFile);
        const buffer = await loadedFile.arrayBuffer();
        setFileContent(buffer);
      } catch (e: any) {
        console.error("Error loading file content:", e);
        setError(`Failed to load file: ${e.message}`);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [fileRef]); // Reload when fileRef changes

  if (loading) {
     return (
        <div className="flex items-center justify-center p-4 border rounded-md min-h-[200px] bg-muted">
            <Loader className="h-6 w-6 animate-spin mr-2" /> Loading file preview...
        </div>
     );
  }

  if (error) {
      return <div className="p-4 border rounded-md text-destructive bg-destructive/10">{error}</div>;
  }

  // Pass the correct prop type to viewers
  if (fileRef.type === "dxf" && file) {
     return <DXFViewer file={file} />; // DXFViewer expects File
  }
  if (fileRef.type === "pdf" && fileContent) {
     return <PDFViewer file={fileContent} />; // PDFViewer expects ArrayBuffer
  }

  return <div className="p-4 border rounded-md text-muted-foreground">Cannot preview this file type or file content is missing.</div>;
}


// Main ProjectFileManager component
export function ProjectFileManager({ projectName }: { projectName: string }) {
  const [files, setFiles] = useState<ProjectFileRef[]>([]);
  const [currentFile, setCurrentFile] = useState<ProjectFileRef | null>(null);

  const importFile = async () => {
    // Check for File System Access API support
    if (typeof window === 'undefined' || !window.showOpenFilePicker) {
        alert("File System Access API is not supported in this browser. Please use Chrome, Edge, or Opera.");
        return;
    }

    try {
      const [handle] = await window.showOpenFilePicker({
        types: [
          { description: "DXF Files", accept: { "application/dxf": [".dxf"], "image/vnd.dxf": [".dxf"] } }, // Added common DXF MIME types
          { description: "PDF Files", accept: { "application/pdf": [".pdf"] } }
        ],
         multiple: false, // Allow only one file selection at a time
      });
      const file = await handle.getFile();
      const type = file.name.toLowerCase().endsWith(".dxf") ? "dxf" : "pdf"; // Determine type by extension

      // Prevent adding duplicates based on name (can be made more robust)
       if (files.some(f => f.name === file.name)) {
         alert(`File "${file.name}" has already been imported.`);
         return;
       }

      const newFileRef = { name: file.name, handle, type };
      setFiles(prev => [...prev, newFileRef]);
      setCurrentFile(newFileRef); // Automatically open the newly imported file
    } catch (e: any) {
       if (e.name === 'AbortError') {
          console.log("User cancelled file selection.");
        } else {
          console.error('File import failed:', e);
          alert(`File import failed: ${e.message}`);
        }
    }
  };

  const openFile = (fileRef: ProjectFileRef) => {
    setCurrentFile(fileRef); // Set the selected file as the current one to view
  };

  return (
    <div className="border rounded-lg p-4 shadow-sm space-y-4 bg-card text-card-foreground">
      <h2 className="text-lg font-semibold mb-2">Project Files: {projectName}</h2>
      <Button onClick={importFile} variant="outline" size="sm">
        <Upload className="mr-2 h-4 w-4" /> Import DXF or PDF File
      </Button>

      {files.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-medium mb-2 text-muted-foreground">Imported Files:</h3>
            <ul className="space-y-1 max-h-40 overflow-y-auto border rounded-md p-2 bg-muted/50">
                {files.map((f, i) => (
                <li key={i} className="flex items-center justify-between gap-2 p-1 hover:bg-accent hover:text-accent-foreground rounded-sm text-sm">
                    <button className={`flex-grow text-left truncate ${currentFile?.name === f.name ? 'font-semibold text-primary' : ''}`} onClick={() => openFile(f)}>
                    <FileIcon className="inline-block h-4 w-4 mr-1" /> {f.name} ({f.type.toUpperCase()})
                    </button>
                    {/* Add delete button if needed */}
                    {/* <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:bg-destructive/10"> <X className="h-3 w-3"/> </Button> */}
                </li>
                ))}
            </ul>
          </div>
      )}

      {currentFile && (
        <div className="mt-4 border-t pt-4">
             <h3 className="text-md font-semibold mb-2">Preview: {currentFile.name}</h3>
             <FileViewer fileRef={currentFile} />
        </div>
      )}
      {!currentFile && files.length > 0 && (
          <p className="text-sm text-muted-foreground text-center pt-4">Select a file from the list above to view it.</p>
      )}
       {!currentFile && files.length === 0 && (
          <p className="text-sm text-muted-foreground text-center pt-4">Import a DXF or PDF file to get started.</p>
      )}
    </div>
  );
}
