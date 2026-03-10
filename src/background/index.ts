// Minimal background service worker
// Handles message routing between popup and content scripts

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_SETTINGS') {
    chrome.storage.sync.get('claude_enhance_settings', (result) => {
      sendResponse(result['claude_enhance_settings'] || {});
    });
    return true; // async response
  }

  if (message.type === 'RELOAD_CONTENT') {
    // Tell content scripts to re-initialize
    chrome.tabs.query({ url: 'https://claude.ai/*' }, (tabs) => {
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: 'SETTINGS_CHANGED' }).catch(() => {
            // Tab may not have content script loaded
          });
        }
      }
    });
    sendResponse({ ok: true });
    return true;
  }
});
