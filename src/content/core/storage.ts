import { ExtensionSettings, SavedPrompt, DEFAULT_SETTINGS, DEFAULT_CATEGORIES } from '../types';

const KEYS = {
  settings: 'claude_enhance_settings',
  prompts: 'claude_enhance_prompts',
  categories: 'claude_enhance_categories',
  sidebarVisible: 'claude_enhance_sidebar_visible',
};

// --- Settings (sync storage, cross-device) ---

export async function getSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.sync.get(KEYS.settings);
  return { ...DEFAULT_SETTINGS, ...(result[KEYS.settings] || {}) };
}

export async function saveSettings(settings: Partial<ExtensionSettings>): Promise<void> {
  const current = await getSettings();
  await chrome.storage.sync.set({ [KEYS.settings]: { ...current, ...settings } });
}

// --- Prompts (local storage) ---

export async function getPrompts(): Promise<SavedPrompt[]> {
  const result = await chrome.storage.local.get(KEYS.prompts);
  return result[KEYS.prompts] || [];
}

export async function savePrompts(prompts: SavedPrompt[]): Promise<void> {
  await chrome.storage.local.set({ [KEYS.prompts]: prompts });
}

export async function getCategories(): Promise<string[]> {
  const result = await chrome.storage.local.get(KEYS.categories);
  return result[KEYS.categories] || DEFAULT_CATEGORIES;
}

export async function saveCategories(categories: string[]): Promise<void> {
  await chrome.storage.local.set({ [KEYS.categories]: categories });
}

// --- Sidebar state ---

export async function getSidebarVisible(): Promise<boolean> {
  const result = await chrome.storage.local.get(KEYS.sidebarVisible);
  return result[KEYS.sidebarVisible] ?? true;
}

export async function setSidebarVisible(visible: boolean): Promise<void> {
  await chrome.storage.local.set({ [KEYS.sidebarVisible]: visible });
}

// --- Listen for settings changes ---

export function onSettingsChange(callback: (settings: ExtensionSettings) => void): () => void {
  const listener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
    if (changes[KEYS.settings]) {
      callback(changes[KEYS.settings].newValue);
    }
  };
  chrome.storage.sync.onChanged.addListener(listener);
  return () => chrome.storage.sync.onChanged.removeListener(listener);
}
