export async function onRequestPost({ request, env }) {
  const key = env.OPENAI_API_KEY;
  if (!key) {
    return Response.json({
      detail: "Combined screenshot analysis is not configured yet. Add OPENAI_API_KEY as an encrypted Cloudflare Pages secret, then redeploy. No uploaded image is analysed until the service is configured."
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
    const toDataUrl = async file => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return "data:" + file.type + ";base64," + btoa(binary);
    };
    const [image1, image2] = await Promise.all([toDataUrl(first), toDataUrl(second)]);
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Authorization": "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [{
          role: "user",
          content: [
            { type: "input_text", text: "Compare these two XAUUSD chart screenshots as one educational review. Treat the first as Screenshot 01 and the second as Screenshot 02. Describe only visibly supported information: instrument and timeframe if legible, apparent trend and structure, visible support/resistance areas, candle behaviour, and indicators only when labels and values are readable. Explicitly compare the images, identify timeframe mismatches or conflicting observations, and explain what cannot be concluded. Do not invent values or assume the screenshots are simultaneous. Do not provide buy/sell instructions, entry prices, stop-loss or take-profit levels, position sizing, price predictions, or personal trading advice. Finish by noting that screenshots are limited historical context and cannot establish a reliable market outlook." },
            { type: "input_image", image_url: image1 },
            { type: "input_image", image_url: image2 }
          ]
        }]
      })
    });
    const payload = await upstream.json();
    if (!upstream.ok) return Response.json({ detail: "The chart explanation service returned an error. Check the Cloudflare secret and provider API availability." }, { status: 502 });
    const analysis = payload.output?.flatMap(item => item.content || []).filter(item => item.type === "output_text").map(item => item.text).join("\n") || "";
    if (!analysis) return Response.json({ detail: "The explanation service returned no readable analysis." }, { status: 502 });
    return Response.json({ status: "completed", mode: "educational_two_screenshot_comparison", analysis, note: "Visual observations may be incomplete or mistaken. This is not a trading signal or financial advice." });
  } catch {
    return Response.json({ detail: "Combined chart analysis failed. Check the server AI configuration and try again." }, { status: 502 });
  }
}