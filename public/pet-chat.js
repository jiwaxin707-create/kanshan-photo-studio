window.createKanshanChat = function (pet) {
  const dialog = document.createElement("dialog");
  dialog.setAttribute("aria-labelledby", "chatTitle");
  dialog.className = "pet-chat";
  dialog.innerHTML = `<style>
    .pet-chat{pointer-events:auto;position:fixed;inset:0;margin:auto;width:min(410px,calc(100vw - 24px));max-height:90dvh;overflow:auto;padding:20px;border:1px solid #9fae9a;border-radius:20px;background:#fffdf6;color:#203f33;box-shadow:0 18px 70px #15291c44}
    .pet-chat::backdrop{background:#192e2580}.pet-chat header,.chat-actions{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .pet-chat h2{margin:2px 0;font-size:21px}.pet-chat small{color:#526754}.pet-chat button{border:1px solid #bdcabb;border-radius:12px;min-height:40px;padding:5px 12px}
    .pet-chat textarea{width:100%;resize:vertical;max-height:15dvh;padding:10px;margin:8px 0;border:1px solid #aabbaa;border-radius:10px;font:16px/1.4 inherit;font-family:inherit;font-size:16px;background:white;color:#1a3426}
    .chat-log{max-height:36dvh;overflow:auto;overscroll-behavior:contain}.chat-log p{width:fit-content;max-width:93%;border-radius:12px;padding:9px 12px;background:#edf2e7;white-space:pre-wrap;overflow-wrap:anywhere}
    .chat-log p[data-role=user]{margin-left:auto;background:#f7e4d5}.chat-actions{justify-content:flex-end}.chat-actions button[type=submit]{background:#245640;color:white;border-color:#245640}
    .chat-status{min-height:1.35em;margin:6px 0;color:#645940;font-size:12px}
  </style><header><div><small class="chat-persona"></small><h2 id="chatTitle">和看山聊聊</h2></div><button type="button" class="chat-close" aria-label="关闭聊天">关闭</button></header>
  <p><small>发送后，最近对话和当前地点会交给云端 AI 回答。</small></p><div class="chat-log" role="log" aria-live="polite"></div>
  <form><label>想对看山说什么？<textarea rows="2" maxlength="400" placeholder="我一看到镜头就紧张…" required></textarea></label>
  <div class="chat-actions"><button type="submit">发送</button></div><p class="chat-status" role="status"></p></form>`;
  pet.shadow.append(dialog);
  const find = s => dialog.querySelector(s);
  const field = find("textarea"), log = find(".chat-log"), status = find(".chat-status");
  const send = find("button[type=submit]");
  const history = [];
  function display(role, content) {
    const p = document.createElement("p");
    p.dataset.role = role;
    p.textContent = content;
    log.append(p);
    log.scrollTop = log.scrollHeight;
    return p;
  }
  find(".chat-close").onclick = () => dialog.close();
  find("form").onsubmit = async event => {
    event.preventDefault();
    const content = field.value.trim();
    if (!content || send.disabled) return;
    const messages = [...history.slice(-8), { role: "user", content }];
    const pending = display("user", content);
    field.readOnly = true;
    send.disabled = true;
    status.textContent = "看山正在想怎么回你…";
    try {
      const response = await fetch("/api/pet-chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ persona: pet.persona.key, place: pet.opts.chatPlace?.() || "", messages }),
        signal: AbortSignal.timeout(25000),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.reply) throw Error(data.message || "暂时连不上看山，可以再发一次。");
      display("assistant", data.reply);
      history.splice(0, history.length, ...messages.slice(-7), { role: "assistant", content: data.reply });
      field.value = "";
      status.textContent = "";
    } catch (error) {
      pending.remove();
      status.textContent = error.name === "Error" ? error.message : "网络连接中断，可以再发一次。";
    } finally {
      field.readOnly = false;
      send.disabled = false;
    }
  };
  return {
    get open() { return dialog.open; },
    show() {
      pet.menu(false);
      pet.clearLine();
      find(".chat-persona").textContent = `${pet.persona.name} · AI 拍照搭子`;
      if (!dialog.open) dialog.showModal();
    },
  };
};
