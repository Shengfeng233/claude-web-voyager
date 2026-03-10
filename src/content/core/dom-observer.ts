/** Wait for an element matching selector to appear in the DOM */
export function waitForElement(
  selector: string | string[],
  root: ParentNode = document.body,
  timeout = 30000
): Promise<HTMLElement> {
  const selectors = Array.isArray(selector) ? selector : [selector];

  return new Promise((resolve, reject) => {
    // Check if already exists
    for (const sel of selectors) {
      const existing = root.querySelector(sel);
      if (existing) {
        resolve(existing as HTMLElement);
        return;
      }
    }

    const timer = setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Timeout waiting for: ${selectors.join(', ')}`));
    }, timeout);

    const observer = new MutationObserver(() => {
      for (const sel of selectors) {
        const el = root.querySelector(sel);
        if (el) {
          clearTimeout(timer);
          observer.disconnect();
          resolve(el as HTMLElement);
          return;
        }
      }
    });

    observer.observe(root, { childList: true, subtree: true });
  });
}

/** Watch for new elements matching selector and call callback for each */
export function watchForNew(
  selector: string,
  callback: (el: HTMLElement) => void,
  root: ParentNode = document.body
): () => void {
  const processed = new WeakSet<Element>();

  // Process existing elements
  root.querySelectorAll(selector).forEach((el) => {
    processed.add(el);
    callback(el as HTMLElement);
  });

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;

        // Check the node itself
        if (node.matches(selector) && !processed.has(node)) {
          processed.add(node);
          callback(node);
        }

        // Check descendants
        node.querySelectorAll(selector).forEach((el) => {
          if (!processed.has(el)) {
            processed.add(el);
            callback(el as HTMLElement);
          }
        });
      }
    }
  });

  observer.observe(root, { childList: true, subtree: true });

  return () => observer.disconnect();
}

/** Watch for any DOM changes in a container (debounced) */
export function watchContainer(
  root: ParentNode,
  callback: () => void,
  debounceMs = 300
): () => void {
  let timer: ReturnType<typeof setTimeout>;

  const observer = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(callback, debounceMs);
  });

  observer.observe(root, { childList: true, subtree: true });

  return () => {
    clearTimeout(timer);
    observer.disconnect();
  };
}
