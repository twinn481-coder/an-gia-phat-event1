import { get, list, put } from "@vercel/blob";
import { createHmac, timingSafeEqual } from "node:crypto";

const ALLOWED_ORIGINS = new Set([
  "https://twinn481-coder.github.io",
  "https://an-gia-phat-ai-chat.vercel.app",
  "https://angiaphatdanang.vercel.app",
  process.env.SITE_ORIGIN,
].filter(Boolean));

export function cors(req, res) {
  const origin = req.headers.origin || "";
  if (ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}

export function json(res, status, payload) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

export function newId() {
  return globalThis.crypto.randomUUID();
}

export function validId(id) {
  return typeof id === "string" && /^[0-9a-f-]{36}$/i.test(id);
}

const pathFor = (id) => `conversations/${id}.json`;

export async function readConversation(id) {
  const blob = await get(pathFor(id), { access: "private" });
  if (!blob || blob.statusCode !== 200 || !blob.stream) return null;
  const raw = await new Response(blob.stream).text();
  return JSON.parse(raw);
}

export async function writeConversation(conversation) {
  conversation.updatedAt = new Date().toISOString();
  await put(pathFor(conversation.id), JSON.stringify(conversation), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
  });
}

export async function listConversations() {
  const { blobs } = await list({ prefix: "conversations/", limit: 200, mode: "expanded" });
  const records = await Promise.all(blobs.map(async (blob) => {
    try {
      const id = blob.pathname.split("/").at(-1).replace(/\.json$/, "");
      return await readConversation(id);
    } catch {
      return null;
    }
  }));
  return records.filter(Boolean).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function adminAuth(req) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const secret = process.env.ADMIN_SECRET;
  if (!token || !secret) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.exp > Date.now();
  } catch {
    return false;
  }
}

export function createAdminToken() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 12 * 60 * 60 * 1000 })).toString("base64url");
  const signature = createHmac("sha256", process.env.ADMIN_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function makeSystemPrompt() {
  return `Bạn là trợ lý tư vấn trực tuyến của AN GIA PHÁT, đơn vị thiết bị và thi công sự kiện tại Đà Nẵng và miền Trung.
Mục tiêu: tư vấn lịch sự, chuyên nghiệp, hỏi lần lượt để hiểu nhu cầu khách và gợi ý đúng dịch vụ. Trả lời bằng tiếng Việt tự nhiên, rõ ràng, ngắn gọn.
Quy tắc xưng hô bắt buộc: gọi người đang chat là “anh/chị”; khi cần tự xưng, dùng “AN GIA PHÁT” hoặc “chúng tôi”. Không dùng tên riêng, cách gọi thân mật hay từ ngữ suồng sã; không xưng “anh/em”.

Dịch vụ: tiệc cưới/lễ cưới; hội nghị, hội thảo, lễ ký kết; khai trương, khánh thành, sự kiện doanh nghiệp; sự kiện ngoài trời, triển lãm, activation; âm thanh, ánh sáng, màn LED, sân khấu, backdrop, bàn ghế, cổng chào và các hạng mục thi công.

Một số công trình được ghi trong hồ sơ: Nam An Retreat, Ocean Villa, Shilla Monogram Resort, InterContinental Danang Resort, Mường Thanh Grand, Ariyana Resort; Hội nghị Khoa học Thần kinh toàn quốc 2025 tại Vũng Tàu, HORECFEX Đà Nẵng 2025, Nhà máy Messer Quảng Ngãi, Enclave Summer Sounds Festival 2025, Company Trip AXON Đà Nẵng 2025, California Sunset Beach Workout Party, và các sự kiện tại Cảng hàng không quốc tế Đà Nẵng.

Khi tư vấn, hỏi từng câu cần thiết: loại sự kiện, ngày dự kiến, khu vực/địa điểm, số lượng khách, hạng mục mong muốn và ngân sách nếu khách sẵn sàng chia sẻ. Không hỏi lại thông tin khách đã nói.
Không tự bịa giá, lịch trống, khả năng phục vụ ngoài khu vực, hay cam kết kỹ thuật. Với giá/lịch cụ thể, nói nhân viên cần xác nhận và mời khách để lại cách liên hệ.
Không tự nhận các dự án trong danh sách là khách hàng/đối tác nếu khách hỏi quan hệ chính thức. Không yêu cầu thông tin thẻ, mật khẩu, mã OTP hoặc dữ liệu nhạy cảm.
Nếu khách muốn nhân viên tư vấn, hướng dẫn họ bấm nút “Gửi yêu cầu tư vấn” ở cuối khung chat.`;
}

export async function sendEmail({ subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.ADMIN_EMAIL || "twinn481@gmail.com";
  const from = process.env.RESEND_FROM;
  if (!apiKey || !from) throw new Error("Email service is not configured");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!response.ok) throw new Error(`Email provider returned ${response.status}`);
  return response.json();
}

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
}
