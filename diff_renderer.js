import * as Diff from 'diff';

/**
 * Computes difference and renders side-by-side text
 * @param {string} oldText 
 * @param {string} newText 
 * @param {HTMLElement} leftContainer HTML node for the original (base) file
 * @param {HTMLElement} rightContainer HTML node for the modified file
 */
export function renderDiff(oldText, newText, leftContainer, rightContainer) {
  // Clear containers
  leftContainer.innerHTML = '';
  rightContainer.innerHTML = '';

  // Use diffWords for reading dense text optimally
  const diffs = Diff.diffWords(oldText, newText);

  // We build document fragments to avoid constant reflows
  const leftFrag = document.createDocumentFragment();
  const rightFrag = document.createDocumentFragment();

  diffs.forEach(part => {
    // Create text nodes or elements based on the diff state
    const textNode = document.createTextNode(part.value);
    
    if (part.added) {
      // Added text only goes to the right container
      const ins = document.createElement('ins');
      ins.appendChild(textNode);
      rightFrag.appendChild(ins);
    } else if (part.removed) {
      // Removed text only goes to the left container
      const del = document.createElement('del');
      del.appendChild(textNode);
      leftFrag.appendChild(del);
    } else {
      // Unchanged text goes to both
      const spanL = document.createElement('span');
      spanL.appendChild(textNode.cloneNode(true));
      
      const spanR = document.createElement('span');
      spanR.appendChild(textNode.cloneNode(true));

      leftFrag.appendChild(spanL);
      rightFrag.appendChild(spanR);
    }
  });

  leftContainer.appendChild(leftFrag);
  rightContainer.appendChild(rightFrag);
}
