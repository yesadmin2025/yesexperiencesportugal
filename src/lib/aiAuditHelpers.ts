/** Never persist raw provider error text: it can contain prompts or secrets. */
export function safeGatewayError(status: number, body: unknown): string {
  const err = body && typeof body === "object" && "error" in body
    ? body.error
    : null;
  const record = err && typeof err === "object" ? err as Record<string, unknown> : {};
  const parameter = typeof record.param === "string" ? record.param : "";
  const code = typeof record.code === "string" ? record.code : "";
  const message = typeof record.message === "string" ? record.message.toLowerCase() : "";
  const parameters = ["temperature", "reasoning_effort", "tool_choice", "tools", "uniqueItems", "model"];
  const matched = parameters.find(p => parameter === p || message.includes(p.toLowerCase()));
  if (status === 400 && matched) return "Provider rejected request; check " + matched + ".";
  if (code === "model_not_found" || status === 404) return "Provider model or endpoint unavailable.";
  if (status === 401 || status === 403) return "Provider authentication or access rejected.";
  if (status === 402) return "Provider billing or credit limit.";
  if (status === 429) return "Provider rate limit reached.";
  if (status >= 500) return "Provider service error.";
  return "Provider rejected request (HTTP " + status + ").";
}

export const AI_AUDIT_STATS_LIMIT = 1000;
export const AI_AUDIT_PAGE_SIZE = 50;

export function auditPageBounds(page: number, count: number) {
  const pages = Math.max(1, Math.ceil(count / AI_AUDIT_PAGE_SIZE));
  const safePage = Math.max(1, Math.min(page, pages));
  const from = (safePage - 1) * AI_AUDIT_PAGE_SIZE;
  return { pages, safePage, from, to: from + AI_AUDIT_PAGE_SIZE - 1 };
}
