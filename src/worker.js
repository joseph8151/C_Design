/**
 * CERTO DESIGN — Cloudflare Worker entry point.
 *
 * The site is static: every request is served from the uploaded assets in
 * public/ except the enquiry endpoint, which needs server-side validation and
 * email delivery.
 */
import { handleInquiry } from "./inquiry.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/inquiry") {
      if (request.method !== "POST") {
        return new Response("Method Not Allowed", {
          status: 405,
          headers: { Allow: "POST" },
        });
      }
      return handleInquiry(request, env);
    }

    // Everything else is a static asset. ASSETS also applies _headers,
    // _redirects and the 404 page.
    return env.ASSETS.fetch(request);
  },
};
