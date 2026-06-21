// ============================================================
// PDF Generation Utility
// Uses html-to-image + jsPDF to convert invoice to PDF
// html-to-image supports modern CSS (oklch, gradients, etc.)
// ============================================================

import jsPDF from 'jspdf';
import { toPng } from 'html-to-image';

/**
 * Generate a PDF from an HTML element (the invoice)
 */
export async function generatePDF(
  elementId: string,
  filename: string
): Promise<void> {
  const element = document.getElementById(elementId);

  if (!element) {
    console.error(`Element with id "${elementId}" not found`);
    throw new Error('Invoice element not found. Please try again.');
  }

  try {
    // Wait for fonts to load (important for correct rendering)
    await document.fonts.ready;

    // Small delay to ensure layout is stable
    await new Promise((resolve) => setTimeout(resolve, 150));

    // Convert HTML to PNG using html-to-image
    // This library supports oklch, gradients, and modern CSS
    const dataUrl = await toPng(element, {
      cacheBust: true,
      backgroundColor: '#ffffff',
      pixelRatio: 2, // High resolution for crisp PDF
      style: {
        // Ensure the element renders at full width
        transform: 'none',
        zoom: '1'
      },
      // Skip elements that shouldn't be in the PDF
      filter: (node) => {
        if (node instanceof HTMLElement) {
          // Skip elements with no-print class
          if (node.classList.contains('no-print')) return false;
        }
        return true;
      }
    });

    // Create PDF (A4 size)
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    // Calculate image dimensions with margins
    const margin = 10; // 10mm margin
    const imgWidth = pdfWidth - margin * 2;

    // Get image dimensions from the data URL
    const imgDimensions = await getImageDimensions(dataUrl);
    const aspectRatio = imgDimensions.height / imgDimensions.width;
    const imgHeight = imgWidth * aspectRatio;

    // Add image to first page
    let heightLeft = imgHeight;
    let position = margin;

    pdf.addImage(dataUrl, 'PNG', margin, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight - margin * 2;

    // Add more pages if content is taller than one page
    while (heightLeft > 0) {
      position = heightLeft - imgHeight + margin;
      pdf.addPage();
      pdf.addImage(dataUrl, 'PNG', margin, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight - margin * 2;
    }

    pdf.save(`${filename}.pdf`);
  } catch (error) {
    console.error('PDF generation error:', error);
    throw new Error(
      error instanceof Error ? error.message : 'Failed to generate PDF'
    );
  }
}

/**
 * Helper: Get image dimensions from a data URL
 */
function getImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.width, height: img.height });
    };
    img.onerror = reject;
    img.src = dataUrl;
  });
}

/**
 * Trigger browser print dialog
 */
export function printInvoice(): void {
  window.print();
}