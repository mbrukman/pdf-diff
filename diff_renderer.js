// Copyright 2026 Misha Brukman
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//      http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import * as Diff from 'diff';

/**
 * Computes difference and renders side-by-side text with context hunks
 * @param {string} oldText
 * @param {string} newText
 * @param {HTMLElement} leftContainer HTML node for the original (base) file
 * @param {HTMLElement} rightContainer HTML node for the modified file
 */
export function renderDiff(oldText, newText, leftContainer, rightContainer) {
  // Clear containers
  leftContainer.innerHTML = '';
  rightContainer.innerHTML = '';

  // Identical check
  if (oldText === newText) {
    const msgL = document.createElement('div');
    msgL.className = 'identical-message';
    msgL.textContent = 'Files are identical. No differences to show.';
    leftContainer.appendChild(msgL);

    const msgR = document.createElement('div');
    msgR.className = 'identical-message';
    msgR.textContent = 'Files are identical. No differences to show.';
    rightContainer.appendChild(msgR);
    return;
  }

  // Use diffWords for reading dense text optimally
  const diffs = Diff.diffWords(oldText, newText);
  const contextSize = 15; // Number of words for context

  const hunks = getHunks(diffs, contextSize);

  // We build document fragments to avoid constant reflows
  const leftFrag = document.createDocumentFragment();
  const rightFrag = document.createDocumentFragment();

  // Pre-calculate character offsets for oldText to find headers
  let currentOldOffset = 0;
  const diffData = diffs.map(part => {
    const data = {
      ...part,
      oldOffset: currentOldOffset
    };
    if (!part.added) {
      currentOldOffset += part.value.length;
    }
    return data;
  });

  hunks.forEach((hunk, hunkIdx) => {
    // Add separator if not the first hunk
    if (hunkIdx > 0) {
      addSeparator(leftFrag);
      addSeparator(rightFrag);
    }

    // Find closest headers for this hunk using the base text
    const firstChangePart = hunk.parts.find(p => p.added || p.removed);
    const hunkStartOffset = diffData[diffs.indexOf(firstChangePart)].oldOffset;
    const headers = findClosestHeaders(oldText, hunkStartOffset);

    if (headers.length > 0) {
      addHeaders(leftFrag, headers);
      addHeaders(rightFrag, headers);
    }

    // Render hunk parts
    hunk.parts.forEach(part => {
      const textNode = document.createTextNode(part.value);

      if (part.added) {
        const ins = document.createElement('ins');
        ins.appendChild(textNode);
        rightFrag.appendChild(ins);
      } else if (part.removed) {
        const del = document.createElement('del');
        del.appendChild(textNode);
        leftFrag.appendChild(del);
      } else {
        const spanL = document.createElement('span');
        spanL.className = 'context-text';
        spanL.appendChild(textNode.cloneNode(true));

        const spanR = document.createElement('span');
        spanR.className = 'context-text';
        spanR.appendChild(textNode.cloneNode(true));

        leftFrag.appendChild(spanL);
        rightFrag.appendChild(spanR);
      }
    });
  });

  leftContainer.appendChild(leftFrag);
  rightContainer.appendChild(rightFrag);
}

/**
 * Groups diff parts into hunks with context, splitting large identical parts if necessary.
 */
function getHunks(diffs, contextSize) {
  // First, normalize diffs by splitting any single unchanged part that is too long
  const normalizedDiffs = [];
  diffs.forEach(part => {
    if (part.added || part.removed || part.value.length < 200) {
      // Small or changed parts stay as is
      normalizedDiffs.push(part);
    } else {
      // Check word count for large unchanged parts
      const words = part.value.match(/(\s+|\S+)/g) || [];
      if (words.length > contextSize * 3) {
        // Split into start context, middle, and end context
        const startPart = { value: words.slice(0, contextSize * 2).join('') };
        const midPart = { value: '...', isGap: true }; // Marker for gap
        const endPart = { value: words.slice(-contextSize * 2).join('') };
        normalizedDiffs.push(startPart, midPart, endPart);
      } else {
        normalizedDiffs.push(part);
      }
    }
  });

  const hunks = [];
  let currentHunk = null;

  normalizedDiffs.forEach((part, index) => {
    if (part.added || part.removed) {
      if (!currentHunk) {
        // Find a safe start index, avoiding gaps
        let start = Math.max(0, index - contextSize);
        // If we skipped a gap, start after the gap
        for (let i = index; i >= start; i--) {
          if (normalizedDiffs[i]?.isGap) {
            start = i + 1;
            break;
          }
        }
        currentHunk = {
          startIndex: start,
          parts: normalizedDiffs.slice(start, index + 1)
        };
      } else {
        currentHunk.parts.push(part);
      }
    } else if (part.isGap) {
      if (currentHunk) {
        // Close current hunk before a gap
        hunks.push(currentHunk);
        currentHunk = null;
      }
    } else {
      if (currentHunk) {
        currentHunk.parts.push(part);

        // Look ahead for next change
        let nextChangeIndex = -1;
        for (let i = index + 1; i < normalizedDiffs.length; i++) {
          if (normalizedDiffs[i].added || normalizedDiffs[i].removed) {
            nextChangeIndex = i;
            break;
          }
          if (normalizedDiffs[i].isGap) break; // Gap forced end of context
        }

        if (nextChangeIndex === -1 || nextChangeIndex > index + contextSize) {
          // Close hunk and trimm
          hunks.push(currentHunk);
          currentHunk = null;
        }
      }
    }
  });

  if (currentHunk) {
    hunks.push(currentHunk);
  }

  return hunks;
}

function findClosestHeaders(text, offset) {
  const textBefore = text.slice(0, offset);
  const lines = textBefore.split('\n').reverse();
  const headers = [];
  // Regex for section headers: Numbered (1.1), "SECTION", "Chapter", or short All-Caps lines
  const headerRegex = /^(?:[0-9]+(?:\.[0-9]+)*\s+[A-Z]|SECTION\s+[IVX0-9]+|Chapter\s+[0-9]+|^[A-Z][A-Z\s,]{5,30}$)/;

  for (const line of lines) {
    const trimmed = line.trim();
    if (headerRegex.test(trimmed)) {
      headers.unshift(trimmed); // Keep order correct (closer header last in unshift?) wait unshift adds to start.
      // If we unshift, the last found (closest) will be at index 0. Actually we want them in logical order.
      // closest 1 or 2.
      if (headers.length >= 2) break;
    }
  }
  return headers;
}

function addSeparator(fragment) {
  const sep = document.createElement('div');
  sep.className = 'diff-hunk-separator';
  sep.textContent = '...';
  fragment.appendChild(sep);
}

function addHeaders(fragment, headers) {
  headers.forEach(headerText => {
    const h = document.createElement('div');
    h.className = 'diff-section-header';
    h.textContent = headerText;
    fragment.appendChild(h);
  });
}
