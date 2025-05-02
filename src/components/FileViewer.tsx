// components/FileViewer.tsx
"use client";
import { useEffect, useState } from 'react';
import { FileManager } from '@/services/file-manager';
import { PDFViewer, Document, Page, BlobProvider } from '@react-pdf/renderer'; // Import necessary components
import { Button } from './ui/button'; // Assuming ShadCN button

export function FileViewer({ projectId }: { projectId: string }) {
  const [fileContent, setFileContent] = useState<ArrayBuffer | null>(null);
  const [fileType, setFileType] = useState('');
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(null); // Store handle
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFile = async () => {
      setError(null);
      setLoading(true);
      setFileContent(null);
      setFileType('');
      setFileHandle(null);

      try {
        // Use type assertion carefully, check for null explicitly
        const handle = await FileManager.getFileReference(projectId) as FileSystemFileHandle | null;
        if (!handle) {
          console.log(`No file handle found for project ${projectId}`);
          setLoading(false);
          return; // Exit if no handle found
        }

        // Verify permission for the handle - needed for security/robustness
        if (await handle.queryPermission({ mode: 'read' }) !== 'granted') {
            if (await handle.requestPermission({ mode: 'read' }) !== 'granted') {
                throw new Error('Read permission for the file was denied.');
            }
        }

        const file = await handle.getFile();
        setFileType(file.type);
        setFileContent(await file.arrayBuffer());
        setFileHandle(handle); // Store the handle for download name
      } catch (err: any) {
         console.error("Error loading file:", err);
         setError(`Failed to load file: ${err.message}`);
      } finally {
          setLoading(false);
      }
    };

    if (projectId) {
        loadFile();
    } else {
        setLoading(false); // No project ID provided
    }
  }, [projectId]);

  if (loading) return <div>Loading file...</div>;
  if (error) return <div className="text-destructive">{error}</div>;
  if (!fileContent) return <div className="text-muted-foreground">No file attached or loaded.</div>;

  // Simple PDF Document component for BlobProvider
  const SimplePdfDocument = ({ fileData }: { fileData: ArrayBuffer }) => (
    <Document>
      {/* You might need more complex logic here to render the actual PDF content */}
      {/* This basic example might not display the PDF correctly within the viewer */}
      <Page size="A4">
         <p>PDF Content Placeholder</p>
         {/* To render actual PDF pages, you'd need a library or more complex setup */}
      </Page>
    </Document>
  );


  return (
    <div className="border rounded-lg p-4 shadow-sm">
      <h4 className="text-md font-semibold mb-3">Attached File</h4>
      {fileType === 'application/pdf' ? (
        <div className="aspect-video">
           <p className="text-sm text-muted-foreground mb-2">PDF preview may require browser support. <a href={URL.createObjectURL(new Blob([fileContent], { type: fileType }))} target="_blank" rel="noopener noreferrer" className="underline text-primary">Open PDF</a></p>
           {/* Note: @react-pdf/renderer is primarily for *generating* PDFs, not rendering existing ones directly like this in the browser.
               Rendering an existing PDF usually involves an <iframe> or a dedicated library like pdf.js.
               This BlobProvider approach might not work as expected for viewing an existing PDF blob.
               Consider using an iframe or linking directly for viewing existing PDFs.
            */}
           {/* <PDFViewer width="100%" height="500px">
              <BlobProvider document={<SimplePdfDocument fileData={fileContent} />}>
                {({ blob, url, loading: pdfLoading, error: pdfError }) => {
                  if (pdfLoading) return 'Loading PDF...';
                  if (pdfError) return `Error loading PDF: ${pdfError.message}`;
                  if (blob) {
                    // This 'Document' would need to be structured to render the actual PDF pages
                    // which @react-pdf/renderer doesn't do directly for existing files.
                    // return <Document file={blob} />; // This likely won't render the existing PDF
                    return <p>PDF Preview Placeholder (Blob available)</p>;
                  }
                  return 'Could not load PDF blob.';
                }}
              </BlobProvider>
           </PDFViewer> */}
           <iframe src={URL.createObjectURL(new Blob([fileContent], { type: fileType }))} width="100%" height="500px" title="PDF Preview"></iframe>

        </div>
      ) : (
        <div className="text-center p-4">
            <p className="text-sm text-muted-foreground mb-2">Preview not available for this file type ({fileType}).</p>
            <Button asChild variant="outline">
                <a
                    href={URL.createObjectURL(new Blob([fileContent], { type: fileType }))}
                    download={fileHandle?.name || `download_${projectId}`} // Use original filename if available
                >
                    Download File
                </a>
            </Button>
        </div>
      )}
    </div>
  );
}
