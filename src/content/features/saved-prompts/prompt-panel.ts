import { SavedPrompt } from '../../types';
import { getAllPrompts, addPrompt, deletePrompt } from './prompt-manager';
import { insertPromptText } from './input-injector';

const PANEL_ID = 'claude-enhance-prompt-panel';

let panelEl: HTMLElement | null = null;

/** Show the prompt panel near the trigger button */
export async function showPromptPanel(anchorEl: HTMLElement): Promise<void> {
  if (panelEl) {
    hidePromptPanel();
    return;
  }

  const prompts = await getAllPrompts();

  panelEl = document.createElement('div');
  panelEl.id = PANEL_ID;
  panelEl.className = 'claude-enhance-prompt-panel';

  // Header
  const header = document.createElement('div');
  header.className = 'claude-enhance-prompt-panel-header';
  header.innerHTML = '<span>Saved Prompts</span>';

  const addBtn = document.createElement('button');
  addBtn.className = 'claude-enhance-prompt-panel-add';
  addBtn.textContent = '+ New';
  addBtn.addEventListener('click', () => showAddForm());
  header.appendChild(addBtn);

  panelEl.appendChild(header);

  // Search
  const searchInput = document.createElement('input');
  searchInput.type = 'text';
  searchInput.placeholder = 'Search prompts...';
  searchInput.className = 'claude-enhance-prompt-search';
  searchInput.addEventListener('input', () => {
    filterPrompts(searchInput.value, prompts);
  });
  panelEl.appendChild(searchInput);

  // List container
  const listEl = document.createElement('div');
  listEl.className = 'claude-enhance-prompt-list';
  panelEl.appendChild(listEl);

  renderPromptList(prompts);

  document.body.appendChild(panelEl);

  // Position above the anchor
  positionPanel(anchorEl);

  // Close on outside click
  setTimeout(() => {
    document.addEventListener('click', onOutsideClick);
  }, 0);
}

function renderPromptList(prompts: SavedPrompt[]): void {
  const listEl = panelEl?.querySelector('.claude-enhance-prompt-list');
  if (!listEl) return;

  listEl.innerHTML = '';

  if (prompts.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'claude-enhance-prompt-empty';
    empty.textContent = 'No saved prompts. Click "+ New" to add one.';
    listEl.appendChild(empty);
    return;
  }

  // Group by category
  const grouped = new Map<string, SavedPrompt[]>();
  for (const p of prompts) {
    const cat = p.category || 'General';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(p);
  }

  for (const [category, items] of grouped) {
    if (grouped.size > 1) {
      const catHeader = document.createElement('div');
      catHeader.className = 'claude-enhance-prompt-category';
      catHeader.textContent = category;
      listEl.appendChild(catHeader);
    }

    for (const prompt of items) {
      const item = document.createElement('div');
      item.className = 'claude-enhance-prompt-item';

      const title = document.createElement('span');
      title.className = 'claude-enhance-prompt-title';
      title.textContent = prompt.title;

      const preview = document.createElement('span');
      preview.className = 'claude-enhance-prompt-preview';
      preview.textContent = prompt.content.length > 60
        ? prompt.content.substring(0, 57) + '...'
        : prompt.content;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'claude-enhance-prompt-delete';
      deleteBtn.textContent = '✕';
      deleteBtn.title = 'Delete prompt';
      deleteBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await deletePrompt(prompt.id);
        const updated = await getAllPrompts();
        renderPromptList(updated);
      });

      item.appendChild(title);
      item.appendChild(preview);
      item.appendChild(deleteBtn);

      item.addEventListener('click', () => {
        insertPromptText(prompt.content);
        hidePromptPanel();
      });

      listEl.appendChild(item);
    }
  }
}

function filterPrompts(query: string, allPrompts: SavedPrompt[]): void {
  const q = query.toLowerCase().trim();
  if (!q) {
    renderPromptList(allPrompts);
    return;
  }
  const filtered = allPrompts.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
  );
  renderPromptList(filtered);
}

function showAddForm(): void {
  if (!panelEl) return;

  const listEl = panelEl.querySelector('.claude-enhance-prompt-list');
  if (!listEl) return;

  listEl.innerHTML = '';

  const form = document.createElement('div');
  form.className = 'claude-enhance-prompt-form';

  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.placeholder = 'Prompt title';
  titleInput.className = 'claude-enhance-prompt-input';

  const contentArea = document.createElement('textarea');
  contentArea.placeholder = 'Prompt content...';
  contentArea.className = 'claude-enhance-prompt-textarea';
  contentArea.rows = 4;

  const categoryInput = document.createElement('input');
  categoryInput.type = 'text';
  categoryInput.placeholder = 'Category (default: General)';
  categoryInput.className = 'claude-enhance-prompt-input';

  const btnRow = document.createElement('div');
  btnRow.className = 'claude-enhance-prompt-btn-row';

  const saveBtn = document.createElement('button');
  saveBtn.className = 'claude-enhance-prompt-save';
  saveBtn.textContent = 'Save';
  saveBtn.addEventListener('click', async () => {
    const title = titleInput.value.trim();
    const content = contentArea.value.trim();
    if (!title || !content) return;
    await addPrompt(title, content, categoryInput.value.trim() || 'General');
    const updated = await getAllPrompts();
    renderPromptList(updated);
  });

  const cancelBtn = document.createElement('button');
  cancelBtn.className = 'claude-enhance-prompt-cancel';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', async () => {
    const prompts = await getAllPrompts();
    renderPromptList(prompts);
  });

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(saveBtn);

  form.appendChild(titleInput);
  form.appendChild(contentArea);
  form.appendChild(categoryInput);
  form.appendChild(btnRow);

  listEl.appendChild(form);
  titleInput.focus();
}

function positionPanel(anchor: HTMLElement): void {
  if (!panelEl) return;
  const rect = anchor.getBoundingClientRect();

  // Position above the anchor, aligned to its left edge
  panelEl.style.bottom = `${window.innerHeight - rect.top + 8}px`;
  panelEl.style.left = `${Math.max(8, rect.left)}px`;
}

function onOutsideClick(e: MouseEvent): void {
  if (!panelEl) return;
  const target = e.target as HTMLElement;
  if (!panelEl.contains(target) && !target.closest('#claude-enhance-prompt-trigger')) {
    hidePromptPanel();
  }
}

export function hidePromptPanel(): void {
  document.removeEventListener('click', onOutsideClick);
  panelEl?.remove();
  panelEl = null;
}
