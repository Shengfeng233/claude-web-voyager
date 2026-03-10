import { MessageEntry } from './message-scanner';

const TIMELINE_ID = 'claude-enhance-timeline';

let timelineEl: HTMLElement | null = null;
let tooltipEl: HTMLElement | null = null;
let activeIndex = -1;

/** Create the dot timeline on the right edge */
export async function createSidebar(): Promise<void> {
  if (document.getElementById(TIMELINE_ID)) return;

  timelineEl = document.createElement('div');
  timelineEl.id = TIMELINE_ID;
  timelineEl.className = 'claude-enhance-timeline';
  document.body.appendChild(timelineEl);

  // Shared tooltip element
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'claude-enhance-timeline-tooltip';
  document.body.appendChild(tooltipEl);
}

/** Update the timeline dots */
export function updateSidebarMessages(messages: MessageEntry[]): void {
  if (!timelineEl) return;
  timelineEl.innerHTML = '';

  messages.forEach((msg, i) => {
    const dot = document.createElement('div');
    dot.className = 'claude-enhance-timeline-dot';
    if (i === activeIndex) dot.classList.add('active');

    dot.addEventListener('click', () => {
      scrollToElement(msg.element);
      setActiveItem(i);
    });

    dot.addEventListener('mouseenter', () => {
      showTooltip(dot, msg.preview);
    });

    dot.addEventListener('mouseleave', () => {
      hideTooltip();
    });

    timelineEl!.appendChild(dot);
  });
}

/** Highlight the active dot */
export function setActiveItem(index: number): void {
  activeIndex = index;
  if (!timelineEl) return;

  const dots = timelineEl.querySelectorAll('.claude-enhance-timeline-dot');
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
}

/** Find which message is closest to the current scroll position */
export function findActiveMessage(messages: MessageEntry[]): number {
  if (messages.length === 0) return -1;

  const viewportTop = window.scrollY + 150;

  for (let i = messages.length - 1; i >= 0; i--) {
    const rect = messages[i].element.getBoundingClientRect();
    if (rect.top + window.scrollY <= viewportTop) {
      return i;
    }
  }
  return 0;
}

/** Scroll to element with offset for the sticky header */
function scrollToElement(el: HTMLElement): void {
  const HEADER_OFFSET = 70; // Claude's sticky header height + padding
  const rect = el.getBoundingClientRect();
  const scrollTarget = rect.top + window.scrollY - HEADER_OFFSET;

  // Find the scrollable container (could be window or a parent element)
  const scrollable = findScrollableParent(el);
  if (scrollable && scrollable !== document.documentElement) {
    const containerRect = scrollable.getBoundingClientRect();
    const targetOffset = rect.top - containerRect.top + scrollable.scrollTop - HEADER_OFFSET;
    scrollable.scrollTo({ top: targetOffset, behavior: 'smooth' });
  } else {
    window.scrollTo({ top: scrollTarget, behavior: 'smooth' });
  }
}

/** Walk up the DOM to find the nearest scrollable parent */
function findScrollableParent(el: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = el.parentElement;
  while (node) {
    const overflow = getComputedStyle(node).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && node.scrollHeight > node.clientHeight) {
      return node;
    }
    node = node.parentElement;
  }
  return document.documentElement;
}

function showTooltip(anchor: HTMLElement, text: string): void {
  if (!tooltipEl) return;
  tooltipEl.textContent = text;
  tooltipEl.classList.add('visible');

  const rect = anchor.getBoundingClientRect();
  tooltipEl.style.top = `${rect.top + rect.height / 2}px`;
  tooltipEl.style.right = `${window.innerWidth - rect.left + 8}px`;
  tooltipEl.style.transform = 'translateY(-50%)';
}

function hideTooltip(): void {
  if (!tooltipEl) return;
  tooltipEl.classList.remove('visible');
}

/** Remove all timeline elements */
export function destroySidebar(): void {
  timelineEl?.remove();
  tooltipEl?.remove();
  timelineEl = null;
  tooltipEl = null;
  activeIndex = -1;
}
