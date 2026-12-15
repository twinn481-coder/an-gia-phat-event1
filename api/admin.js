import {
  cors, json, adminAuth, createAdminToken, listConversations,
  readConversation, writeConversation, validId,
} from "./_lib.js";
import { timingSafeEqual } from "node:crypto";

export default async function handler(req, res) {
  if (cors(req, res)) return;
  if (req.method === "POST" && req.body?.action === "login") {
    const submitted = Buffer.from(String(req.body.password || ""));
    const expected = Buffer.from(String(process.env.ADMIN_PASSWORD || ""));
    if (!expected.length || submitted.length !== expected.length || !timingSafeEqual(submitted, expected)) {
      return json(res, 401, { error: "Mật khẩu không đúng." });
    }
    return json(res, 200, { token: createAdminToken() });
  }
  if (!(await adminAuth(req))) return json(res, 401, { error: "Phiên quản lý hết hạn. Vui lòng đăng nhập lại." });

  if (req.method === "GET" && req.query?.action === "list") {
    const conversations = await listConversations();
    return json(res, 200, { conversations: conversations.map((c) => ({
      id: c.id, status: c.status, createdAt: c.createdAt, updatedAt: c.updatedAt,
      contact: c.contact || {}, count: c.messages.length,
      preview: c.messages.at(-1)?.text || "",
    })) });
  }

  if (req.method === "GET" && req.query?.action === "messages") {
    const id = req.query?.id;
    if (!validId(id)) return json(res, 400, { error: "Mã chat không hợp lệ." });
    const conversation = await readConversation(id);
    if (!conversation) return json(res, 404, { error: "Không tìm thấy cuộc trò chuyện." });
    return json(res, 200, { conversation });
  }

  if (req.method === "POST" && req.body?.action === "reply") {
    const { conversationId, text } = req.body;
    if (!validId(conversationId) || typeof text !== "string" || !text.trim() || text.length > 1200) {
      return json(res, 400, { error: "Nội dung trả lời không hợp lệ." });
    }
    const conversation = await readConversation(conversationId);
    if (!conversation) return json(res, 404, { error: "Không tìm thấy cuộc trò chuyện." });
    conversation.status = "open";
    conversation.messages.push({ role: "admin", text: text.trim(), at: new Date().toISOString() });
    await writeConversation(conversation);
    return json(res, 200, { ok: true });
  }
  return json(res, 405, { error: "Method not allowed" });
}
