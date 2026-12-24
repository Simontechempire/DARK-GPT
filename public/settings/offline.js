function showOfflineBanner() {
  let banner = document.getElementById("settingsOfflineBanner");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "settingsOfflineBanner";
    banner.className = "offline-banner";
    banner.textContent = "Hmmm it looks like you are offline, try to reconnect.";
    const top = document.querySelector(".settings-top");
    if (top && top.parentElement) {
      top.parentElement.insertBefore(banner, top.nextSibling);
    } else {
      document.body.prepend(banner);
    }
  }
  banner.classList.remove("hidden");
  const sendBtn = document.getElementById("sendBtn");
  if (sendBtn) sendBtn.disabled = true;
  const testVoiceBtn = document.getElementById("testVoiceBtn");
  if (testVoiceBtn) testVoiceBtn.disabled = true;
}

function hideOfflineBanner() {
  const banner = document.getElementById("settingsOfflineBanner");
  if (banner) banner.classList.add("hidden");
  const sendBtn = document.getElementById("sendBtn");
  if (sendBtn) sendBtn.disabled = false;
  const testVoiceBtn = document.getElementById("testVoiceBtn");
  if (testVoiceBtn) testVoiceBtn.disabled = false;
}

function checkOffline() {
  if (!navigator.onLine) showOfflineBanner();
  else hideOfflineBanner();
}

window.addEventListener("online", hideOfflineBanner);
window.addEventListener("offline", showOfflineBanner);
document.addEventListener("DOMContentLoaded", checkOffline);
checkOffline();
