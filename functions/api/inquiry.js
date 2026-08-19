/**
 * Cloudflare Pages Function — 상담/프로젝트 문의 접수
 * POST /api/inquiry
 *
 * Delivery is configured entirely through environment variables, so the studio
 * can change where enquiries land without touching this file:
 *
 *   RESEND_API_KEY       Resend API 키 (이메일 발송) — 현재 사용 중인 방식
 *   INQUIRY_TO           수신 이메일 주소 (필수, RESEND_API_KEY 와 함께)
 *   INQUIRY_FROM         발신 주소. 생략하면 Resend 기본 주소를 쓰며, 이 경우
 *                        Resend 계정 소유자 이메일로만 발송됩니다.
 *   INQUIRY_AUTOREPLY    "true" 로 두면 문의자에게 접수 확인 메일을 보냅니다.
 *                        (도메인 인증을 마친 INQUIRY_FROM 이 있어야 동작)
 *   INQUIRY_WEBHOOK_URL  선택. Slack / Discord 등 웹훅으로도 함께 전달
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

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
  const receivedKST = new Date().toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "long",
    timeStyle: "short",
  });
  const summary = FIELDS.map(([key, label]) => `${label}: ${data[key] || "-"}`).join("\n");
  const subject = `[상담문의] ${data.company || data.name} — ${data.projectType || "기타"}`;
  const body = `${summary}\n\n접수: ${receivedKST} (KST)\n경로: ${request.headers.get("referer") || "-"}`;

  // A readable email beats a wall of text when it arrives on a phone.
  const rows = FIELDS.filter(([key]) => data[key])
    .map(([key, label]) => {
      const value = escapeHtml(data[key]).replace(/\n/g, "<br>");
      return `<tr>
        <td style="padding:10px 16px 10px 0;vertical-align:top;white-space:nowrap;
                   font:600 11px/1.4 Helvetica,Arial,sans-serif;letter-spacing:.08em;
                   text-transform:uppercase;color:#8a8a8a;">${label}</td>
        <td style="padding:10px 0;vertical-align:top;
                   font:400 15px/1.6 Helvetica,Arial,sans-serif;color:#191919;">${value}</td>
      </tr>`;
    })
    .join("");

  const html = `<div style="background:#f7f5f0;padding:32px 20px;">
    <div style="max-width:640px;margin:0 auto;background:#fff;padding:32px;">
      <p style="margin:0 0 4px;font:700 11px/1 Helvetica,Arial,sans-serif;
                letter-spacing:.2em;text-transform:uppercase;color:#ff5c35;">Certo Design</p>
      <h1 style="margin:0 0 24px;font:700 24px/1.2 Helvetica,Arial,sans-serif;
                 letter-spacing:-.02em;color:#191919;">새 상담 문의</h1>
      <table style="width:100%;border-collapse:collapse;border-top:1px solid #e5e1d8;">${rows}</table>
      <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e5e1d8;
                font:400 12px/1.6 Helvetica,Arial,sans-serif;color:#8a8a8a;">
        접수: ${escapeHtml(receivedKST)} (KST)<br>
        이 메일에 그대로 회신하면 문의자에게 전달됩니다.
      </p>
    </div>
  </div>`;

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
    const from = env.INQUIRY_FROM || "CERTO DESIGN <onboarding@resend.dev>";
    const send = async (payload) => {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      if (res.ok) return true;
      // Resend explains refusals in the body — keep it, it is the difference
      // between "unverified domain" and "bad key".
      const detail = await res.text().catch(() => "");
      throw new Error(`${res.status} ${detail.slice(0, 300)}`);
    };

    try {
      await send({
        from,
        to: [env.INQUIRY_TO],
        reply_to: data.email,
        subject,
        text: body,
        html,
      });
      delivered.push("email");
    } catch (e) {
      failed.push("email " + e.message);
    }

    // Confirmation to the enquirer. Only possible from a verified domain, so
    // a failure here must never fail the enquiry itself.
    if (env.INQUIRY_AUTOREPLY === "true" && delivered.includes("email")) {
      try {
        await send({
          from,
          to: [data.email],
          subject: "[CERTO DESIGN] 문의가 접수되었습니다",
          text: `${data.name}님, 문의해 주셔서 감사합니다.\n\n` +
            `아래 내용으로 접수되었으며, 영업일 기준 2일 이내에 담당자가 연락드리겠습니다.\n\n` +
            `${summary}\n\n접수: ${receivedKST} (KST)\n\nCERTO DESIGN`,
        });
      } catch (e) {
        console.error("auto-reply failed", e.message);
      }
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
