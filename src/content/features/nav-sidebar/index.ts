import { scanUserMessages, getConversationContainer, MessageEntry } from './message-scanner';
import { createSidebar, updateSidebarMessages, setActiveItem, findActiveMessage, destroySidebar } from './sidebar-ui';
import { watchContainer } from '../../core/dom-observer';

export async function initNavSidebar(): Promise<() => void> {
  const cleanups: (() => void)[] = [];
  let currentMessages: MessageEntry[] = [];
  let containerCleanup: (() => void) | null = null;

  await createSidebar();

  function refreshMessages(): void {
    currentMessages = scanUserMessages();
    updateSidebarMessages(currentMessages);
  }

  // Retry scan until messages appear (Claude loads content dynamically)
  let retryCount = 0;
  const tryRefresh = () => {
    refreshMessages();
    if (currentMessages.length === 0 && retryCount < 15) {
      retryCount++;
      setTimeout(tryRefresh, 800);
    }
  };
  tryRefresh();

  // Watch conversation container for new messages
  function setupContainerWatch(): void {
    // Clean up previous container watcher
    if (containerCleanup) {
      containerCleanup();
      containerCleanup = null;
    }
    const container = getConversationContainer();
    if (container) {
      containerCleanup = watchContainer(container, refreshMessages, 500);
    }
  }
  setupContainerWatch();

  // Fallback body observer for when container appears later
  const stopBodyWatch = watchContainer(document.body, () => {
    if (currentMessages.length === 0) {
      const container = getConversationContainer();
      if (container) {
        refreshMessages();
        setupContainerWatch();
      }
    }
  }, 2000);
  cleanups.push(stopBodyWatch);

  // Track scroll position to highlight active dot
  const onScroll = () => {
    if (currentMessages.length > 0) {
      const active = findActiveMessage(currentMessages);
      if (active >= 0) setActiveItem(active);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanups.push(() => window.removeEventListener('scroll', onScroll));

  // --- SPA Navigation Detection ---
  // Use URL polling as the most reliable method for Claude's SPA routing.
  // history.pushState patching alone misses some navigation methods.
  let lastUrl = location.href;

  const onNavigate = () => {
    lastUrl = location.href;
    retryCount = 0;
    // Reset and re-scan after new conversation loads
    currentMessages = [];
    updateSidebarMessages([]);
    setTimeout(() => {
      setupContainerWatch();
      tryRefresh();
    }, 800);
  };

  // Poll URL every 500ms
  const urlPollId = setInterval(() => {
    if (location.href !== lastUrl) {
      onNavigate();
    }
  }, 500);
  cleanups.push(() => clearInterval(urlPollId));

  // Also listen to popstate for back/forward
  window.addEventListener('popstate', () => {
    if (location.href !== lastUrl) onNavigate();
  });
  cleanups.push(() => window.removeEventListener('popstate', onNavigate));

  return () => {
    if (containerCleanup) containerCleanup();
    destroySidebar();
    cleanups.forEach((fn) => fn());
  };
}
