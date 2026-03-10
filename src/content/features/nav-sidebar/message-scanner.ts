import { SELECTORS, queryFirst, queryAllCombined } from '../../core/selectors';

export interface MessageEntry {
  element: HTMLElement;
  preview: string;
  index: number;
}

/** Find all user messages in the current conversation */
export function scanUserMessages(): MessageEntry[] {
  // Strategy 1: Direct user message selectors
  let userMessages = queryAllCombined(SELECTORS.userMessage);

  // Strategy 2: Find message turns that do NOT have the feedback button
  // (feedback button only appears on assistant messages)
  if (userMessages.length === 0) {
    userMessages = findUserMessagesByFeedbackButton();
  }

  // Strategy 3: Heuristic based on class names and DOM structure
  if (userMessages.length === 0) {
    userMessages = findUserMessagesByHeuristic();
  }

  // Sort by document order (vertical position)
  userMessages.sort((a, b) => {
    const posA = a.getBoundingClientRect().top;
    const posB = b.getBoundingClientRect().top;
    return posA - posB;
  });

  return userMessages.map((el, index) => ({
    element: el,
    preview: extractPreview(el),
    index,
  }));
}

/** Extract a short preview from a message element */
function extractPreview(el: HTMLElement): string {
  const text = el.textContent?.trim().replace(/\s+/g, ' ') || '';
  if (text.length <= 80) return text;
  return text.substring(0, 77) + '...';
}

/**
 * Find user messages by checking which message turns lack the
 * "Give positive feedback" button (only assistant messages have it).
 */
function findUserMessagesByFeedbackButton(): HTMLElement[] {
  const results: HTMLElement[] = [];
  const actionGroups = document.querySelectorAll(SELECTORS.messageActions);

  for (const group of actionGroups) {
    const hasFeedback = group.querySelector(SELECTORS.feedbackButton);
    if (!hasFeedback) {
      // This is a user message turn - find the message content
      // Walk up to the turn container, then find the text content
      const turnContainer = group.parentElement;
      if (turnContainer) {
        results.push(turnContainer);
      }
    }
  }

  return results;
}

/** Heuristic: find elements that look like user messages */
function findUserMessagesByHeuristic(): HTMLElement[] {
  const results: HTMLElement[] = [];

  // Look inside the conversation container
  const container = getConversationContainer();
  if (!container) return results;

  // Walk through direct children of the container and check each
  const children = container.children;
  for (let i = 0; i < children.length; i++) {
    const child = children[i] as HTMLElement;
    if (!child.textContent?.trim()) continue;

    // Check class names for user/human indicators
    const classes = child.className || '';
    const innerHTML = child.innerHTML || '';

    // Has font-user-message class somewhere inside
    if (child.querySelector('.font-user-message') || classes.includes('font-user-message')) {
      results.push(child.querySelector('.font-user-message') || child);
      continue;
    }

    // Has data-testid containing "user"
    const userEl = child.querySelector('[data-testid*="user"]');
    if (userEl) {
      results.push(userEl as HTMLElement);
      continue;
    }

    // Does NOT contain font-claude-response (so it's likely a user turn)
    if (!innerHTML.includes('font-claude-response') &&
        !child.querySelector('.font-claude-response') &&
        !child.querySelector(SELECTORS.feedbackButton)) {
      // Verify it has actual text content (not just UI elements)
      const textLen = child.textContent?.trim().length || 0;
      if (textLen > 0 && textLen < 5000) {
        results.push(child);
      }
    }
  }

  return results;
}

/** Get the scrollable conversation container */
export function getConversationContainer(): HTMLElement | null {
  return queryFirst(SELECTORS.conversationContainer);
}
