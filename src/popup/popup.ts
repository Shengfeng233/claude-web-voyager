import { SavedPrompt, ExtensionSettings, DEFAULT_SETTINGS, DEFAULT_CATEGORIES } from '../content/types';

// --- Settings ---

async function loadSettings(): Promise<ExtensionSettings> {
  const result = await chrome.storage.sync.get('claude_enhance_settings');
  return { ...DEFAULT_SETTINGS, ...(result['claude_enhance_settings'] || {}) };
}

async function saveSetting(key: keyof ExtensionSettings, value: boolean): Promise<void> {
  const settings = await loadSettings();
  settings[key] = value;
  await chrome.storage.sync.set({ claude_enhance_settings: settings });
}

// --- Prompts ---

async function loadPrompts(): Promise<SavedPrompt[]> {
  const result = await chrome.storage.local.get('claude_enhance_prompts');
  return result['claude_enhance_prompts'] || [];
}

async function savePromptsList(prompts: SavedPrompt[]): Promise<void> {
  await chrome.storage.local.set({ claude_enhance_prompts: prompts });
}

// --- DOM helpers ---

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

// --- Init ---

document.addEventListener('DOMContentLoaded', async () => {
  // Load and apply settings
  const settings = await loadSettings();

  const toggleEq = $<HTMLInputElement>('toggle-equation');
  const toggleSidebar = $<HTMLInputElement>('toggle-sidebar');
  const togglePrompts = $<HTMLInputElement>('toggle-prompts');

  toggleEq.checked = settings.equationCopyEnabled;
  toggleSidebar.checked = settings.navSidebarEnabled;
  togglePrompts.checked = settings.savedPromptsEnabled;

  toggleEq.addEventListener('change', () => saveSetting('equationCopyEnabled', toggleEq.checked));
  toggleSidebar.addEventListener('change', () => saveSetting('navSidebarEnabled', toggleSidebar.checked));
  togglePrompts.addEventListener('change', () => saveSetting('savedPromptsEnabled', togglePrompts.checked));

  // Load prompts
  await renderPrompts();

  // Add prompt form
  const form = $('prompt-form');
  const btnAdd = $('btn-add-prompt');
  const btnSave = $('btn-save');
  const btnCancel = $('btn-cancel');

  let editingId: string | null = null;

  btnAdd.addEventListener('click', () => {
    editingId = null;
    $<HTMLInputElement>('form-title').value = '';
    $<HTMLTextAreaElement>('form-content').value = '';
    $<HTMLInputElement>('form-category').value = '';
    form.classList.remove('hidden');
    btnAdd.classList.add('hidden');
  });

  btnCancel.addEventListener('click', () => {
    form.classList.add('hidden');
    btnAdd.classList.remove('hidden');
  });

  btnSave.addEventListener('click', async () => {
    const title = $<HTMLInputElement>('form-title').value.trim();
    const content = $<HTMLTextAreaElement>('form-content').value.trim();
    const category = $<HTMLInputElement>('form-category').value.trim() || 'General';

    if (!title || !content) return;

    const prompts = await loadPrompts();
    const now = Date.now();

    if (editingId) {
      const idx = prompts.findIndex((p) => p.id === editingId);
      if (idx >= 0) {
        prompts[idx] = { ...prompts[idx], title, content, category, updatedAt: now };
      }
    } else {
      prompts.push({
        id: `prompt_${now}_${Math.random().toString(36).substring(2, 8)}`,
        title,
        content,
        category,
        createdAt: now,
        updatedAt: now,
      });
    }

    await savePromptsList(prompts);
    form.classList.add('hidden');
    btnAdd.classList.remove('hidden');
    editingId = null;
    await renderPrompts();
  });

  // Export
  $('btn-export').addEventListener('click', async () => {
    const prompts = await loadPrompts();
    const result = await chrome.storage.local.get('claude_enhance_categories');
    const categories = result['claude_enhance_categories'] || DEFAULT_CATEGORIES;
    const json = JSON.stringify({ prompts, categories }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'claude-enhance-prompts.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // Import
  $('btn-import').addEventListener('click', () => {
    $<HTMLInputElement>('import-file').click();
  });

  $<HTMLInputElement>('import-file').addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.prompts || !Array.isArray(data.prompts)) {
        alert('Invalid file format');
        return;
      }

      const existing = await loadPrompts();
      const existingIds = new Set(existing.map((p: SavedPrompt) => p.id));
      const newPrompts = data.prompts.filter((p: SavedPrompt) => !existingIds.has(p.id));
      await savePromptsList([...existing, ...newPrompts]);
      await renderPrompts();
      alert(`Imported ${newPrompts.length} new prompts`);
    } catch {
      alert('Failed to import file');
    }
  });

  // Render prompt list
  async function renderPrompts() {
    const list = $('prompt-list');
    const prompts = await loadPrompts();
    list.innerHTML = '';

    if (prompts.length === 0) {
      list.innerHTML = '<div class="empty">No saved prompts</div>';
      return;
    }

    for (const prompt of prompts) {
      const item = document.createElement('div');
      item.className = 'prompt-item';

      item.innerHTML = `
        <div class="prompt-info">
          <span class="prompt-name">${escapeHtml(prompt.title)}</span>
          <span class="prompt-cat">${escapeHtml(prompt.category)}</span>
        </div>
        <div class="prompt-actions">
          <button class="btn-edit" data-id="${prompt.id}" title="Edit">✎</button>
          <button class="btn-delete" data-id="${prompt.id}" title="Delete">✕</button>
        </div>
      `;

      // Edit
      item.querySelector('.btn-edit')!.addEventListener('click', () => {
        editingId = prompt.id;
        $<HTMLInputElement>('form-title').value = prompt.title;
        $<HTMLTextAreaElement>('form-content').value = prompt.content;
        $<HTMLInputElement>('form-category').value = prompt.category;
        form.classList.remove('hidden');
        btnAdd.classList.add('hidden');
      });

      // Delete
      item.querySelector('.btn-delete')!.addEventListener('click', async () => {
        const updated = prompts.filter((p) => p.id !== prompt.id);
        await savePromptsList(updated);
        await renderPrompts();
      });

      list.appendChild(item);
    }
  }
});

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
