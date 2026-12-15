import {
  cors, json, newId, validId, readConversation, writeConversation,
  makeSystemPrompt, sendEmail, escapeHtml,
} from "./_lib.js";

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method === "POST") return handlePost(req, res);
  if (req.method === "GET") return handleGet(req, res);
  return json(res, 405, { error: "Method not allowed" });
}

async function handlePost(req, res) {
  if (!process.env.OPENAI_API_KEY) return json(res, 503, { error: "Dịch vụ tư vấn đang được cấu hình. Quý khách vui lòng thử lại sau." });
  const { conversationId, message } = req.body || {};
  if (typeof message !== "string" || !message.trim() || message.length > 1200) {
    return json(res, 400, { error: "Tin nhắn không hợp lệ." });
  }
  let conversation;
  if (conversationId && validId(conversationId)) {
    conversation = await readConversation(conversationId);
  }
  if (!conversation) {
    conversation = {
      id: newId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      status: "open",
      contact: {},
      messages: [],
      notified: false,
    };
  }
  if (conversation.status === "closed") return json(res, 409, { error: "Cuộc trò chuyện đã kết thúc. Quý khách có thể mở cuộc trò chuyện mới." });
  if (conversation.messages.length >= 40) return json(res, 429, { error: "Cuộc trò chuyện đã đạt giới hạn. Quý khách vui lòng gửi yêu cầu tư vấn để nhân viên hỗ trợ." });

  conversation.messages.push({ role: "user", text: message.trim(), at: new Date().toISOString() });
  const prior = conversation.messages.slice(-16).map((item) => ({
    role: item.role === "assistant" ? "assistant" : "user",
    content: item.text,
  }));
  const model = process.env.OPENAI_MODEL || "gpt-6-luna";
  const aiResponse = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      store: false,
      input: [{ role: "system", content: makeSystemPrompt() }, ...prior],
      max_output_tokens: 450,
    }),
  });
  if (!aiResponse.ok) {
    conversation.messages.pop();
    await writeConversation(conversation);
    return json(res, 502, { error: "AI chưa phản hồi được. Mời khách thử lại sau hoặc liên hệ trực tiếp." });
  }
  const result = await aiResponse.json();
  const answer = result.output_text || result.output?.flatMap((item) => item.content || [])
    .filter((item) => item.type === "output_text").map((item) => item.text).join("\n") || "";
  if (!answer) return json(res, 502, { error: "AI chưa tạo được câu trả lời. Mời khách thử lại sau." });
  conversation.messages.push({ role: "assistant", text: answer, at: new Date().toISOString() });
  await writeConversation(conversation);

  if (!conversation.notified && process.env.RESEND_API_KEY && process.env.RESEND_FROM) {
    conversation.notified = true;
    await writeConversation(conversation);
    const preview = escapeHtml(message.trim().slice(0, 240));
    sendEmail({
      subject: "Khách mới đang cần tư vấn · AN GIA PHÁT",
      html: `<p>Website vừa có khách bắt đầu trò chuyện.</p><p><b>Tin nhắn đầu tiên:</b><br>${preview}</p><p>Mở hộp quản lý tại <a href="${escapeHtml(process.env.ADMIN_URL || "")}">Vercel Admin</a> để xem và trả lời.</p>`,
    }).catch(() => {});
  }
  return json(res, 200, {
    conversationId: conversation.id,
    answer,
    messages: conversation.messages.slice(-4),
    messageCount: conversation.messages.length,
  });
}

async function handleGet(req, res) {
  const id = req.query?.id;
  if (!validId(id)) return json(res, 400, { error: "Mã cuộc trò chuyện không hợp lệ." });
  const conversation = await readConversation(id);
  if (!conversation) return json(res, 404, { error: "Không tìm thấy cuộc trò chuyện." });
  const after = Number(req.query?.after || 0);
  return json(res, 200, {
    status: conversation.status,
    total: conversation.messages.length,
    messages: conversation.messages.slice(Math.max(0, after)),
  });
}
