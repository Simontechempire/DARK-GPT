document.getElementById("aboutBackBtn").addEventListener("click", () => {
  window.location.href = "/settings/settings.html";
});

// Nice popup instead of alert()
function showPopup(title, text) {
  // remove old popup if exists
  const old = document.getElementById("aboutPopup");
  if (old) old.remove();

  const div = document.createElement("div");
  div.id = "aboutPopup";
  div.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center;z-index:100";
  div.innerHTML = `
    <div style="background:#212121;width:100%;max-width:500px;border-radius:24px 24px 0 0;padding:24px 20px 32px;animation:slideUp .25s ease">
      <h3 style="font-size:18px;margin-bottom:10px">${title}</h3>
      <p style="font-size:14px;line-height:1.6;color:#d1d1d1">${text}</p>
      <button id="closePopup" style="width:100%;padding:13px;border-radius:999px;background:#ececec;color:#171717;font-weight:600;margin-top:20px">Got it</button>
    </div>
  `;
  document.body.appendChild(div);
  document.getElementById("closePopup").onclick = () => div.remove();
  div.onclick = (e) => { if (e.target === div) div.remove(); };
}

document.getElementById("aboutHelpBtn").addEventListener("click", () => {
  showPopup("How to use DARK GPT", "Tap <b>New Chat</b> to start.<br><br>Tap <b>Mic</b> to speak.<br>Use the voice controls to speak replies with your device voice engine.<br><br>Long press your message to Edit. Swipe to open menu.");
});

document.getElementById("aboutContactBtn").addEventListener("click", () => {
  showPopup("Contact DARK GPT Labs", "Email and WhatsApp coming soon.<br><br>We are building this for you.<br><br>Built in Uganda, for the world.");
});
