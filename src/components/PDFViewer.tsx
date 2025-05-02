// components/PDFViewer.tsx
"use client"; // Need client-side for this library

import React, { useState, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css'; // Import default styling for annotations
import 'react-pdf/dist/esm/Page/TextLayer.css'; // Import default styling for text layer

// Set worker source (important for react-pdf to work)
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

interface PDFViewerProps {
  file: ArrayBuffer; // Expect ArrayBuffer
}

export function PDFViewer({ file }: PDFViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Ensure file prop is stable or memoized if it comes from state that changes frequently
  // For simplicity, we assume file prop doesn't change rapidly here.

  function onDocumentLoadSuccess({ numPages: nextNumPages }: { numPages: number }): void {
    setNumPages(nextNumPages);
    setLoading(false);
    setError(null); // Clear previous errors
    setPageNumber(1); // Reset to first page on new document load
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
    <div className="pdf-container border rounded-lg overflow-hidden">
      {loading && <div className="p-4 text-center text-muted-foreground">Loading PDF preview...</div>}
      {error && <div className="p-4 text-center text-destructive">Error: {error}</div>}
      {!loading && !error && (
        <Document
          file={{ data: file }} // Pass ArrayBuffer inside an object
          onLoadSuccess={onDocumentLoadSuccess}
          onLoadError={onDocumentLoadError}
          // Optional: Add loading/error states within the Document component if preferred
          loading={<div className="p-4 text-center">Loading document...</div>}
          error={<div className="p-4 text-center text-destructive">Error loading document structure.</div>}
          className="flex justify-center" // Center the page within the Document container
        >
          <Page
             pageNumber={pageNumber}
             renderTextLayer={true} // Enable text selection/copying
             renderAnnotationLayer={true} // Render annotations (links, etc.)
             // Optional: Control page width/scale
             // width={600} // Set a fixed width
             // scale={1.5} // Set a zoom level
             className="shadow-md" // Add some styling to the page
          />
        </Document>
      )}
       {!loading && !error && numPages && (
         <div className="pagination-controls flex justify-center items-center gap-4 p-2 bg-muted border-t">
           <button
             type="button"
             disabled={pageNumber <= 1}
             onClick={previousPage}
             className="px-3 py-1 text-sm border rounded disabled:opacity-50"
           >
             Previous
           </button>
           <span>
             Page {pageNumber} of {numPages}
           </span>
           <button
             type="button"
             disabled={pageNumber >= numPages}
             onClick={nextPage}
             className="px-3 py-1 text-sm border rounded disabled:opacity-50"
           >
             Next
           </button>
         </div>
       )}
    </div>
  );
}
