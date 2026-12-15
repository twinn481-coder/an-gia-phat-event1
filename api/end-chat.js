import { cors, json, validId, readConversation, writeConversation, sendEmail, escapeHtml } from "./_lib.js";

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const { conversationId, name = "", phone = "", email = "", consent = false } = req.body || {};
  if (!validId(conversationId)) return json(res, 400, { error: "Mã cuộc trò chuyện không hợp lệ." });
  if (!consent) return json(res, 400, { error: "Khách cần đồng ý chia sẻ nội dung chat trước khi gửi yêu cầu." });
  if (String(name).length > 100 || String(phone).length > 40 || String(email).length > 150) {
    return json(res, 400, { error: "Thông tin liên hệ không hợp lệ." });
  }
  const conversation = await readConversation(conversationId);
  if (!conversation) return json(res, 404, { error: "Không tìm thấy cuộc trò chuyện." });
  conversation.contact = { name: String(name).trim(), phone: String(phone).trim(), email: String(email).trim() };
  conversation.status = "closed";
  conversation.endedAt = new Date().toISOString();
  await writeConversation(conversation);

  const transcript = conversation.messages.map((m) =>
    `<p><b>${m.role === "user" ? "Khách" : m.role === "admin" ? "Nhân viên" : "AI"}:</b><br>${escapeHtml(m.text).replace(/\n/g, "<br>")}</p>`
  ).join("");
  try {
    await sendEmail({
      subject: `Yêu cầu tư vấn mới${conversation.contact.name ? ` · ${escapeHtml(conversation.contact.name)}` : ""}`,
      html: `<h2>Khách yêu cầu tư vấn AN GIA PHÁT</h2><p><b>Tên:</b> ${escapeHtml(conversation.contact.name || "Chưa cung cấp")}<br><b>Điện thoại:</b> ${escapeHtml(conversation.contact.phone || "Chưa cung cấp")}<br><b>Email:</b> ${escapeHtml(conversation.contact.email || "Chưa cung cấp")}<br><b>Mã chat:</b> ${conversation.id}</p><hr><h3>Toàn bộ cuộc trò chuyện</h3>${transcript}`,
    });
    return json(res, 200, { ok: true });
  } catch {
    return json(res, 503, { error: "Đã lưu yêu cầu, nhưng dịch vụ email chưa sẵn sàng. Nhân viên vẫn xem được chat trong trang quản lý." });
  }
}
