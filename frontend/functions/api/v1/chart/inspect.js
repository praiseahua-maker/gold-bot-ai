export async function onRequestPost({ request, env }) {
  const key = env.GEMINI_API_KEY;
  if (!key) {
    return Response.json({
      detail: "Chart explanation is not configured. Add GEMINI_API_KEY as an encrypted Cloudflare Pages secret, then redeploy."
    }, { status: 503 });
  }

  let form;
  try { form = await request.formData(); }
  catch { return Response.json({ detail: "Send both chart screenshots as multipart form data." }, { status: 400 }); }

  const first = form.get("file1");
  const second = form.get("file2");
  const valid = file => file && typeof file.arrayBuffer === "function" &&
    ["image/png", "image/jpeg", "image/webp"].includes(file.type) &&
    file.size > 0 && file.size <= 5 * 1024 * 1024;

  if (!valid(first) || !valid(second)) {
    return Response.json({ detail: "Upload two PNG, JPEG or WebP images, each no larger than 5 MB." }, { status: 400 });
  }

  try {
    const toBase64 = async file => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      }
      return btoa(binary);
    };
    const [image1, image2] = await Promise.all([toBase64(first), toBase64(second)]);

    const model = env.GEMINI_MODEL || "gemini-2.5-flash";
    const upstream = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": key,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              {
                text: "Act as Lucky, a careful XAUUSD chart-reading assistant. Compare Screenshot 01 and Screenshot 02 and return a concise, well-organised explanation using these headings: INSTRUMENT AND TIMEFRAMES; MARKET STRUCTURE; CANDLESTICK EVIDENCE; SUPPORT AND RESISTANCE; INDICATORS; COMPARISON BETWEEN SCREENSHOTS; LIMITATIONS. Only report details that are actually legible. For candlesticks, identify recognisable formations only when the required candles are clearly visible; explain the evidence rather than merely naming a pattern. For structure, describe visible swing highs/lows, ranges, breaks or retests only when supported. For indicators, read values only if their names and values are visible; never estimate hidden values. State when the screenshots show different timeframes or possibly different moments. Distinguish observations from interpretations. Do not invent prices, timestamps, indicator values, volume, or missing context. Do not produce trade recommendations, directional calls, entry/exit levels, stop-loss/take-profit levels, position sizing, forecasts, or broker instructions. End with a short list of what additional chart information would be needed for a more reliable educational explanation. Use plain text, readable headings, and concise paragraphs."
              },
              { inlineData: { mimeType: first.type, data: image1 } },
              { inlineData: { mimeType: second.type, data: image2 } }
            ]
          }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1600 }
        })
      }
    );

    const payload = await upstream.json();
    if (!upstream.ok) {
      const googleStatus = typeof payload?.error?.status === "string"
        ? payload.error.status
        : "UNKNOWN";
      const googleCode = Number.isInteger(payload?.error?.code)
        ? payload.error.code
        : upstream.status;
      // Never return the upstream message: it may contain sensitive request details.
      return Response.json({
        detail: "Gemini request failed.",
        provider_status: googleCode,
        provider_reason: googleStatus,
        hint: googleCode === 401 || googleCode === 403
          ? "Check the server-side GEMINI_API_KEY secret and its API permissions."
          : googleCode === 429
            ? "The Gemini project quota or rate limit may have been reached."
            : googleCode === 404
              ? "The configured Gemini model may not be available to this API key."
              : "Check the Cloudflare function logs for the request failure."
      }, { status: 502 });
    }

    const analysis = payload.candidates?.[0]?.content?.parts
      ?.filter(part => typeof part.text === "string")
      .map(part => part.text).join("\n") || "";

    if (!analysis) {
      return Response.json({ detail: "Gemini returned no readable chart explanation." }, { status: 502 });
    }

    return Response.json({
      status: "completed",
      provider: "Google Gemini",
      mode: "educational_two_screenshot_comparison",
      analysis,
      note: "Educational chart observations only. They may be incomplete or mistaken and are not trading instructions."
    });
  } catch {
    return Response.json({ detail: "Chart comparison failed. Check the Cloudflare function configuration and try again." }, { status: 502 });
  }
}