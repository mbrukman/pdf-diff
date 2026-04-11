import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.js?url';

// Setup worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

/**
 * Extracts all text from a given PDF File object.
 * @param {File} file 
 * @returns {Promise<string>}
 */
export async function extractTextFromFile(file) {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDocument = await loadingTask.promise;

    let fullText = '';

    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
      const page = await pdfDocument.getPage(pageNum);
      const textContent = await page.getTextContent();
      
      // Attempting to reconstruct text somewhat preserving newlines based on Y coordinates
      let lastY = -1;
      let pageStr = '';

      for (const item of textContent.items) {
        if (lastY !== item.transform[5] && lastY !== -1) {
          pageStr += '\n';
        }
        pageStr += item.str;
        lastY = item.transform[5];
      }
      
      fullText += pageStr + '\n\n--- Page ' + pageNum + ' ---\n\n';
    }

    return fullText;
  } catch (error) {
    console.error('Error extracting PDF text:', error);
    throw new Error('Failed to parse PDF document.');
  }
}
