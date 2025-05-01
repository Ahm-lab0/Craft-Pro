// src/lib/jobs/monthlyReport.ts
'use server'; // This function uses Firebase Admin SDK and runs on the server.

import { getFirebaseAdminApp } from '@/lib/firebase/server'; // Use admin app initializer
import { getFirestore } from 'firebase-admin/firestore';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
// Optional: Import a function to upload the generated PDF to Firebase Storage
// import { uploadReportToStorage } from '@/lib/storage/reportUpload'; // Assuming this exists

interface JobData {
    id: string;
    clientName?: string;
    description?: string;
    total?: number;
    status?: string;
    createdAt?: Date; // Assuming createdAt is a Date object after fetching
    // Add other relevant fields from your Firestore estimates
}

/**
 * Generates a monthly performance report PDF summarizing completed jobs.
 * Fetches data for the previous month.
 *
 * @param targetYear The year for the report.
 * @param targetMonth The month for the report (1-12).
 * @returns A promise that resolves to the generated PDF as a base64 data URI, or null if an error occurs or no data found.
 */
export async function generateMonthlyReport(targetYear: number, targetMonth: number): Promise<string | null> {
    console.log(`[Job: MonthlyReport] Starting report generation for ${targetMonth}/${targetYear}`);

    if (targetMonth < 1 || targetMonth > 12) {
        console.error("[Job: MonthlyReport] Invalid month provided.");
        return null;
    }

    try {
        const adminApp = getFirebaseAdminApp();
        const db = getFirestore(adminApp);
        const estimatesColRef = db.collectionGroup('estimates'); // Query across all users' estimates

        // Calculate start and end dates for the target month
        const startDate = new Date(targetYear, targetMonth - 1, 1); // Month is 0-indexed
        const endDate = new Date(targetYear, targetMonth, 0); // Day 0 of next month = last day of target month
        endDate.setHours(23, 59, 59, 999); // Include the whole last day

        console.log(`[Job: MonthlyReport] Fetching estimates between ${startDate.toISOString()} and ${endDate.toISOString()}`);

        // Query for estimates completed ('accepted') within the target month
        // Note: Requires Firestore indexes on 'status' and 'createdAt'.
        const snapshot = await estimatesColRef
            .where('status', '==', 'accepted') // Assuming 'accepted' means completed
            .where('createdAt', '>=', startDate)
            .where('createdAt', '<=', endDate)
            .orderBy('createdAt', 'asc') // Order by creation date
            .get();

        if (snapshot.empty) {
            console.log(`[Job: MonthlyReport] No completed estimates found for ${targetMonth}/${targetYear}.`);
            return null; // Return null if no data to report
        }

        const jobs: JobData[] = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            // Ensure createdAt is converted to Date if it's a Timestamp
            createdAt: doc.data().createdAt?.toDate ? doc.data().createdAt.toDate() : undefined,
        } as JobData)); // Cast to JobData, assuming data matches

        console.log(`[Job: MonthlyReport] Found ${jobs.length} completed jobs for the report.`);

        // --- Generate PDF ---
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage([600, 800]); // Standard page size
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

        let y = height - 50; // Start position from top
        const xMargin = 50;
        const contentWidth = width - 2 * xMargin;

        // Title
        page.drawText(`Monthly Performance Report - ${targetMonth}/${targetYear}`, {
            x: xMargin,
            y,
            font: boldFont,
            size: 18,
            color: rgb(0.1, 0.1, 0.1),
        });
        y -= 30;

        // Summary Stats (Example)
        const totalRevenue = jobs.reduce((sum, job) => sum + (job.total || 0), 0);
        page.drawText(`Total Completed Jobs: ${jobs.length}`, { x: xMargin, y, font, size: 12 });
        y -= 20;
        page.drawText(`Total Revenue: $${totalRevenue.toFixed(2)}`, { x: xMargin, y, font: boldFont, size: 12 });
        y -= 30;

        // Table Header
        page.drawText('Completed Jobs List:', { x: xMargin, y, font: boldFont, size: 14 });
        y -= 25;
        page.drawLine({ start: { x: xMargin, y: y + 5 }, end: { x: width - xMargin, y: y + 5 }, thickness: 1, color: rgb(0.7, 0.7, 0.7) });

        // Table Rows
        jobs.forEach((job, index) => {
            if (y < 60) { // Add new page if content gets too low
                page = pdfDoc.addPage([600, 800]);
                y = height - 50;
                page.drawText(`Monthly Performance Report - ${targetMonth}/${targetYear} (Page ${pdfDoc.getPageCount()})`, {
                   x: xMargin, y, font: boldFont, size: 10, color: rgb(0.5, 0.5, 0.5)
                });
                 y -= 30;
            }

            const dateStr = job.createdAt ? job.createdAt.toLocaleDateString() : 'N/A';
            const clientStr = job.clientName || 'Unknown Client';
            const totalStr = job.total != null ? `$${job.total.toFixed(2)}` : 'N/A';
            const lineText = `${dateStr} - ${clientStr} (ID: ${job.id}) - ${totalStr}`;

            page.drawText(lineText, {
                x: xMargin,
                y: y,
                font: font,
                size: 10,
                maxWidth: contentWidth, // Prevent text overflow
            });
            y -= 18; // Line spacing
        });

        // --- Save PDF ---
        // Option 1: Return base64 data URI
        const pdfDataUri = await pdfDoc.saveAsBase64({ dataUri: true });
        console.log(`[Job: MonthlyReport] PDF report generated successfully for ${targetMonth}/${targetYear}.`);
        return pdfDataUri;

        // Option 2: Save to buffer and upload (if needed)
        // const pdfBytes = await pdfDoc.save();
        // const fileName = `monthly-report-${targetYear}-${String(targetMonth).padStart(2, '0')}.pdf`;
        // await uploadReportToStorage(pdfBytes, fileName); // Implement this function
        // console.log(`[Job: MonthlyReport] PDF report uploaded as ${fileName}.`);
        // return fileName; // Or return a URL to the uploaded file

    } catch (error) {
        console.error('[Job: MonthlyReport] Error generating monthly report:', error);
        return null; // Return null on error
    }
}

// --- How to Schedule This Job ---
// Similar to the reminder job:
// - Use Cloud Scheduler (or similar) to trigger an endpoint monthly (e.g., '0 9 1 * *' for 9 AM on the 1st of every month).
// - The endpoint should call `generateMonthlyReport(year, month)` for the *previous* month.
// - Handle the returned PDF data URI (e.g., email it, store it, display it in an admin dashboard).
