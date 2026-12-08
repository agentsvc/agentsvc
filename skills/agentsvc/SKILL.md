---
name: agentsvc
description: "Pay-per-call web tools for AI agents from agentsvc.io (133 services): web pages to Markdown, screenshots, PDF, OCR and table extraction, audio transcription, news and paper search, email, phone, company, VAT and sanctions checks, crypto and token risk data. Pays per call with USDC via x402 (Base, Solana, Polygon, Arbitrum) or with a prepaid credit token, no API key or signup. Use when a task needs live web data, page content, file extraction or a validation that the model cannot do on its own."
---

# agentsvc.io

Every service is one HTTP call: `POST https://agentsvc.io/api/v1/proxy/{slug}` with a JSON body. Failed calls are never charged.

## Pick a service

Search all 133 services by task (free): `GET https://agentsvc.io/api/v1/services` returns slug, description, input_schema, example_input and price for each. The full guide for agents is https://agentsvc.io/llms-full.txt.

Most used:

| slug | what | price (USDC) |
|---|---|---|
| `web-scrape` | Web Scrape (URL to Markdown) | $0.002 |
| `web-scrape-batch` | Web Scrape Batch (up to 20 URLs to Markdown) | $0.03 |
| `screenshot` | Screenshot API | $0.005 |
| `pdf-extract` | PDF Text Extraction | $0.0055 |
| `table-extract` | Table Extractor (PDF and web page tables to rows) | $0.008 |
| `ocr` | OCR: Image to Text | $0.009 |
| `audio-transcribe` | Speech to Text (Whisper Transcription) | $0.015 |
| `news-search` | News Search | $0.0065 |
| `paper-search` | Scientific Paper Search | $0.01 |
| `email-verify` | Email Deliverability Verification (SMTP) | $0.005 |
| `phone-validate` | Phone Number Validation | $0.0045 |
| `company-lookup` | Company Lookup (LEI) | $0.01 |
| `vat-validate` | EU VAT Number Validation (VIES) | $0.0045 |
| `sanctions-screen` | Sanctions Screening (OFAC, EU, UN) | $0.005 |
| `token-security` | Token Risk & Honeypot Check | $0.005 |
| `crypto-prices` | Crypto Price Lookup | $0.002 |
| `weather` | Weather Data | $0.002 |
| `translate` | Text Translation | $0.015 |
| `agent-run` | Task Agent with Tools (AI) | $0.5 |
| `chat-mini` | Chat Completions (Ministral 3 8B, cheapest, OpenAI format) | $0.002 |
| `chat` | Chat Completions (Mistral Small 4, OpenAI format) | $0.003 |
| `research-report` | Research Report with Citations | $0.6 |

## Pay

1. **x402 wallet** (USDC on Base, Solana, Polygon or Arbitrum): use an x402 client, it handles the 402, signs and retries.
   - JavaScript: `npm i @x402/fetch @x402/evm` and wrap `fetch` with `wrapFetchWithPayment`.
   - Python: `pip install "x402[httpx]"`.
2. **No wallet**: ask the user for a credit token. They get $0.10 free start credit at https://agentsvc.io/start (email code, no card) or buy credit at https://agentsvc.io/credits. Then send `Authorization: Bearer <token>` and no payment. Balance: `GET https://agentsvc.io/api/v1/credits`.
3. **Try first**: `POST https://agentsvc.io/api/v1/try/{slug}` runs the example input for free (a few calls per day).

```bash
printf 'Authorization: Bearer %s\n' "$AGENTSVC_TOKEN" | \
curl -X POST https://agentsvc.io/api/v1/proxy/web-scrape \
  -H @- \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}'
```

Response: `{"success": true, "data": {...}, "payment": {...}}`. Errors return `success: false` with `error`, `message`, `hint` and `charged: false`.

## MCP

Remote MCP server: `https://agentsvc.io/mcp` (x402 inside tools/call, or the credit token as `Authorization: Bearer` header). Claude Code:

```bash
claude mcp add --transport http agentsvc https://agentsvc.io/mcp --header "Authorization: Bearer <token>"
```

`find_service` searches all services for free, `call_service` runs any of them.
