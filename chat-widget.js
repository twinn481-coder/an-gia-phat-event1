(() => {
  const API = (window.AGP_CHAT_API || "https://an-gia-phat-ai-chat.vercel.app/api").replace(/\/$/, "");
  const style = document.createElement("style");
  style.textContent = `
    .agp-chat-launch{position:fixed;z-index:80;right:22px;bottom:22px;border:0;border-radius:999px;background:#45111f;color:#fff;padding:14px 20px;display:flex;align-items:center;gap:10px;box-shadow:0 10px 30px #2c0b1744;font:600 12px "Be Vietnam Pro",Arial,sans-serif;cursor:pointer}
    .agp-chat-launch:hover{background:#5d1b2b;transform:translateY(-2px)}
    .agp-chat-launch i{width:9px;height:9px;border-radius:50%;background:#e7c7aa;display:block}
    .agp-chat-box{position:fixed;z-index:81;right:22px;bottom:84px;width:min(370px,calc(100vw - 28px));height:min(570px,calc(100vh - 115px));background:#fff;border:1px solid #e8dcd1;box-shadow:0 18px 60px #210b1740;display:flex;flex-direction:column;color:#291019;font-family:"Be Vietnam Pro",Arial,sans-serif}
    .agp-chat-box[hidden]{display:none}
    .agp-chat-head{padding:16px 17px;background:#45111f;color:#fff;display:flex;align-items:center;justify-content:space-between}
    .agp-chat-head strong{font:500 18px "Playfair Display",Georgia,serif;display:block}
    .agp-chat-head small{font-size:9px;opacity:.75;letter-spacing:.08em}
    .agp-chat-close{border:0;background:transparent;color:#fff;font-size:24px;cursor:pointer}
    .agp-chat-messages{flex:1;overflow:auto;padding:15px 12px;display:flex;flex-direction:column;gap:9px;background:#fcfaf7}
    .agp-chat-bubble{max-width:88%;padding:10px 12px;border-radius:13px 13px 13px 3px;background:#fff;border:1px solid #eee5dc;font-size:11px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
    .agp-chat-bubble.user{align-self:flex-end;background:#f1e7dd;border-color:#f1e7dd;border-radius:13px 13px 3px 13px}
    .agp-chat-bubble.admin{align-self:flex-end;background:#45111f;color:#fff;border-color:#45111f;border-radius:13px 13px 3px 13px}
    .agp-chat-time{display:block;opacity:.55;font-size:8px;margin-top:5px}
    .agp-chat-form{display:flex;gap:7px;padding:10px;border-top:1px solid #eee5dc}
    .agp-chat-form input{flex:1;min-width:0;height:39px;border:1px solid #e5dacf;padding:0 10px;font:11px "Be Vietnam Pro",Arial,sans-serif}
    .agp-chat-form button,.agp-end-open{border:0;border-radius:22px;background:#45111f;color:#fff;padding:0 15px;font:600 10px "Be Vietnam Pro",Arial,sans-serif;cursor:pointer}
    .agp-chat-form button:disabled{opacity:.5}
    .agp-chat-note{margin:0;padding:0 12px 9px;color:#8a7a71;font-size:8px;text-align:center}
    .agp-chat-request{padding:15px;background:#fff;border-top:1px solid #eee5dc;display:grid;gap:8px;overflow:auto}
    .agp-chat-request[hidden]{display:none}
    .agp-chat-request h3{margin:0;font:500 18px "Playfair Display",Georgia,serif}
    .agp-chat-request p{margin:0;color:#776a63;font-size:10px;line-height:1.6}
    .agp-chat-request input{height:36px;border:1px solid #e5dacf;padding:0 9px;font:10px "Be Vietnam Pro",Arial,sans-serif}
    .agp-consent{display:flex;align-items:flex-start;gap:7px;color:#65564e;font-size:9px;line-height:1.5}
    .agp-consent input{width:14px;height:14px;flex:none;margin:1px 0 0}
    .agp-end-actions{display:flex;gap:8px}.agp-end-actions button{height:36px;padding:0 12px}
    .agp-end-cancel{border:1px solid #e0d4c8;background:#fff;color:#51434a;border-radius:20px;font:600 9px "Be Vietnam Pro",Arial,sans-serif}
    .agp-chat-status{min-height:13px;margin:0;color:#9a3447;font-size:9px}
    .agp-chat-foot{padding:0 10px 9px;display:flex;justify-content:center}
    .agp-end-open{height:27px;background:transparent;color:#6f4c50;border:1px solid #e6dcd2;font-size:8px}
    @media(max-width:520px){.agp-chat-launch{right:14px;bottom:14px;padding:13px 16px}.agp-chat-box{right:8px;bottom:72px;width:calc(100vw - 16px);height:min(590px,calc(100dvh - 88px))}}
  `;
  document.head.append(style);

  const launch = document.createElement("button");
  launch.className = "agp-chat-launch";
  launch.innerHTML = "<i></i><span>TƯ VẤN CÙNG AI</span>";
  launch.setAttribute("aria-label", "Mở khung tư vấn AN GIA PHÁT");
  const box = document.createElement("section");
  box.className = "agp-chat-box";
  box.hidden = true;
  box.innerHTML = `
    <header class="agp-chat-head"><div><strong>AN GIA PHÁT</strong><small>TƯ VẤN SỰ KIỆN · TRỰC TUYẾN</small></div><button class="agp-chat-close" aria-label="Đóng">×</button></header>
    <div class="agp-chat-messages" aria-live="polite"></div>
    <form class="agp-chat-form"><input maxlength="1200" aria-label="Tin nhắn" placeholder="Quý khách đang cần tư vấn sự kiện gì?" required><button type="submit">Gửi</button></form>
    <p class="agp-chat-note">Trợ lý AI có thể cần nhân viên xác nhận giá và lịch trống.</p>
    <div class="agp-chat-foot"><button class="agp-end-open" type="button">Gửi yêu cầu tư vấn & kết thúc chat</button></div>
    <form class="agp-chat-request" hidden>
      <h3>Để AN GIA PHÁT liên hệ Quý khách</h3><p>Vui lòng cung cấp thông tin liên hệ và đồng ý gửi nội dung trò chuyện để nhân viên tiếp tục tư vấn.</p>
      <input name="name" maxlength="100" placeholder="Họ và tên (không bắt buộc)">
      <input name="phone" maxlength="40" placeholder="Số điện thoại (không bắt buộc)">
      <input name="email" type="email" maxlength="150" placeholder="Email (không bắt buộc)">
      <label class="agp-consent"><input name="consent" type="checkbox" required><span>Tôi đồng ý gửi toàn bộ cuộc trò chuyện và thông tin đã cung cấp cho AN GIA PHÁT để được tư vấn.</span></label>
      <div class="agp-end-actions"><button type="button" class="agp-end-cancel">Quay lại chat</button><button type="submit" class="agp-end-open">Gửi yêu cầu</button></div>
      <p class="agp-chat-status" role="status"></p>
    </form>`;
  document.body.append(launch, box);

  const messagesBox = box.querySelector(".agp-chat-messages");
  const chatForm = box.querySelector(".agp-chat-form");
  const messageInput = chatForm.querySelector("input");
  const requestForm = box.querySelector(".agp-chat-request");
  const status = box.querySelector(".agp-chat-status");
  let conversationId = sessionStorage.getItem("agp_chat_id") || "";
  let displayedCount = 0;
  let lastServerCount = 0;
  let poller;
  let busy = false;

  function addMessage(message) {
    const bubble = document.createElement("div");
    bubble.className = `agp-chat-bubble ${message.role === "user" ? "user" : message.role === "admin" ? "admin" : ""}`;
    const text = document.createElement("span");
    text.textContent = message.text || "";
    const stamp = document.createElement("small");
    stamp.className = "agp-chat-time";
    stamp.textContent = message.role === "assistant" ? "AN GIA PHÁT" : message.role === "admin" ? "Nhân viên AN GIA PHÁT" : "Quý khách";
    bubble.append(text, stamp);
    messagesBox.append(bubble);
    messagesBox.scrollTop = messagesBox.scrollHeight;
    displayedCount++;
  }

  function openChat() {
    box.hidden = false;
    launch.hidden = true;
    if (!displayedCount) addMessage({ role: "assistant", text: "AN GIA PHÁT kính chào Quý khách. Quý khách đang chuẩn bị loại sự kiện nào? Chúng tôi có thể tư vấn phù hợp hơn khi biết ngày tổ chức, địa điểm và số lượng khách dự kiến." });
    messageInput.focus();
    if (conversationId) startPolling();
  }

  function closeChat() {
    box.hidden = true;
    launch.hidden = false;
    requestForm.hidden = true;
    chatForm.hidden = false;
  }

  async function sendMessage(text) {
    if (busy) return;
    busy = true;
    chatForm.querySelector("button").disabled = true;
    addMessage({ role: "user", text });
    const typing = document.createElement("div");
    typing.className = "agp-chat-bubble";
    typing.textContent = "AN GIA PHÁT đang xem yêu cầu của Quý khách…";
    messagesBox.append(typing);
    messagesBox.scrollTop = messagesBox.scrollHeight;
    try {
      const response = await fetch(`${API}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId, message: text }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Chưa gửi được tin nhắn.");
      conversationId = result.conversationId;
      sessionStorage.setItem("agp_chat_id", conversationId);
      typing.remove();
      const latest = result.messages?.at(-1);
      if (latest?.role === "assistant") addMessage(latest);
      lastServerCount = result.messageCount || 0;
      startPolling();
    } catch (error) {
      typing.remove();
      addMessage({ role: "assistant", text: `${error.message} Quý khách có thể liên hệ AN GIA PHÁT qua mục Liên hệ trên website.` });
    } finally {
      busy = false;
      chatForm.querySelector("button").disabled = false;
      messageInput.focus();
    }
  }

  function startPolling() {
    if (poller || !conversationId) return;
    poller = setInterval(async () => {
      if (box.hidden || !conversationId) return;
      try {
        const response = await fetch(`${API}/chat?id=${encodeURIComponent(conversationId)}&after=${lastServerCount}`);
        if (!response.ok) return;
        const data = await response.json();
        for (const message of data.messages || []) addMessage(message);
        lastServerCount = data.total || lastServerCount;
        if (data.status === "closed") {
          clearInterval(poller);
          poller = null;
        }
      } catch { /* retry on the next interval */ }
    }, 5000);
  }

  launch.addEventListener("click", openChat);
  box.querySelector(".agp-chat-close").addEventListener("click", closeChat);
  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = messageInput.value.trim();
    if (!text) return;
    messageInput.value = "";
    sendMessage(text);
  });
  box.querySelector(".agp-end-open").addEventListener("click", () => {
    requestForm.hidden = false;
    chatForm.hidden = true;
    requestForm.querySelector("input[name=name]").focus();
  });
  box.querySelector(".agp-end-cancel").addEventListener("click", () => {
    requestForm.hidden = true;
    chatForm.hidden = false;
    status.textContent = "";
  });
  requestForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "";
    if (!conversationId) {
      status.textContent = "Quý khách vui lòng gửi ít nhất một tin nhắn để bắt đầu cuộc trò chuyện.";
      return;
    }
    const submit = requestForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    const form = new FormData(requestForm);
    try {
      const response = await fetch(`${API}/end-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId,
          name: form.get("name"),
          phone: form.get("phone"),
          email: form.get("email"),
          consent: form.get("consent") === "on",
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Chưa gửi được yêu cầu.");
      addMessage({ role: "assistant", text: "Xin cảm ơn Quý khách. AN GIA PHÁT đã nhận được yêu cầu và nhân viên sẽ liên hệ trong thời gian sớm nhất." });
      sessionStorage.removeItem("agp_chat_id");
      conversationId = "";
      requestForm.hidden = true;
      chatForm.hidden = false;
      if (poller) clearInterval(poller);
      poller = null;
    } catch (error) {
      status.textContent = error.message;
    } finally {
      submit.disabled = false;
    }
  });
})();
