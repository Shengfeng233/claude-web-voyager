export interface SavedPrompt {
  id: string;
  title: string;
  content: string;
  category: string;
  createdAt: number;
  updatedAt: number;
}

export interface ExtensionSettings {
  equationCopyEnabled: boolean;
  navSidebarEnabled: boolean;
  savedPromptsEnabled: boolean;
}

export const DEFAULT_SETTINGS: ExtensionSettings = {
  equationCopyEnabled: true,
  navSidebarEnabled: true,
  savedPromptsEnabled: true,
};

export const DEFAULT_CATEGORIES = ['General', 'Code', 'Writing', 'Analysis'];
