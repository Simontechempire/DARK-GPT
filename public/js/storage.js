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
  if (/code|website|app|html|fix|bug/i.test(text)) return "Code Help: " + t.slice(0, 25);
  let words = t.split(/\s+/).filter(Boolean).slice(0, 5).join(" ");
  if (!words) words = "New Chat";
  return words.charAt(0).toUpperCase() + words.slice(1);
}
function getAllChats() {
  try {
    const list = JSON.parse(localStorage.getItem("dark_nova_chats") || "[]");
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}
function saveAllChats(list) {
  localStorage.setItem("dark_nova_chats", JSON.stringify(list));
}
function getChat(id) {
  return getAllChats().find(c => String(c.id) === String(id)) || null;
}
function createChat(firstText) {
  const list = getAllChats();
  const chat = {
    id: Date.now().toString(),
    title: DN_makeTitle(firstText || "New Chat"),
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    lastFile: "",
    lastStep: "",
    lastPrompt: firstText || "",
    progress: "",
    isCoding: /code|website|app|html|css|javascript|js|python|fix|bug|build/i.test(firstText || "")
  };
  list.unshift(chat);
  saveAllChats(list);
  DN_saveLastChatId(chat.id);
  DN_saveProgress(chat.id, { file: "", step: "Started", prompt: firstText || "", progress: "Chat started" });
  return chat;
}
function updateChat(chat) {
  if (!chat) return;
  const list = getAllChats();
  const idx = list.findIndex(c => String(c.id) === String(chat.id));
  chat.updatedAt = Date.now();
  const lastMsg = chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
  if (lastMsg) {
    chat.lastPrompt = lastMsg.text || chat.lastPrompt || "";
    if (/code|website|app|html|css|javascript|js|python|fix|bug|build/i.test(chat.lastPrompt)) chat.isCoding = true;
    const fileMatch = (lastMsg.text || "").match(/(public\/[a-zA-Z0-9\/._-]+\.(js|html|css|json))|([a-zA-Z0-9_-]+\.(js|html|css|json))/);
    if (fileMatch) chat.lastFile = fileMatch[0];
  }
  if (idx >= 0) list[idx] = chat;
  else list.unshift(chat);
  saveAllChats(list);
  DN_saveLastChatId(chat.id);
  DN_saveProgress(chat.id, { file: chat.lastFile || "", step: chat.lastStep || "", prompt: chat.lastPrompt || "", progress: chat.progress || "" });
}
function deleteChat(id) {
  const list = getAllChats().filter(c => String(c.id) !== String(id));
  saveAllChats(list);
  try { localStorage.removeItem("dark_nova_progress_" + id); } catch {}
  if (DN_getLastChatId() === String(id)) DN_saveLastChatId("");
}
function searchChats(q) {
  const query = (q || "").toLowerCase().trim();
  if (!query) return getAllChats();
  return getAllChats().filter(c =>
    (c.title || "").toLowerCase().includes(query) ||
    (c.messages || []).some(m => (m.text || "").toLowerCase().includes(query)) ||
    (c.lastFile || "").toLowerCase().includes(query) ||
    (c.lastStep || "").toLowerCase().includes(query)
  );
}
let _seeAll = false;
try { _seeAll = localStorage.getItem("dark_nova_see_all") === "1"; } catch {}
function isSeeAll() { return _seeAll; }
function setSeeAll(v) { _seeAll = !!v; try { localStorage.setItem("dark_nova_see_all", _seeAll ? "1" : "0"); } catch {} }
function getVisibleChats() {
  const all = getAllChats();
  if (_seeAll) return all;
  return all.slice(0, 5);
}
function DN_saveLastChatId(id) { try { localStorage.setItem("dark_nova_last_chat_id", String(id || "")); } catch {} }
function DN_getLastChatId() { try { return localStorage.getItem("dark_nova_last_chat_id") || ""; } catch { return ""; } }
function DN_getLastChat() {
  const id = DN_getLastChatId();
  if (!id) return null;
  return getChat(id);
}
function DN_saveProgress(chatId, data) {
  if (!chatId) return;
  try {
    const old = DN_getProgress(chatId) || {};
    const next = {
      file: data.file !== undefined ? data.file : old.file || "",
      step: data.step !== undefined ? data.step : old.step || "",
      prompt: data.prompt !== undefined ? data.prompt : old.prompt || "",
      progress: data.progress !== undefined ? data.progress : old.progress || "",
      updatedAt: Date.now()
    };
    localStorage.setItem("dark_nova_progress_" + chatId, JSON.stringify(next));
  } catch {}
}
function DN_getProgress(chatId) {
  if (!chatId) return null;
  try {
    const raw = localStorage.getItem("dark_nova_progress_" + chatId);
    if (!raw) return null;
    const p = JSON.parse(raw);
    return p || null;
  } catch { return null; }
}
function DN_clearProgress(chatId) { try { localStorage.removeItem("dark_nova_progress_" + chatId); } catch {} }
function DN_setCodingStep(chatId, file, step, progress) {
  const chat = getChat(chatId);
  if (chat) {
    chat.lastFile = file || chat.lastFile || "";
    chat.lastStep = step || chat.lastStep || "";
    chat.progress = progress || chat.progress || "";
    chat.isCoding = true;
    updateChat(chat);
  } else {
    DN_saveProgress(chatId, { file: file || "", step: step || "", progress: progress || "" });
  }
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
