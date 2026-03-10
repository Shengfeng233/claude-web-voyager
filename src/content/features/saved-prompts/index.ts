import { SELECTORS } from '../../core/selectors';
import { waitForElement } from '../../core/dom-observer';
import { showPromptPanel, hidePromptPanel } from './prompt-panel';

const TRIGGER_ID = 'claude-enhance-prompt-trigger';

export async function initSavedPrompts(): Promise<() => void> {
  const cleanups: (() => void)[] = [];

  // Wait for the input area to appear
  try {
    await waitForElement(SELECTORS.inputArea);
  } catch {
    console.warn('Claude Enhance: Input area not found, saved prompts disabled');
    return () => {};
  }

  injectTriggerButton();

  // Poll for URL changes to re-inject trigger after SPA navigation
  let lastUrl = location.href;
  const urlPollId = setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      hidePromptPanel();
      // Wait for new page to render, then re-inject if needed
      setTimeout(() => {
        const existing = document.getElementById(TRIGGER_ID);
        // Remove stale trigger (its parent may have been unmounted by React)
        if (existing && !document.body.contains(existing)) {
          existing.remove();
        }
        if (!document.getElementById(TRIGGER_ID)) {
          injectTriggerButton();
        }
      }, 1000);
    }
  }, 500);
  cleanups.push(() => clearInterval(urlPollId));

  cleanups.push(() => {
    document.getElementById(TRIGGER_ID)?.remove();
    hidePromptPanel();
  });

  return () => cleanups.forEach((fn) => fn());
}

function injectTriggerButton(): void {
  if (document.getElementById(TRIGGER_ID)) return;

  const trigger = document.createElement('button');
  trigger.id = TRIGGER_ID;
  trigger.className = 'claude-enhance-prompt-trigger';
  trigger.innerHTML = '⚡';
  trigger.title = 'Saved Prompts';

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    showPromptPanel(trigger);
  });

  // Try to find the input container and inject the button near it
  const inputArea = document.querySelector(SELECTORS.inputArea[0]) ||
    document.querySelector(SELECTORS.inputArea[1]) ||
    document.querySelector(SELECTORS.inputArea[2]);

  if (inputArea) {
    const form = inputArea.closest('form') || inputArea.closest('fieldset') || inputArea.parentElement;
    if (form) {
      form.style.position = 'relative';
      form.appendChild(trigger);
      return;
    }
  }

  // Fallback: fixed position on screen
  trigger.classList.add('fixed-position');
  document.body.appendChild(trigger);
}
