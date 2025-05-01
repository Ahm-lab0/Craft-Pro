
import { jsPDF } from 'jspdf';
import 'jspdf-autotable'; // Ensure this plugin is imported
import type { Quote } from '@/types/quote'; // Assuming Quote type includes items
// Import the shared EstimateItem type
import type { EstimateItem } from '@/types/estimate-types';

// Extend jsPDF interface to include autoTable if types are not automatically picked up
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDFWithAutoTable; // Correct return type
}

/**
 * Generates a PDF document for a given estimate.
 *
 * @param estimate The estimate object, expected to have clientName, id, and an items array.
 */
export function generatePDF(estimate: Quote & { items?: EstimateItem[] }): void {
  if (!estimate) {
    console.error("Cannot generate PDF: Estimate data is missing.");
    alert("Error: Estimate data is missing.");
    return;
  }
  if (!estimate.items || estimate.items.length === 0) {
     console.error("Cannot generate PDF: Estimate has no items.");
     alert("Error: Estimate has no items to include in the PDF.");
     return;
  }

  const doc = new jsPDF() as jsPDFWithAutoTable; // Cast to include autoTable

  try {
    // --- Header ---
    doc.setFontSize(18);
    doc.text(`Estimate for: ${estimate.clientName || 'N/A'}`, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100); // Gray color for subtitle
    doc.text(`Estimate ID: ${estimate.id}`, 14, 28);
    doc.text(`Date Created: ${estimate.createdAt?.toLocaleDateString() || new Date().toLocaleDateString()}`, 14, 34);
    doc.setTextColor(0); // Reset text color

    // --- Items Table ---
    const tableColumn = ["Type", "Description", "Quantity", "Unit Cost ($)", "Total ($)"];
    const tableRows: (string | number | null)[][] = [];

    let grandTotal = 0;

    estimate.items.forEach((item: EstimateItem) => { // Use EstimateItem type
      // Calculate total robustly, handling nulls
      const quantity = item.quantity ?? 0;
      const unitCost = item.unitCost ?? 0;
      const calculatedTotal = quantity * unitCost;
      // Use provided total if it exists and is valid, otherwise use calculated or null
      const displayTotal = (item.total !== null && item.total !== undefined) ? item.total : (calculatedTotal > 0 ? calculatedTotal : 0); // Default to 0 for sum
      grandTotal += displayTotal;

      const estimateData = [
        item.type || 'N/A',
        item.description || 'N/A',
        item.quantity ?? '-', // Use '-' for null/undefined quantity
        item.unitCost != null ? item.unitCost.toFixed(2) : '-', // Format currency, use '-' if null
        displayTotal != null ? displayTotal.toFixed(2) : '-', // Format currency, use '-' if null
      ];
      tableRows.push(estimateData);
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 40,
      theme: 'striped', // Options: 'striped', 'grid', 'plain'
      headStyles: { fillColor: [0, 128, 128] }, // Deep Teal color for header (RGB)
      styles: { cellPadding: 3, fontSize: 10 },
      columnStyles: {
        // Align numeric columns to the right
        2: { halign: 'right' }, // Quantity
        3: { halign: 'right' }, // Unit Cost
        4: { halign: 'right' }, // Total
      },
      margin: { top: 40 }
    });

    // --- Grand Total ---
    // Access finalY using property access after ensuring autoTable was called
    const finalY = (doc as any).lastAutoTable.finalY; // Use `lastAutoTable` if available, or cast
    if (finalY) {
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        // Align total to the right edge of the table
        const tableWidth = (doc as any).lastAutoTable.table.width;
        const rightMargin = doc.internal.pageSize.width - 14; // Assuming 14 is right page margin
        doc.text(`Grand Total: $${grandTotal.toFixed(2)}`, rightMargin, finalY + 10, { align: 'right' });
        doc.setFont('helvetica', 'normal'); // Reset font style
    } else {
        console.warn("Could not determine table final Y position for total.");
        // Fallback positioning if finalY isn't available
         doc.setFontSize(12);
         doc.setFont('helvetica', 'bold');
         doc.text(`Grand Total: $${grandTotal.toFixed(2)}`, 14, 280); // Position lower on page
         doc.setFont('helvetica', 'normal');
    }


    // --- Footer (Optional) ---
    const pageCount = (doc as any).internal.getNumberOfPages(); // Correct way to get page count
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 30, doc.internal.pageSize.height - 10);
       doc.setTextColor(0); // Reset color
    }

    // --- Save ---
    doc.save(`Estimate-${estimate.clientName}-${estimate.id}.pdf`);

  } catch (error) {
      console.error("Error generating PDF:", error);
      alert("An error occurred while generating the PDF. Please check the console for details.");
  }
}
