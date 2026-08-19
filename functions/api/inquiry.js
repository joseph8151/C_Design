/**
 * Cloudflare Pages Function — 상담/프로젝트 문의 접수
 * POST /api/inquiry
 *
 * Delivery is configured entirely through environment variables, so the studio
 * can change where enquiries land without touching this file:
 *
 *   INQUIRY_WEBHOOK_URL  Slack / Discord / Zapier 등 웹훅 (JSON POST)
 *   RESEND_API_KEY       Resend API 키 (이메일 발송)
 *   INQUIRY_TO           수신 이메일 주소 (RESEND_API_KEY 와 함께 사용)
 *   INQUIRY_FROM         발신 주소 (Resend 에서 인증한 도메인, 기본값 아래)
 *
 * KV 네임스페이스를 INQUIRIES 라는 이름으로 바인딩하면 모든 접수 건이
 * 함께 저장되어 발송이 실패해도 기록이 남습니다.
 */

const FIELDS = [
  ["company", "Company / Brand"],
  ["name", "Name"],
  ["phone", "Phone"],
  ["email", "Email"],
  ["projectType", "Project Type"],
  ["budget", "Budget Range"],
  ["location", "Project Location"],
  ["schedule", "Desired Schedule"],
  ["meeting", "Preferred Meeting"],
  ["description", "Project Description"],
];

const LIMITS = { name: 100, email: 200, phone: 50, company: 200, description: 5000, default: 300 };

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function clean(value, key) {
  if (typeof value !== "string") return "";
  const max = LIMITS[key] || LIMITS.default;
  return value.trim().slice(0, max);
}

export async function onRequestPost({ request, env }) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ ok: false, error: "요청 형식이 올바르지 않습니다." }, 400);
  }

  // Bots fill every field they find; a real person never sees this one.
  if (clean(payload.website, "default")) return json({ ok: true });

  const data = {};
  for (const [key] of FIELDS) data[key] = clean(payload[key], key);

  if (!data.name) return json({ ok: false, error: "이름을 입력해 주세요." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    return json({ ok: false, error: "이메일 주소를 확인해 주세요." }, 400);
  }
  if (payload.consent !== true) {
    return json({ ok: false, error: "개인정보 수집·이용에 동의해 주세요." }, 400);
  }

  const received = new Date().toISOString();
  const summary = FIELDS.map(([key, label]) => `${label}: ${data[key] || "-"}`).join("\n");
  const subject = `[상담문의] ${data.company || data.name} — ${data.projectType || "기타"}`;
  const body = `${summary}\n\n접수: ${received}\n경로: ${request.headers.get("referer") || "-"}`;

  // Keep a copy first: a stored enquiry survives a delivery outage.
  if (env.INQUIRIES) {
    try {
      await env.INQUIRIES.put(`inquiry:${received}:${crypto.randomUUID()}`,
        JSON.stringify({ ...data, received }));
    } catch (e) {
      console.error("KV write failed", e);
    }
  }

  const delivered = [];
  const failed = [];

  if (env.INQUIRY_WEBHOOK_URL) {
    try {
      const res = await fetch(env.INQUIRY_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // `text` suits Slack and Discord; the raw fields suit everything else.
        body: JSON.stringify({ text: `${subject}\n\n${body}`, subject, received, ...data }),
      });
      res.ok ? delivered.push("webhook") : failed.push(`webhook ${res.status}`);
    } catch (e) {
      failed.push("webhook " + e.message);
    }
  }

  if (env.RESEND_API_KEY && env.INQUIRY_TO) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: env.INQUIRY_FROM || "CERTO DESIGN <onboarding@resend.dev>",
          to: [env.INQUIRY_TO],
          reply_to: data.email,
          subject,
          text: body,
        }),
      });
      res.ok ? delivered.push("email") : failed.push(`email ${res.status}`);
    } catch (e) {
      failed.push("email " + e.message);
    }
  }

  if (failed.length) console.error("inquiry delivery failed:", failed.join(" | "));

  // Stored counts as received. Nothing stored and nothing delivered means the
  // submission would be lost — say so rather than showing a false success.
  if (!delivered.length && !env.INQUIRIES) {
    return json({
      ok: false,
      error: "문의 접수 설정이 완료되지 않았습니다. 이메일로 보내주세요.",
      unconfigured: true,
    }, 503);
  }

  return json({ ok: true });
}

// Method-specific handlers take precedence, so this only ever sees non-POST.
export function onRequest() {
  return new Response("Method Not Allowed", { status: 405, headers: { Allow: "POST" } });
}
