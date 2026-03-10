// All Claude.ai DOM selectors centralized here.
// When Claude updates its DOM, only this file needs changing.

export const SELECTORS = {
  // KaTeX equations (stable - from KaTeX library, not Claude-specific)
  katexElement: 'span.katex',
  katexAnnotation: 'annotation[encoding="application/x-tex"]',
  katexHtml: 'span.katex-html',
  katexDisplay: 'span.katex-display',

  // Conversation container
  conversationContainer: [
    'div[data-test-render-count]',
    'div[class*="flex-1"][class*="flex-col"][class*="gap-3"][class*="max-w-3xl"]',
    'main > div > div',
  ],

  // User messages (data-testid is most stable)
  userMessage: [
    'div[data-testid="user-message"]',
    '.font-user-message',
  ],

  // Claude/assistant messages
  assistantMessage: [
    '.font-claude-response',
  ],

  // Message action groups (present on each turn)
  messageActions: '[role="group"][aria-label="Message actions"]',

  // Feedback button (only on assistant messages - used to distinguish)
  feedbackButton: 'button[aria-label="Give positive feedback"]',

  // Input area (cascading)
  inputArea: [
    'div[contenteditable="true"].ProseMirror',
    'div[contenteditable="true"][data-placeholder]',
    'div[contenteditable="true"]',
  ],

  // Input container (parent of input area, for button injection)
  inputContainer: [
    'form',
    'fieldset',
  ],

  // Send button
  sendButton: [
    'button[data-testid="send-button"]',
    'button[aria-label*="Send"]',
    'button[aria-label*="send"]',
  ],
};

/** Try selectors in order, return first match */
export function queryFirst(
  selectors: string | string[],
  root: ParentNode = document
): HTMLElement | null {
  const sels = Array.isArray(selectors) ? selectors : [selectors];
  for (const sel of sels) {
    const el = root.querySelector(sel);
    if (el) return el as HTMLElement;
  }
  return null;
}

/** Try selector arrays in order, return all matches from first successful selector */
export function queryAllFirst(
  selectors: string | string[],
  root: ParentNode = document
): HTMLElement[] {
  const sels = Array.isArray(selectors) ? selectors : [selectors];
  for (const sel of sels) {
    const els = root.querySelectorAll(sel);
    if (els.length > 0) return Array.from(els) as HTMLElement[];
  }
  return [];
}

/** Try all selectors and return combined results (deduped) */
export function queryAllCombined(
  selectors: string | string[],
  root: ParentNode = document
): HTMLElement[] {
  const sels = Array.isArray(selectors) ? selectors : [selectors];
  const seen = new Set<Element>();
  const results: HTMLElement[] = [];
  for (const sel of sels) {
    root.querySelectorAll(sel).forEach((el) => {
      if (!seen.has(el)) {
        seen.add(el);
        results.push(el as HTMLElement);
      }
    });
  }
  return results;
}
