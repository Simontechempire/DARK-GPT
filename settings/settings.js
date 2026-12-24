const settingsList = document.getElementById("settingsList");
const pageTitle = document.getElementById("pageTitle");
const pages = Array.from(document.querySelectorAll(".settings-detail"));
const titles = { voice: "Voice", theme: "Theme", model: "Model", history: "History", language: "Language", about: "About" };
function openSettingsPage(name) {
  if (settingsList) settingsList.classList.add("hidden");
  pages.forEach(page => page.classList.toggle("hidden", page.id !== name + "Page"));
  if (pageTitle) pageTitle.textContent = titles[name] || "Settings";
}
function closeSettingsPage() {
  pages.forEach(page => page.classList.add("hidden"));
  if (settingsList) settingsList.classList.remove("hidden");
  if (pageTitle) pageTitle.textContent = "Settings";
}
document.querySelectorAll("[data-page]").forEach(button => button.addEventListener("click", () => openSettingsPage(button.dataset.page)));
const backBtn = document.getElementById("backBtn");
if (backBtn) backBtn.addEventListener("click", () => {
  if (pages.some(page => !page.classList.contains("hidden"))) closeSettingsPage();
  else window.location.href = "/";
});
const savedModel = localStorage.getItem("dark_nova_model") || "auto";
function modelName(model) { return model === "groq" ? "Groq Fast" : model === "gemini" ? "Gemini Smart" : "DARK GPT Auto"; }
const modelSummary = document.getElementById("modelSummary");
if (modelSummary) modelSummary.textContent = modelName(savedModel);
document.querySelectorAll("[data-model]").forEach(button => {
  button.classList.toggle("active", button.dataset.model === savedModel);
  button.addEventListener("click", () => {
    localStorage.setItem("dark_nova_model", button.dataset.model);
    document.querySelectorAll("[data-model]").forEach(item => item.classList.toggle("active", item === button));
    if (modelSummary) modelSummary.textContent = modelName(button.dataset.model);
  });
});
const savedTheme = localStorage.getItem("dark_nova_appearance") || "dark";
document.querySelectorAll("[data-theme]").forEach(button => {
  const selected = button.dataset.theme === "auto" ? "system" : button.dataset.theme;
  button.classList.toggle("active", selected === savedTheme);
  button.addEventListener("click", () => {
    const value = button.dataset.theme === "auto" ? "system" : button.dataset.theme;
    if (window.applyAppearance) window.applyAppearance(value);
    document.querySelectorAll("[data-theme]").forEach(item => item.classList.toggle("active", item === button));
    const summary = document.getElementById("themeSummary");
    if (summary) summary.textContent = button.textContent.trim();
  });
});
document.querySelectorAll(".appearance-color").forEach(button => {
  const saved = localStorage.getItem("dark_nova_user_color") || "#ffffff";
  button.classList.toggle("selected", button.dataset.color === saved);
  button.addEventListener("click", () => {
    if (window.applyUserColor) window.applyUserColor(button.dataset.color);
    document.querySelectorAll(".appearance-color").forEach(item => item.classList.toggle("selected", item === button));
  });
});
document.querySelectorAll(".speed-btn").forEach(button => {
  button.classList.toggle("active", button.dataset.rate === (localStorage.getItem("dark_nova_rate") || "1"));
  button.addEventListener("click", () => {
    localStorage.setItem("dark_nova_rate", button.dataset.rate);
    document.querySelectorAll(".speed-btn").forEach(item => item.classList.toggle("active", item === button));
  });
});
document.querySelectorAll("[data-lang]").forEach(button => {
  button.classList.toggle("active", button.dataset.lang === (localStorage.getItem("dark_nova_lang") || "en"));
  button.addEventListener("click", () => {
    localStorage.setItem("dark_nova_lang", button.dataset.lang);
    document.querySelectorAll("[data-lang]").forEach(item => item.classList.toggle("active", item === button));
    const summary = document.getElementById("languageSummary");
    if (summary) summary.textContent = button.textContent.trim();
  });
});
const autoSpeakToggle = document.getElementById("autoSpeakToggle");
const autoSpeakDot = document.getElementById("autoSpeakDot");
if (autoSpeakToggle && autoSpeakDot) {
  autoSpeakDot.classList.toggle("on", localStorage.getItem("dark_nova_auto_speak") === "on");
  autoSpeakToggle.addEventListener("click", () => {
    const on = autoSpeakDot.classList.toggle("on");
    localStorage.setItem("dark_nova_auto_speak", on ? "on" : "off");
  });
}
const testVoiceBtn = document.getElementById("testVoiceBtn");
if (testVoiceBtn) testVoiceBtn.addEventListener("click", () => {
  const voice = localStorage.getItem("dark_nova_voice") || "Bix";
  if (window.playVoicePreview) window.playVoicePreview(voice);
});
const stopVoiceBtn = document.getElementById("stopVoiceBtn");
if (stopVoiceBtn) stopVoiceBtn.addEventListener("click", () => {
  if (window.stopVoice) window.stopVoice();
  else if ("speechSynthesis" in window) speechSynthesis.cancel();
});
const historyCount = document.getElementById("historyCount");
function refreshHistoryCount() {
  try { const list = JSON.parse(localStorage.getItem("dark_nova_chats") || "[]"); if (historyCount) historyCount.textContent = (Array.isArray(list) ? list.length : 0) + " chats saved on this device."; }
  catch { if (historyCount) historyCount.textContent = "0 chats saved on this device."; }
}
refreshHistoryCount();
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
if (clearHistoryBtn) clearHistoryBtn.addEventListener("click", () => {
  if (!window.confirm("Clear all saved chats from this device? This cannot be undone.")) return;
  const remove = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key === "dark_nova_chats" || key === "dark_nova_last_chat_id" || key.startsWith("dark_nova_progress_") || key.startsWith("dark_nova_history"))) remove.push(key);
  }
  remove.forEach(key => localStorage.removeItem(key));
  refreshHistoryCount();
});
const voiceSummary = document.getElementById("voiceSummary");
if (voiceSummary) {
  const voice = localStorage.getItem("dark_nova_voice") || "Bix";
  const item = (window.DARK_NOVA_VOICES || []).find(v => v.id === voice);
  voiceSummary.textContent = item ? item.label + " - " + item.desc : voice;
}
