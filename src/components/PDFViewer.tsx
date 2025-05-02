// components/PDFViewer.tsx
"use client"; // Need client-side for this library

import React, { useState, useEffect } from 'react'; // Import React, useState, useEffect
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css'; // Import default styling for annotations
import 'react-pdf/dist/esm/Page/TextLayer.css'; // Import default styling for text layer
import { Button } from './ui/button'; // Import Button
import { ChevronLeft, ChevronRight, Loader2, AlertCircle } from 'lucide-react'; // Import icons

// Set worker source (important for react-pdf to work)
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

// Add type alias for FileSystemFileHandle if needed
// declare global {
//     interface FileSystemFileHandle { }
// }

interface PDFViewerProps {
  fileHandle: FileSystemFileHandle | null; // Accept handle instead of buffer/File
}

export function PDFViewer({ fileHandle }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true); // Loading state for file access and doc loading
  const [error, setError] = useState<string | null>(null);
  const [fileForPdfJs, setFileForPdfJs] = useState<File | null>(null); // State to hold the File object

  // Effect to load the File from the handle
  useEffect(() => {
    const loadFileFromHandle = async () => {
      setLoading(true);
      setError(null);
      setNumPages(null);
      setPageNumber(1);
      setFileForPdfJs(null); // Clear previous file

      if (!fileHandle) {
        setError("No PDF file selected.");
        setLoading(false);
        return;
      }

      try {
         // Verify permission (optional but recommended)
         if (await fileHandle.queryPermission({ mode: 'read' }) !== 'granted') {
              if (await fileHandle.requestPermission({ mode: 'read' }) !== 'granted') {
                throw new Error('Read permission for the file was denied.');
              }
         }
        const file = await fileHandle.getFile(); // Get the File object
        if (!file.type.includes('pdf')) {
             throw new Error('Selected file is not a PDF.');
        }
        setFileForPdfJs(file); // Set the file for Document component
        // Loading state will be handled by Document component's onLoad callbacks
      } catch (loadError: any) {
        console.error("Error loading file from handle:", loadError);
        setError(`Failed to load file: ${loadError.message}`);
        setLoading(false); // Ensure loading stops on file access error
      }
    };

    loadFileFromHandle();
  }, [fileHandle]); // Rerun when handle changes

  function onDocumentLoadSuccess({ numPages: nextNumPages }: { numPages: number }): void {
    console.log(`PDF document loaded successfully with ${nextNumPages} pages.`);
    setNumPages(nextNumPages);
    setLoading(false); // Document loaded, stop loading indicator
    setError(null);
  }

  function onDocumentLoadError(loadError: Error): void {
     console.error('Failed to load PDF document:', loadError);
     setError(`Failed to load PDF: ${loadError.message}`);
     setLoading(false); // Stop loading on error
     setNumPages(null);
     setFileForPdfJs(null); // Clear file if doc load fails
  }

   function changePage(offset: number) {
    setPageNumber(prevPageNumber => {
        const newPageNumber = prevPageNumber + offset;
        if (newPageNumber >= 1 && newPageNumber <= (numPages || 0)) {
            return newPageNumber;
        }
        return prevPageNumber;
    });
  }

  function previousPage() { changePage(-1); }
  function nextPage() { changePage(1); }

  return (
    <div className="pdf-container border rounded-lg overflow-hidden bg-secondary">
      {loading && !error && ( // Show initial loading skeleton/spinner
         <div className="p-4 text-center text-muted-foreground flex items-center justify-center min-h-[500px]">
             <Loader2 className="h-6 w-6 animate-spin mr-2" /> Accessing file...
         </div>
      )}
      {error && !loading && ( // Show error if file loading failed
         <div className="p-4 text-center text-destructive bg-destructive/10 flex items-center justify-center min-h-[200px]">
             <AlertCircle className="h-5 w-5 mr-2" /> Error: {error}
        </div>
      )}
      {!loading && fileForPdfJs && !error && ( // Only render Document if file is loaded and no error
          <Document
            file={fileForPdfJs} // Pass the loaded File object
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={onDocumentLoadError}
            loading={ // Loading specifically for the PDF rendering
                <div className="p-4 text-center text-muted-foreground flex items-center justify-center min-h-[500px]">
                    <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading PDF document...
                </div>
            }
            // error prop is handled by the outer error state now
            className="flex justify-center"
          >
              {/* Only render Page when document is loaded successfully */}
              {numPages ? (
                 <Page
                    key={`page_${pageNumber}`}
                    pageNumber={pageNumber}
                    renderTextLayer={true}
                    renderAnnotationLayer={true}
                    loading={
                        <div className="p-4 text-center text-muted-foreground flex items-center justify-center min-h-[500px]">
                            <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading page {pageNumber}...
                        </div>
                    }
                    error={
                         <div className="p-4 text-center text-destructive bg-destructive/10 flex items-center justify-center min-h-[500px]">
                             <AlertCircle className="h-5 w-5 mr-2" /> Failed to load page {pageNumber}.
                        </div>
                    }
                     scale={1.0}
                     className="shadow-md mb-2 bg-background"
                 />
              ) : (
                 // Render nothing or placeholder if numPages isn't set yet (during doc load)
                 <div className="min-h-[500px]"></div>
              )}
          </Document>
      )}

       {/* Only render pagination when document is loaded and has pages */}
       {!loading && !error && numPages && numPages > 1 && (
         <div className="pagination-controls flex justify-center items-center gap-4 p-2 bg-muted border-t">
           <Button
             variant="outline"
             size="sm"
             disabled={pageNumber <= 1}
             onClick={previousPage}
             aria-label="Previous page"
           >
              <ChevronLeft className="h-4 w-4" />
           </Button>
           <span className="text-sm text-muted-foreground">
             Page {pageNumber} of {numPages}
           </span>
           <Button
             variant="outline"
             size="sm"
             disabled={pageNumber >= numPages}
             onClick={nextPage}
              aria-label="Next page"
           >
             <ChevronRight className="h-4 w-4"/>
           </Button>
         </div>
       )}
    </div>
  );
}