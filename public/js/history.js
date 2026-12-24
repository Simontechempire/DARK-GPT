const HISTORY_KEY = "dark_nova_chats";
const HISTORY_SEE_ALL_KEY = "dark_nova_history_see_all_v1";
const HISTORY_LAST_KEY = "dark_nova_last_chat_id";
const HISTORY_PIN_KEY = "dark_nova_pinned_chats";
function DN_makeTitle(text) {
  let t = (text || "").trim();
  t = t.replace(/^(please|can you|hey|hi|hello|generate|create|make|draw|give me|show me)\s+/i, "");
  t = t.replace(/\[Attached:.*?\]|\[Photo:.*?\]/g, "").trim();
  if (/image|photo|picture|draw|poster|logo|wallpaper/i.test(text)) {
    if (/dragon/i.test(text)) return "Red Dragon Image";
    if (/birthday/i.test(text)) return "Birthday Poster";
    if (/logo/i.test(text)) return "Logo Design";
    if (/poster/i.test(text)) return "Poster Design";
    return "Image Creation";
  }
  if (/code|website|app|html|css|javascript|js|python|fix|bug|build/i.test(text)) return "Code Help: " + t.slice(0, 30);
  let words = t.split(/\s+/).filter(Boolean).slice(0, 5).join(" ");
  if (!words) words = "New Chat";
  return (words.charAt(0).toUpperCase() + words.slice(1)).slice(0, 45);
}
function getAllChats() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    if (!Array.isArray(list)) return [];
    return list.sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0));
  } catch { return []; }
}
function saveAllChats(list) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}
function isSeeAll() {
  try { return localStorage.getItem(HISTORY_SEE_ALL_KEY) === "1"; } catch { return false; }
}
function setSeeAll(value) {
  try { localStorage.setItem(HISTORY_SEE_ALL_KEY, value ? "1" : "0"); } catch {}
}
function getPinnedIds() {
  try { return JSON.parse(localStorage.getItem(HISTORY_PIN_KEY) || "[]"); } catch { return []; }
}
function setPinnedIds(ids) {
  try { localStorage.setItem(HISTORY_PIN_KEY, JSON.stringify(ids)); } catch {}
}
function isPinned(id) { return getPinnedIds().includes(String(id)); }
function togglePin(id) {
  const ids = getPinnedIds();
  const s = String(id);
  const idx = ids.indexOf(s);
  if (idx >= 0) ids.splice(idx, 1);
  else ids.unshift(s);
  setPinnedIds(ids);
  return ids.includes(s);
}
function getVisibleChats() {
  const all = getAllChats().filter(c => !c.archived);
  const pinned = getPinnedIds();
  pinned.sort((a, b) => {
    const ca = all.find(c => String(c.id) === String(a));
    const cb = all.find(c => String(c.id) === String(b));
    return (cb?.updatedAt || 0) - (ca?.updatedAt || 0);
  });
  const pinnedChats = pinned.map(id => all.find(c => String(c.id) === String(id))).filter(Boolean);
  const rest = all.filter(c => !pinned.includes(String(c.id)));
  const ordered = [...pinnedChats, ...rest];
  if (isSeeAll()) return ordered;
  return ordered.slice(0, 5);
}
function getArchivedChats() { return getAllChats().filter(c => c.archived); }
function createChat(firstText) {
  const chats = getAllChats();
  const chat = {
    id: Date.now().toString(),
    title: DN_makeTitle(firstText || "New Chat"),
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    archived: false,
    locked: false,
    lastFile: "",
    lastStep: "",
    lastPrompt: firstText || "",
    progress: "Started",
    isCoding: /code|website|app|html|css|javascript|js|python|fix|bug|build/i.test(firstText || "")
  };
  chats.unshift(chat);
  saveAllChats(chats);
  DN_saveLastChatId(chat.id);
  DN_saveProgress(chat.id, { file: "", step: "Started", prompt: firstText || "", progress: "Chat started" });
  return chat;
}
function getChat(id) {
  return getAllChats().find(c => String(c.id) === String(id)) || null;
}
function updateChat(chat) {
  if (!chat) return;
  const chats = getAllChats();
  const i = chats.findIndex(c => String(c.id) === String(chat.id));
  chat.updatedAt = Date.now();
  const lastMsg = chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
  if (lastMsg) {
    chat.lastPrompt = lastMsg.text || chat.lastPrompt || "";
    if (/code|website|app|html|css|javascript|js|python|fix|bug|build/i.test(chat.lastPrompt)) chat.isCoding = true;
    const fileMatch = (lastMsg.text || "").match(/(public\/[a-zA-Z0-9\/._-]+\.(js|html|css|json))|([a-zA-Z0-9_-]+\.(js|html|css|json))/);
    if (fileMatch) chat.lastFile = fileMatch[0];
    if (!chat.title || chat.title === "New Chat") chat.title = DN_makeTitle(chat.messages[0]?.text || chat.lastPrompt);
  }
  if (i >= 0) chats[i] = chat;
  else chats.unshift(chat);
  saveAllChats(chats);
  DN_saveLastChatId(chat.id);
  DN_saveProgress(chat.id, { file: chat.lastFile || "", step: chat.lastStep || "", prompt: chat.lastPrompt || "", progress: chat.progress || "" });
}
function deleteChat(id) {
  saveAllChats(getAllChats().filter(c => String(c.id) !== String(id)));
  try { localStorage.removeItem("dark_nova_progress_" + id); } catch {}
  const pinned = getPinnedIds().filter(p => String(p) !== String(id));
  setPinnedIds(pinned);
  if (DN_getLastChatId() === String(id)) DN_saveLastChatId("");
}
function archiveChat(id) {
  const chats = getAllChats();
  const chat = chats.find(c => String(c.id) === String(id));
  if (chat) { chat.archived = !chat.archived; chat.updatedAt = Date.now(); saveAllChats(chats); }
  return chat;
}
function renameChat(id, newTitle) {
  const chats = getAllChats();
  const chat = chats.find(c => String(c.id) === String(id));
  if (chat && newTitle) { chat.title = newTitle.slice(0, 45); chat.updatedAt = Date.now(); saveAllChats(chats); }
  return chat;
}
function lockChat(id) {
  const chats = getAllChats();
  const chat = chats.find(c => String(c.id) === String(id));
  if (chat) { chat.locked = !chat.locked; chat.updatedAt = Date.now(); saveAllChats(chats); }
  return chat;
}
function searchChats(q) {
  if (!q) return getAllChats();
  q = q.toLowerCase();
  return getAllChats().filter(c =>
    (c.title || "").toLowerCase().includes(q) ||
    (c.messages || []).some(m => ((m.text || m.content || "") + "").toLowerCase().includes(q)) ||
    (c.lastFile || "").toLowerCase().includes(q) ||
    (c.lastStep || "").toLowerCase().includes(q)
  );
}
function DN_saveLastChatId(id) { try { localStorage.setItem(HISTORY_LAST_KEY, String(id || "")); } catch {} }
function DN_getLastChatId() { try { return localStorage.getItem(HISTORY_LAST_KEY) || ""; } catch { return ""; } }
function DN_getLastChat() { const id = DN_getLastChatId(); if (!id) return null; return getChat(id); }
function DN_saveProgress(chatId, data) {
  if (!chatId) return;
  try {
    const old = DN_getProgress(chatId) || {};
    const next = { file: data.file !== undefined ? data.file : old.file || "", step: data.step !== undefined ? data.step : old.step || "", prompt: data.prompt !== undefined ? data.prompt : old.prompt || "", progress: data.progress !== undefined ? data.progress : old.progress || "", updatedAt: Date.now() };
    localStorage.setItem("dark_nova_progress_" + chatId, JSON.stringify(next));
  } catch {}
}
function DN_getProgress(chatId) {
  if (!chatId) return null;
  try { const raw = localStorage.getItem("dark_nova_progress_" + chatId); if (!raw) return null; return JSON.parse(raw); } catch { return null; }
}
function DN_clearProgress(chatId) { try { localStorage.removeItem("dark_nova_progress_" + chatId); } catch {} }
function DN_setCodingStep(chatId, file, step, progress) {
  const chat = getChat(chatId);
  if (chat) { chat.lastFile = file || chat.lastFile || ""; chat.lastStep = step || chat.lastStep || ""; chat.progress = progress || chat.progress || ""; chat.isCoding = true; updateChat(chat); }
  else DN_saveProgress(chatId, { file: file || "", step: step || "", progress: progress || "" });
}
function DN_getResumeText(chatId) {
  const chat = getChat(chatId);
  const p = DN_getProgress(chatId);
  if (!chat && !p) return "";
  const file = (chat && chat.lastFile) || (p && p.file) || "";
  const step = (chat && chat.lastStep) || (p && p.step) || "";
  const prompt = (chat && chat.lastPrompt) || (p && p.prompt) || "";
  const progress = (chat && chat.progress) || (p && p.progress) || "";
  let out = "Continuing from where we stopped";
  if (file) out += " - Last file: " + file;
  if (step) out += " - Last step: " + step;
  if (progress) out += " - Progress: " + progress;
  if (prompt) out += " - Last prompt: " + prompt.slice(0, 120);
  return out;
}
