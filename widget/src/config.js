const VISITOR_KEY = 'sp_visitor';
const conversationKey = (siteKey) => `sp_conversation_${siteKey}`;

/**
 * Settings come from the widget's own <script> tag:
 *   <script src="https://api.example.com/widget.js" data-site-key="sp_…" async></script>
 * The API lives where the script was served from, unless `data-api` overrides it.
 * @param {HTMLScriptElement | null} script
 */
export function readScriptConfig(script) {
  const siteKey = script?.dataset.siteKey?.trim() ?? '';
  const apiBase = script?.dataset.api ?? (script?.src ? new URL(script.src).origin : '');
  console.log('[SupportPilot Widget] API Base:', apiBase);
  return { siteKey, apiBase: apiBase.replace(/\/$/, '') };
}

function randomId() {
  return (
    crypto.randomUUID?.().replace(/-/g, '') ?? `${Date.now()}${Math.random()}`.replace('.', '')
  );
}

// localStorage can be unavailable (privacy modes, sandboxed iframes); the widget still works,
// it just can't remember the visitor between page loads.
function safeStorage(storage) {
  return {
    get: (key) => {
      try {
        return storage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set: (key, value) => {
      try {
        storage?.setItem(key, value);
      } catch {
        // Ignored: see above.
      }
    },
  };
}

/** The visitor's anonymous id and current conversation, remembered across page loads. */
export function createVisitorStore(siteKey, storage = globalThis.localStorage) {
  const store = safeStorage(storage);
  let visitorId = store.get(VISITOR_KEY);
  if (!visitorId) {
    visitorId = `v_${randomId()}`.slice(0, 40);
    store.set(VISITOR_KEY, visitorId);
  }
  return {
    visitorId,
    getConversationId: () => store.get(conversationKey(siteKey)) ?? undefined,
    setConversationId: (id) => store.set(conversationKey(siteKey), id),
  };
}
