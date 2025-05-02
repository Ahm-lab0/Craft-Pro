// components/PDFViewer.tsx
"use client"; // Need client-side for this library

import React, { useState } from 'react'; // Import React and useState
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css'; // Import default styling for annotations
import 'react-pdf/dist/esm/Page/TextLayer.css'; // Import default styling for text layer
import { Button } from './ui/button'; // Import Button
import { ChevronLeft, ChevronRight, Loader2, AlertCircle } from 'lucide-react'; // Import icons

// Set worker source (important for react-pdf to work)
// Use a reliable CDN
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();


interface PDFViewerProps {
  // file: ArrayBuffer; // Expect ArrayBuffer - CHANGED TO FILE
  file: File; // Now expects a File object
}

export function PDFViewer({ file }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true); // Add loading state for document loading
  const [error, setError] = useState<string | null>(null);

  // Reset component state when file changes (handled by key prop in parent potentially)
  React.useEffect(() => {
    setNumPages(null);
    setPageNumber(1);
    setLoading(true);
    setError(null);
  }, [file]);

  function onDocumentLoadSuccess({ numPages: nextNumPages }: { numPages: number }): void {
    setNumPages(nextNumPages);
    setLoading(false); // Set loading false here
    setError(null); // Clear previous errors
    // pageNumber is already reset by useEffect
  }

  function onDocumentLoadError(loadError: Error): void {
     console.error('Failed to load PDF document:', loadError);
     setError(`Failed to load PDF: ${loadError.message}`);
     setLoading(false);
     setNumPages(null);
  }

   function changePage(offset: number) {
    setPageNumber(prevPageNumber => {
        const newPageNumber = prevPageNumber + offset;
        // Ensure the new page number is within the valid range
        if (newPageNumber >= 1 && newPageNumber <= (numPages || 0)) {
            return newPageNumber;
        }
        return prevPageNumber; // Stay on the current page if out of bounds
    });
  }

  function previousPage() {
    changePage(-1);
  }

  function nextPage() {
    changePage(1);
  }


  return (
    <div className="pdf-container border rounded-lg overflow-hidden bg-secondary">
      <Document
        // file={{ data: file }} // Pass ArrayBuffer inside an object - CHANGED TO FILE
        file={file} // Pass the File object directly
        onLoadSuccess={onDocumentLoadSuccess}
        onLoadError={onDocumentLoadError}
        loading={
            <div className="p-4 text-center text-muted-foreground flex items-center justify-center min-h-[200px]">
                <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading PDF document...
            </div>
        }
        error={
             <div className="p-4 text-center text-destructive bg-destructive/10 flex items-center justify-center min-h-[200px]">
                 <AlertCircle className="h-5 w-5 mr-2" /> Error loading PDF: {error || 'Unknown error'}
            </div>
        }
        className="flex justify-center" // Center the page within the Document container
      >
          {/* Only render Page when document is loaded successfully */}
          {!loading && !error && numPages && (
             <Page
                key={`page_${pageNumber}`} // Add key to force re-render on page change if needed
                pageNumber={pageNumber}
                renderTextLayer={true} // Enable text selection/copying
                renderAnnotationLayer={true} // Render annotations (links, etc.)
                loading={ // Loading for individual page
                    <div className="p-4 text-center text-muted-foreground flex items-center justify-center min-h-[500px]">
                        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading page {pageNumber}...
                    </div>
                }
                error={ // Error for individual page
                     <div className="p-4 text-center text-destructive bg-destructive/10 flex items-center justify-center min-h-[500px]">
                         <AlertCircle className="h-5 w-5 mr-2" /> Failed to load page {pageNumber}.
                    </div>
                }
                // Optional: Control page width/scale
                // width={600} // Set a fixed width
                 scale={1.0} // Adjust scale as needed
                 className="shadow-md mb-2 bg-background" // Add background to page
             />
          )}
      </Document>
       {/* Only render pagination when document is loaded and has pages */}
       {!loading && !error && numPages && numPages > 1 && ( // Only show pagination if more than 1 page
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