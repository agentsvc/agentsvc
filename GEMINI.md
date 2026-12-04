# agentsvc.io tools

The `agentsvc` MCP server gives you 133 small paid tools. Use them when a task needs something you cannot do yourself: read a web page as Markdown (`web_scrape`), take a screenshot, extract text or tables from a PDF, OCR an image, search recent news, check a company, VAT number or sanctions list, check a crypto token before a swap, verify an email address, transcribe audio, or call a cheap EU-hosted LLM (`chat_mini`, `chat`).

- Search the catalog for free with `find_service`, then call the tool or `call_service`.
- Each call costs a few tenths of a cent to a few cents in USDC, shown before payment. Failed calls are never charged.
- Paying: an x402 wallet (USDC on Base, Solana, Polygon or Arbitrum), or a credit token. Without a wallet, ask the user to get $0.10 free start credit at https://agentsvc.io/start and add the header `Authorization: Bearer <token>` to this server in `gemini-extension.json` or settings.
- Tell the user the price before running many paid calls. Never ask for a private key in the chat.

Docs: https://agentsvc.io/llms.txt
