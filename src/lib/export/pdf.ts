import { jsPDF } from 'jspdf';
import 'jspdf-autotable'; // Ensure this plugin is imported
import type { Quote } from '@/types/quote'; // Assuming Quote type includes items
import type { EstimateItem } from '@/lib/ai/flow'; // Assuming this type exists for items

// Extend jsPDF interface to include autoTable if types are not automatically picked up
interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: any) => jsPDF;
}

/**
 * Generates a PDF document for a given estimate.
 *
 * @param estimate The estimate object, expected to have clientName, id, and an items array.
 */
export function generatePDF(estimate: Quote & { items?: EstimateItem[] }): void {
  if (!estimate) {
    console.error("Cannot generate PDF: Estimate data is missing.");
    alert("Error: Estimate data is missing."); // Provide user feedback
    return;
  }
  if (!estimate.items || estimate.items.length === 0) {
     console.error("Cannot generate PDF: Estimate has no items.");
     alert("Error: Estimate has no items to include in the PDF."); // Provide user feedback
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

    // --- Items Table ---
    const tableColumn = ["Type", "Description", "Quantity", "Unit Cost ($)", "Total ($)"];
    const tableRows: (string | number | null)[][] = [];

    let grandTotal = 0;

    estimate.items.forEach(item => {
      const itemTotal = item.total ?? (item.quantity != null && item.unitCost != null ? item.quantity * item.unitCost : 0);
      grandTotal += itemTotal ?? 0;

      const estimateData = [
        item.type || 'N/A',
        item.description || 'N/A',
        item.quantity ?? '-', // Use '-' for null/undefined quantity
        item.unitCost != null ? item.unitCost.toFixed(2) : '-', // Format currency, use '-' if null
        itemTotal != null ? itemTotal.toFixed(2) : '-', // Format currency, use '-' if null
      ];
      tableRows.push(estimateData);
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 40,
      theme: 'striped', // Options: 'striped', 'grid', 'plain'
      headStyles: { fillColor: [3, 169, 169] }, // Teal color for header
      margin: { top: 40 }
    });

    // --- Grand Total ---
    const finalY = doc.autoTable.previous.finalY; // Get Y position after the table
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Grand Total: $${grandTotal.toFixed(2)}`, 14, finalY + 10);

    // --- Footer (Optional) ---
    const pageCount = doc.getNumberOfPages(); // Ensure correct type if using newer jsPDF
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 30, doc.internal.pageSize.height - 10);
    }

    // --- Save ---
    doc.save(`Estimate-${estimate.clientName}-${estimate.id}.pdf`);

  } catch (error) {
      console.error("Error generating PDF:", error);
      alert("An error occurred while generating the PDF. Please check the console for details."); // User feedback
  }
}
