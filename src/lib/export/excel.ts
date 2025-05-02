
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import type { Quote } from '@/types/quote'; // Assuming Quote type includes items
// Import the shared EstimateItem type
import type { EstimateItem } from '@/types/estimate-types';

/**
 * Generates an Excel (.xlsx) file for a given estimate with formulas.
 *
 * @param estimate The estimate object, expected to have clientName, id, and an items array.
 */
export async function generateExcel(estimate: Quote & { items?: EstimateItem[] }): Promise<void> {
  if (!estimate) {
    console.error("Cannot generate Excel: Estimate data is missing.");
    alert("Error: Estimate data is missing.");
    return;
  }
  if (!estimate.items || estimate.items.length === 0) {
     console.error("Cannot generate Excel: Estimate has no items.");
     alert("Error: Estimate has no items to include in the Excel file.");
     return;
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Craft Pro'; // Updated App Name
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet('Estimate Details');

  try {
    // --- Header Row ---
    sheet.addRow([`Estimate for: ${estimate.clientName || 'N/A'}`]);
    sheet.mergeCells('A1:E1');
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
      { header: 'Quantity', key: 'quantity', width: 10, style: { numFmt: '#,##0.00', alignment: { horizontal: 'right' } } }, // Use ##0.00 for quantities too if needed
      { header: 'Unit Cost', key: 'unitCost', width: 15, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
      { header: 'Total', key: 'total', width: 15, style: { numFmt: '$#,##0.00', alignment: { horizontal: 'right' } } },
    ];

    // Style header row
    const headerRow = sheet.getRow(5);
    headerRow.font = { bold: true };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.fill = {
      type: 'pattern',
      pattern:'solid',
      fgColor:{argb:'FF008080'} // Teal background
    };
    headerRow.font = { color: { argb: 'FFFFFFFF' }, bold: true }; // White text

    // --- Add Estimate Items ---
    let dataRowIndex = 6; // Start adding data below the header row
    estimate.items.forEach((item: EstimateItem) => { // Use EstimateItem type
      // Calculate total robustly, handling nulls
      const quantity = item.quantity ?? 0;
      const unitCost = item.unitCost ?? 0;
      const calculatedTotal = quantity * unitCost;
      // Use provided total if it exists and is valid, otherwise use calculated or null
      const displayTotal = (item.total !== null && item.total !== undefined) ? item.total : (calculatedTotal > 0 ? calculatedTotal : undefined);

      sheet.addRow({
        type: item.type || 'N/A',
        description: item.description || 'N/A',
        quantity: item.quantity ?? undefined, // Keep quantity null/undefined if it truly is
        unitCost: item.unitCost ?? undefined, // Keep unitCost null/undefined if it truly is
        // Add the total value. If it's null/undefined, Excel will treat it as 0 in SUM.
        total: displayTotal,
      });
      dataRowIndex++;
    });

    // --- Add Grand Total Row with Formula ---
    const formulaStartRow = 6; // The first data row
    const formulaEndRow = dataRowIndex - 1; // The last data row
    sheet.addRow([]); // Blank row before total
    const grandTotalRow = sheet.addRow({
      description: 'Grand Total:', // Label in the Description column
      // Formula column should be E (5th column)
      total: { formula: `SUM(E${formulaStartRow}:E${formulaEndRow})` },
    });

    // Style Grand Total row
    grandTotalRow.font = { bold: true, size: 12 };
    // Align the 'Grand Total:' label to the right in the second-to-last column (D)
    grandTotalRow.getCell('D').value = 'Grand Total:'; // Explicitly set label in column D
    grandTotalRow.getCell('D').alignment = { horizontal: 'right' };
    grandTotalRow.getCell('D').font = { bold: true, size: 12 };
    grandTotalRow.getCell('E').alignment = { horizontal: 'right' };
    grandTotalRow.getCell('E').numFmt = '$#,##0.00';

    // Add borders to the table area
    for (let i = 5; i < dataRowIndex; i++) { // From header row to the row *before* the blank/total row
        const row = sheet.getRow(i);
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
            if (colNumber >= 1 && colNumber <= 5) { // Apply borders only to columns A-E
                cell.border = {
                    top: { style: 'thin' },
                    left: { style: 'thin' },
                    bottom: { style: 'thin' },
                    right: { style: 'thin' }
                };
            }
        });
    }
     // Style the Grand Total row border specifically
    grandTotalRow.getCell('D').border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' } };
    grandTotalRow.getCell('E').border = { top: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };


    // --- Generate and Save File ---
    const buffer = await workbook.xlsx.writeBuffer();
    saveAs(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Estimate-${estimate.clientName}-${estimate.id}.xlsx`);

  } catch (error) {
      console.error("Error generating Excel file:", error);
      alert("An error occurred while generating the Excel file. Please check the console for details.");
  }
}

