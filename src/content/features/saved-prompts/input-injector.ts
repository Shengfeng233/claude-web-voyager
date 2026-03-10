import { SELECTORS, queryFirst } from '../../core/selectors';

/** Insert text into Claude's contenteditable input */
export function insertPromptText(text: string): boolean {
  const inputEl = queryFirst(SELECTORS.inputArea);
  if (!inputEl) {
    console.warn('Claude Enhance: Could not find input area');
    return false;
  }

  inputEl.focus();

  // Method 1: execCommand (works with ProseMirror/React state sync)
  const success = document.execCommand('insertText', false, text);
  if (success) return true;

  // Method 2: InputEvent dispatch
  try {
    const event = new InputEvent('beforeinput', {
      inputType: 'insertText',
      data: text,
      bubbles: true,
      cancelable: true,
    });
    inputEl.dispatchEvent(event);

    // Also fire the input event
    inputEl.dispatchEvent(new InputEvent('input', {
      inputType: 'insertText',
      data: text,
      bubbles: true,
    }));
    return true;
  } catch {
    // Method 3: Direct text content + events (last resort)
    try {
      inputEl.textContent = text;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch {
      console.error('Claude Enhance: All input injection methods failed');
      return false;
    }
  }
}
