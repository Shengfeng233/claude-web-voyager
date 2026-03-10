import { SavedPrompt } from '../../types';
import { getPrompts, savePrompts, getCategories, saveCategories } from '../../core/storage';

export async function getAllPrompts(): Promise<SavedPrompt[]> {
  return getPrompts();
}

export async function addPrompt(
  title: string,
  content: string,
  category = 'General'
): Promise<SavedPrompt> {
  const prompts = await getPrompts();
  const now = Date.now();
  const prompt: SavedPrompt = {
    id: `prompt_${now}_${Math.random().toString(36).substring(2, 8)}`,
    title,
    content,
    category,
    createdAt: now,
    updatedAt: now,
  };
  prompts.push(prompt);
  await savePrompts(prompts);
  return prompt;
}

export async function updatePrompt(
  id: string,
  updates: Partial<Pick<SavedPrompt, 'title' | 'content' | 'category'>>
): Promise<void> {
  const prompts = await getPrompts();
  const index = prompts.findIndex((p) => p.id === id);
  if (index === -1) return;

  prompts[index] = { ...prompts[index], ...updates, updatedAt: Date.now() };
  await savePrompts(prompts);
}

export async function deletePrompt(id: string): Promise<void> {
  const prompts = await getPrompts();
  await savePrompts(prompts.filter((p) => p.id !== id));
}

export async function getAllCategories(): Promise<string[]> {
  return getCategories();
}

export async function addCategory(name: string): Promise<void> {
  const categories = await getCategories();
  if (!categories.includes(name)) {
    categories.push(name);
    await saveCategories(categories);
  }
}

export async function exportPrompts(): Promise<string> {
  const prompts = await getPrompts();
  const categories = await getCategories();
  return JSON.stringify({ prompts, categories }, null, 2);
}

export async function importPrompts(json: string): Promise<number> {
  const data = JSON.parse(json);
  if (!data.prompts || !Array.isArray(data.prompts)) {
    throw new Error('Invalid import data');
  }
  const existing = await getPrompts();
  const existingIds = new Set(existing.map((p) => p.id));
  const newPrompts = data.prompts.filter((p: SavedPrompt) => !existingIds.has(p.id));
  await savePrompts([...existing, ...newPrompts]);

  if (data.categories && Array.isArray(data.categories)) {
    const existingCats = await getCategories();
    const merged = [...new Set([...existingCats, ...data.categories])];
    await saveCategories(merged);
  }

  return newPrompts.length;
}
