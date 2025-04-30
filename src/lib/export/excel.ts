import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import type { Quote } from '@/types/quote'; // Assuming Quote type includes items
import type { EstimateItem } from '@/lib/ai/flow'; // Assuming this type exists for items

/**
 * Generates an Excel (.xlsx) file for a given estimate with formulas.
 *
 * @param estimate The estimate object, expected to have clientName, id, and an items array.
 */
export async function generateExcel(estimate: Quote & { items?: EstimateItem[] }): Promise<void> {
  if (!estimate) {
    console.error("Cannot generate Excel: Estimate data is missing.");
    alert("Error: Estimate data is missing."); // Provide user feedback
    return;
  }
  if (!estimate.items || estimate.items.length === 0) {
     console.error("Cannot generate Excel: Estimate has no items.");
     alert("Error: Estimate has no items to include in the Excel file."); // Provide user feedback
     return;
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'QuoteCraft Pro';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet('Estimate Details');

  try {
    // --- Header Row ---
    sheet.addRow([`Estimate for: ${estimate.clientName || 'N/A'}`]);
    sheet.mergeCells('A1:E1'); // Merge cells for the main title
    sheet.getCell('A1').font = { size: 16, bold: true };
    sheet.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };
    sheet.addRow([`Estimate ID: ${estimate.id}`]);
    sheet.mergeCells('A2:E2');
    sheet.getCell('A2').alignment = { horizontal: 'center' };
    sheet.addRow([`Date Created: ${estimate.createdAt?.toLocaleDateString() || new Date().toLocaleDateString()}`]);
    sheet.mergeCells('A3:E3');
    sheet.getCell('A3').alignment = { horizontal: 'center' };
    sheet.addRow([]); // Add a blank row for spacing

    // --- Column Headers ---
    sheet.columns = [
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Description', key: 'description', width: 40 },
      { header: 'Quantity', key: 'quantity', width: 10, style: { numFmt: '#,##0', alignment: { horizontal: 'right' } } },
      { header: 'Unit Cost', key: 'unitCost', width: 15, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
      { header: 'Total', key: 'total', width: 15, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
    ];

    // Style header row
    const headerRow = sheet.getRow(5); // Assuming headers are on row 5 after titles/spacing
    headerRow.font = { bold: true };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.fill = {
      type: 'pattern',
      pattern:'solid',
      fgColor:{argb:'FF008080'} // Teal background
    };
    headerRow.font = { color: { argb: 'FFFFFFFF' }, bold: true }; // White text

    // --- Add Estimate Items ---
    let rowIndex = 6; // Start adding data below the header row
    estimate.items.forEach(item => {
      const itemTotal = item.total ?? (item.quantity != null && item.unitCost != null ? item.quantity * item.unitCost : null);
      sheet.addRow({
        type: item.type || 'N/A',
        description: item.description || 'N/A',
        quantity: item.quantity ?? undefined, // Use undefined for empty cells if quantity is null/0
        unitCost: item.unitCost ?? undefined,
        total: itemTotal ?? undefined,
      });
      rowIndex++;
    });

    // --- Add Grand Total Row with Formula ---
    const totalFormulaRowIndex = rowIndex;
    sheet.addRow([]); // Blank row before total
    const grandTotalRow = sheet.addRow({
      description: 'Grand Total:', // Label in the Description column
      total: { formula: `SUM(E6:E${rowIndex - 1})` }, // Formula in the Total column
    });

    // Style Grand Total row
    grandTotalRow.font = { bold: true, size: 12 };
    grandTotalRow.getCell('D').alignment = { horizontal: 'right' }; // Align label right if preferred
    grandTotalRow.getCell('E').alignment = { horizontal: 'right' };
    grandTotalRow.getCell('E').numFmt = '$#,##0.00';

    // Add borders to the table area
    for (let i = 5; i <= totalFormulaRowIndex; i++) { // From header row to total row
        const row = sheet.getRow(i);
        row.eachCell({ includeEmpty: true }, (cell) => {
            cell.border = {
                top: { style: 'thin' },
                left: { style: 'thin' },
                bottom: { style: 'thin' },
                right: { style: 'thin' }
            };
        });
    }

    // --- Generate and Save File ---
    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Estimate-${estimate.clientName}-${estimate.id}.xlsx`);

  } catch (error) {
      console.error("Error generating Excel file:", error);
      alert("An error occurred while generating the Excel file. Please check the console for details."); // User feedback
  }
}
