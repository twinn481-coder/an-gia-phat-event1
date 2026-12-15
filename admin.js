const API = "/api/admin";
const tokenKey = "agp_admin_token";
let token = sessionStorage.getItem(tokenKey) || "";
let activeId = "";
let knownMessages = new Map();
let hasLoaded = false;

const $ = (selector) => document.querySelector(selector);
const loginView = $("#login-view");
const inboxView = $("#inbox-view");
const errorBox = $("#login-error");
const connectionState = $("#connection-state");

async function request(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Không thể kết nối máy chủ.");
  return data;
}

function showInbox() {
  loginView.hidden = true;
  inboxView.hidden = false;
  $("#logout-button").hidden = false;
  $("#notify-button").hidden = !("Notification" in window) || Notification.permission === "granted";
  connectionState.textContent = "Đang nhận hội thoại";
  refreshList();
  if (!hasLoaded) {
    hasLoaded = true;
    setInterval(refreshList, 8000);
    setInterval(() => activeId && loadMessages(activeId), 4000);
  }
}

$("#login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  errorBox.textContent = "";
  try {
    const result = await request(API, {
      method: "POST",
      body: JSON.stringify({ action: "login", password: $("#admin-password").value }),
    });
    token = result.token;
    sessionStorage.setItem(tokenKey, token);
    $("#admin-password").value = "";
    showInbox();
  } catch (error) {
    errorBox.textContent = error.message;
  }
});

$("#logout-button").addEventListener("click", () => {
  token = "";
  sessionStorage.removeItem(tokenKey);
  activeId = "";
  inboxView.hidden = true;
  loginView.hidden = false;
  $("#logout-button").hidden = true;
  connectionState.textContent = "Đã đăng xuất";
});

$("#notify-button").addEventListener("click", async () => {
  if (!("Notification" in window)) return;
  const permission = await Notification.requestPermission();
  $("#notify-button").hidden = permission === "granted";
});

async function refreshList() {
  if (!token) return;
  try {
    const result = await request(`${API}?action=list`);
    const items = $("#conversation-items");
    const previousIds = new Set(knownMessages.keys());
    items.replaceChildren();
    let waiting = 0;
    for (const chat of result.conversations) {
      if (chat.status === "open") waiting++;
      const item = document.createElement("button");
      item.className = `conversation-item${chat.id === activeId ? " active" : ""}`;
      const title = document.createElement("strong");
      title.textContent = chat.contact?.name || "Khách đang chat";
      const preview = document.createElement("p");
      preview.textContent = chat.preview || "Chưa có tin nhắn";
      const meta = document.createElement("div");
      meta.className = "conversation-meta";
      const state = document.createElement("span");
      state.textContent = chat.status === "open" ? "Đang cần tư vấn" : "Đã gửi yêu cầu";
      const date = document.createElement("span");
      date.textContent = new Date(chat.updatedAt).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
      meta.append(state, date);
      item.append(title, preview, meta);
      item.addEventListener("click", () => selectChat(chat.id));
      items.append(item);
      const count = knownMessages.get(chat.id) || 0;
      if ("Notification" in window && Notification.permission === "granted" &&
          chat.id !== activeId && ((previousIds.has(chat.id) && chat.count > count) || (!previousIds.has(chat.id) && knownMessages.size > 0))) {
        new Notification("Tin nhắn mới · AN GIA PHÁT", { body: preview.textContent });
      }
      knownMessages.set(chat.id, chat.count);
    }
    $("#unread-count").textContent = String(waiting);
  } catch (error) {
    connectionState.textContent = error.message;
    if (error.message.includes("hết hạn")) {
      token = "";
      sessionStorage.removeItem(tokenKey);
      inboxView.hidden = true;
      loginView.hidden = false;
    }
  }
}

async function selectChat(id) {
  activeId = id;
  $("#empty-state").hidden = true;
  $("#chat-view").hidden = false;
  await loadMessages(id);
  refreshList();
}

async function loadMessages(id) {
  try {
    const { conversation } = await request(`${API}?action=messages&id=${encodeURIComponent(id)}`);
    const customer = conversation.contact || {};
    $("#chat-customer").textContent = customer.name || "Khách đang chat";
    $("#chat-contact").textContent = [customer.phone, customer.email].filter(Boolean).join(" · ");
    $("#chat-status").textContent = conversation.status === "open" ? "Đang mở" : "Đã kết thúc";
    const box = $("#admin-messages");
    const oldScroll = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.replaceChildren();
    for (const message of conversation.messages) {
      const bubble = document.createElement("div");
      bubble.className = `admin-message ${message.role}`;
      const text = document.createElement("span");
      text.textContent = message.text;
      const stamp = document.createElement("small");
      stamp.textContent = `${message.role === "assistant" ? "AI" : message.role === "admin" ? "AN GIA PHÁT" : "Khách"} · ${new Date(message.at).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}`;
      bubble.append(text, stamp);
      box.append(bubble);
    }
    if (oldScroll) box.scrollTop = box.scrollHeight;
  } catch (error) {
    connectionState.textContent = error.message;
  }
}

$("#reply-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!activeId) return;
  const input = $("#reply-input");
  const text = input.value.trim();
  if (!text) return;
  input.disabled = true;
  try {
    await request(API, {
      method: "POST",
      body: JSON.stringify({ action: "reply", conversationId: activeId, text }),
    });
    input.value = "";
    await loadMessages(activeId);
    await refreshList();
  } catch (error) {
    connectionState.textContent = error.message;
  } finally {
    input.disabled = false;
    input.focus();
  }
});

if (token) showInbox();
