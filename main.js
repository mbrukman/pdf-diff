import './style.css';
import { extractTextFromFile } from './pdf_extractor';
import { renderDiff } from './diff_renderer';

// DOM Elements
const baseInput = document.getElementById('base-pdf');
const modifiedInput = document.getElementById('modified-pdf');
const baseFilename = document.getElementById('base-filename');
const modifiedFilename = document.getElementById('modified-filename');
const compareBtn = document.getElementById('compare-btn');

const loadingOverlay = document.getElementById('loading');
const errorBanner = document.getElementById('error-message');
const diffOutput = document.getElementById('diff-output');
const diffLeft = document.getElementById('diff-left');
const diffRight = document.getElementById('diff-right');

let baseFile = null;
let modifiedFile = null;

// UI State Updates
function updateFileState() {
  if (baseInput.files.length > 0) {
    baseFile = baseInput.files[0];
    baseFilename.textContent = baseFile.name;
    baseFilename.style.color = 'var(--text-primary)';
  } else {
    baseFile = null;
    baseFilename.textContent = 'No file selected';
    baseFilename.style.color = 'var(--text-secondary)';
  }

  if (modifiedInput.files.length > 0) {
    modifiedFile = modifiedInput.files[0];
    modifiedFilename.textContent = modifiedFile.name;
    modifiedFilename.style.color = 'var(--text-primary)';
  } else {
    modifiedFile = null;
    modifiedFilename.textContent = 'No file selected';
    modifiedFilename.style.color = 'var(--text-secondary)';
  }

  // Enable compare button if both exist
  compareBtn.disabled = !(baseFile && modifiedFile);
}

function showError(msg) {
  errorBanner.textContent = msg;
  errorBanner.classList.remove('hidden');
  loadingOverlay.classList.add('hidden');
}

function hideError() {
  errorBanner.classList.add('hidden');
}

// Event Listeners
baseInput.addEventListener('change', updateFileState);
modifiedInput.addEventListener('change', updateFileState);

compareBtn.addEventListener('click', async () => {
  if (!baseFile || !modifiedFile) return;

  // UI loading transition
  hideError();
  diffOutput.classList.add('hidden');
  loadingOverlay.classList.remove('hidden');
  compareBtn.disabled = true;

  try {
    // Phase 1: Parse the texts (done in parallel for speed)
    const [baseText, modifiedText] = await Promise.all([
      extractTextFromFile(baseFile),
      extractTextFromFile(modifiedFile)
    ]);

    // Phase 2: Compute and render diff
    // Small timeout ensures the DOM paints the loading state correctly before locking thread w/ diff
    setTimeout(() => {
      renderDiff(baseText, modifiedText, diffLeft, diffRight);
      
      // Phase 3: Show result
      loadingOverlay.classList.add('hidden');
      diffOutput.classList.remove('hidden');
      compareBtn.disabled = false;
    }, 50);

  } catch (error) {
    console.error(error);
    showError("Failed to extract or compare documents. " + error.message);
    compareBtn.disabled = false;
  }
});
