// ===== DARK GPT v5.0 - HISTORY.JS =====
// Founder: FACELESS TECH | DARK GPT Labs

let allChats = JSON.parse(localStorage.getItem("dark_gpt_chats") || "[]");
let currentChatId = localStorage.getItem("dark_gpt_current") || null;

const historyList = document.getElementById("historyList");
const searchInput = document.getElementById("searchHistory");

// ===== SAVE CURRENT CHAT =====
window.saveChat = function(chat) {
  if (!chat || !chat.length) return;

  const title = chat[0]?.text?.slice(0, 40) || "New Chat";
  const now = Date.now();

  if (currentChatId) {
    const found = allChats.find(c => c.id === currentChatId);
    if (found) {
      found.messages = chat;
      found.title = title;
      found.updatedAt = now;
    } else {
      currentChatId = "chat_" + now;
      allChats.unshift({ id: currentChatId, title, messages: chat, createdAt: now, updatedAt: now });
    }
  } else {
    currentChatId = "chat_" + now;
    allChats.unshift({ id: currentChatId, title, messages: chat, createdAt: now, updatedAt: now });
    localStorage.setItem("dark_gpt_current", currentChatId);
  }

  // Keep max 50 chats
  allChats = allChats.slice(0, 50);
  localStorage.setItem("dark_gpt_chats", JSON.stringify(allChats));
  renderHistory();
};

// ===== RENDER LIST =====
function renderHistory(filter = "") {
  if (!historyList) return;
  historyList.innerHTML = "";

  const filtered = allChats.filter(c =>
    c.title.toLowerCase().includes(filter.toLowerCase()) ||
    c.messages.some(m => m.text.toLowerCase().includes(filter.toLowerCase()))
  );

  if (!filtered.length) {
    historyList.innerHTML = `<p class="empty-history">No chats yet.<br>Start a new chat with DARK GPT 🌑</p>`;
    return;
  }

  filtered.forEach(chat => {
    const div = document.createElement("div");
    div.className = "history-item" + (chat.id === currentChatId ? " active" : "");
    div.innerHTML = `
      <div class="history-main">
        <span class="history-icon">💬</span>
        <span class="history-title">${escapeHtml(chat.title)}</span>
      </div>
      <button class="history-del" title="Delete">×</button>
    `;

    div.querySelector(".history-main").addEventListener("click", () => {
      currentChatId = chat.id;
      localStorage.setItem("dark_gpt_current", currentChatId);
      if (window.novaLoadChat) window.novaLoadChat(chat.messages);
      renderHistory(searchInput?.value || "");
      if (window.innerWidth <= 800) {
        document.getElementById("sidebar")?.classList.remove("open");
      }
    });

    div.querySelector(".history-del").addEventListener("click", (e) => {
      e.stopPropagation();
      deleteChat(chat.id);
    });

    historyList.appendChild(div);
  });
}

function deleteChat(id) {
  allChats = allChats.filter(c => c.id !== id);
  localStorage.setItem("dark_gpt_chats", JSON.stringify(allChats));
  if (currentChatId === id) {
    currentChatId = null;
    localStorage.removeItem("dark_gpt_current");
    if (window.novaStartNewChat) window.novaStartNewChat();
  }
  renderHistory(searchInput?.value || "");
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

// ===== SEARCH =====
if (searchInput) {
  searchInput.addEventListener("input", () => {
    renderHistory(searchInput.value);
  });
}

// ===== LOAD LAST CHAT ON START =====
window.addEventListener("DOMContentLoaded", () => {
  renderHistory();
});

renderHistory();
console.log("🌑 DARK GPT History loaded - " + allChats.length + " chats");
