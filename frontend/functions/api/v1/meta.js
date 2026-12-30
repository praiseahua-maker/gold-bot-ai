export async function onRequestGet({ env }) {
  return Response.json({
    features: ["demo_market_data", "technical_indicators", "educational_analysis", "single_chart_explanation", "multi_chart_review", "paper_account"],
    live_market_data: false,
    broker_connection: false,
    order_execution: false,
    chart_vision_configured: Boolean(env.GEMINI_API_KEY),
    chart_vision_provider: "Google Gemini",
    chart_vision_model: env.GEMINI_MODEL || "gemini-2.5-flash"
  });
}
