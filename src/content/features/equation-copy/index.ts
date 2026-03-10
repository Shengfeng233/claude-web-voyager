import { SELECTORS } from '../../core/selectors';
import { watchForNew } from '../../core/dom-observer';
import { extractLatex, isDisplayEquation, wrapLatex } from './latex-extractor';

const HIGHLIGHT_CLASS = 'claude-enhance-eq-highlight';
const TOAST_ID = 'claude-enhance-eq-toast';

export async function initEquationCopy(): Promise<() => void> {
  const cleanups: (() => void)[] = [];

  const stopWatching = watchForNew(
    SELECTORS.katexElement,
    (katexEl) => {
      katexEl.style.cursor = 'pointer';

      const onClick = async (e: MouseEvent) => {
        e.stopPropagation();

        const latex = extractLatex(katexEl);
        if (!latex) return;

        const display = isDisplayEquation(katexEl);
        const wrapped = wrapLatex(latex, display);

        try {
          await navigator.clipboard.writeText(wrapped);
          showCopyFeedback(katexEl);
        } catch (err) {
          console.error('Claude Enhance: Copy failed', err);
        }
      };

      katexEl.addEventListener('click', onClick);
      cleanups.push(() => katexEl.removeEventListener('click', onClick));
    }
  );

  cleanups.push(stopWatching);

  return () => {
    removeToast();
    cleanups.forEach((fn) => fn());
  };
}

function showCopyFeedback(katexEl: HTMLElement): void {
  // Highlight the equation
  katexEl.classList.add(HIGHLIGHT_CLASS);

  // Show toast near the equation
  removeToast();
  const toast = document.createElement('div');
  toast.id = TOAST_ID;
  toast.className = 'claude-enhance-eq-toast';
  toast.innerHTML = '<span class="claude-enhance-eq-toast-check">&#10003;</span> Formula copied';
  document.body.appendChild(toast);

  // Position toast near the equation
  const rect = katexEl.getBoundingClientRect();
  toast.style.top = `${rect.top + window.scrollY - 6}px`;
  toast.style.left = `${rect.right + window.scrollX + 12}px`;

  // If it overflows right, put it above
  const toastRect = toast.getBoundingClientRect();
  if (toastRect.right > window.innerWidth - 8) {
    toast.style.left = '';
    toast.style.right = '16px';
    toast.style.top = `${rect.top + window.scrollY - toastRect.height - 8}px`;
  }

  // Auto-dismiss
  setTimeout(() => {
    katexEl.classList.remove(HIGHLIGHT_CLASS);
    removeToast();
  }, 1800);
}

function removeToast(): void {
  document.getElementById(TOAST_ID)?.remove();
}
