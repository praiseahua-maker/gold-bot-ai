export async function onRequestPost({ request, env }) {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { detail: "Gemini chart review is not configured. Add GEMINI_API_KEY as a server-side Cloudflare Pages secret." },
      { status: 503 }
    );
  }

  let form;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ detail: "Send chart images as multipart form data." }, { status: 400 });
  }

  const files = form.getAll("files");
  if (files.length < 1 || files.length > 4) {
    return Response.json({ detail: "Upload between one and four chart images." }, { status: 400 });
  }

  const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
  for (const file of files) {
    if (!file || typeof file.arrayBuffer !== "function" || !allowedTypes.has(file.type)) {
      return Response.json({ detail: "Use PNG, JPEG, or WebP chart images." }, { status: 415 });
    }
    if (file.size < 1 || file.size > 5 * 1024 * 1024) {
      return Response.json({ detail: "Each image must be between 1 byte and 5 MB." }, { status: 413 });
    }
  }

  try {
    const images = await Promise.all(files.map(async file => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      return { inlineData: { mimeType: file.type, data: btoa(binary) } };
    }));

    const model = env.GEMINI_MODEL || "gemini-2.5-flash";
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text: "Review these XAUUSD chart screenshots together as an educational chart-reading task. Identify the visible instrument and timeframe only if legible. Compare visible trend and market structure across images; describe visible support/resistance areas and indicators only when readable. Organise the response under: SCREENSHOT IDENTIFICATION, MULTI-TIMEFRAME STRUCTURE, VISIBLE LEVELS, INDICATOR OBSERVATIONS, AGREEMENTS AND CONFLICTS, LIMITATIONS. Clearly mark uncertainty and conflicting evidence. Never invent prices, timeframes, indicators, or data. Do not provide buy/sell/wait calls, entry or exit levels, stop-loss/take-profit levels, position sizing, forecasts, or personalised trading instructions. State that screenshots are incomplete historical context and cannot establish a reliable market outlook."
            }, ...images]
          }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1800 }
        })
      }
    );

    const payload = await upstream.json();
    if (!upstream.ok) {
      const code = Number.isInteger(payload?.error?.code) ? payload.error.code : upstream.status;
      const reason = typeof payload?.error?.status === "string" ? payload.error.status : "UNKNOWN";
      return Response.json({
        detail: "Gemini chart review request failed.",
        provider_status: code,
        provider_reason: reason,
        hint: code === 401 || code === 403
          ? "Check the server-side Gemini key and API permissions."
          : code === 404
            ? "Check GEMINI_MODEL; the selected model may not be available to this key."
            : code === 429
              ? "Gemini quota or rate limit reached."
              : "Check Cloudflare Pages function logs."
      }, { status: 502 });
    }

    const analysis = payload.candidates?.[0]?.content?.parts
      ?.filter(part => typeof part.text === "string")
      .map(part => part.text).join("\n") || "";

    if (!analysis) {
      return Response.json({ detail: "Gemini returned no readable chart observations." }, { status: 502 });
    }

    return Response.json({
      status: "completed",
      provider: "Google Gemini",
      image_count: files.length,
      mode: "educational_multi_chart_review",
      analysis,
      note: "Visual observations may be incomplete or mistaken. No trading instructions are provided."
    });
  } catch {
    return Response.json(
      { detail: "Multi-chart review failed. Check the Cloudflare function configuration and try again." },
      { status: 502 }
    );
  }
}
