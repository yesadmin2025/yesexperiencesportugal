# AI audit reliability — 30 December 2026

Read-only production inspection: Studio intent advisor recorded 837 HTTP 400 failures and 46 successes; last success 29 October, 27 failures in November, 24 in December. No provider error text was retained. A 400 is not a definitive diagnosis and the app's deterministic fallback continues to be returned when the advisory call fails.

Lovable's current [chat model list](https://docs.lovable.dev/features/ai-chat) still lists GPT-5.6 Luna; [OpenAI's model documentation](https://developers.openai.com/api/docs/models/gpt-5.6-luna) lists Chat Completions and function calls. Retain the same model/provider; remove optional custom sampling temperature and redundant uniqueItems from the tool schema (local validator already deduplicates). Keep explicit reasoning_effort none and local validation. The change is a compatibility candidate, not a confirmed live fix.

HTTP status and allowlisted diagnostics are retained; raw gateway errors are never copied. The Admin now queries full filtered history with exact count and stable pagination, clearly labels the bounded recent summary sample, includes feature names and fallback counts, and has retry/refresh. Existing RLS is preserved.

Verification: unit tests cover diagnostic redaction, error categorization, empty history and pagination beyond 1000. No billable gateway call, no production changes; verify successful classifications and fallback on a gated preview before release. If HTTP 400 persists, inspect the new sanitized diagnostic and Lovable's project AI logs.