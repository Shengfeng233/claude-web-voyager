import './content.css';
import { initEquationCopy } from './features/equation-copy';
import { initNavSidebar } from './features/nav-sidebar';
import { initSavedPrompts } from './features/saved-prompts';
import { getSettings, onSettingsChange } from './core/storage';

const FEATURE_DELAY = 100;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const settings = await getSettings();
  const cleanups: (() => void)[] = [];

  // Feature 1: Equation Copy
  if (settings.equationCopyEnabled) {
    try {
      const cleanup = await initEquationCopy();
      cleanups.push(cleanup);
    } catch (err) {
      console.error('Claude Enhance: Failed to init equation copy', err);
    }
  }

  await delay(FEATURE_DELAY);

  // Feature 2: Navigation Sidebar
  if (settings.navSidebarEnabled) {
    try {
      const cleanup = await initNavSidebar();
      cleanups.push(cleanup);
    } catch (err) {
      console.error('Claude Enhance: Failed to init nav sidebar', err);
    }
  }

  await delay(FEATURE_DELAY);

  // Feature 3: Saved Prompts
  if (settings.savedPromptsEnabled) {
    try {
      const cleanup = await initSavedPrompts();
      cleanups.push(cleanup);
    } catch (err) {
      console.error('Claude Enhance: Failed to init saved prompts', err);
    }
  }

  // Listen for settings changes (feature toggles from popup)
  const stopListening = onSettingsChange(() => {
    // Reload the extension features by cleaning up and re-initializing
    cleanups.forEach((fn) => fn());
    cleanups.length = 0;
    // Re-init after a short delay
    setTimeout(() => main(), 500);
  });
  cleanups.push(stopListening);

  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    cleanups.forEach((fn) => fn());
  });
}

main().catch((err) => {
  console.error('Claude Enhance: Initialization failed', err);
});
