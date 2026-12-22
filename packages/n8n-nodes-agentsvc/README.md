# n8n-nodes-agentsvc

n8n community node for [agentsvc.io](https://agentsvc.io), a catalog of 145 pay-per-call web and data services (email verification, news search, web scraping, web search, crypto news, domain checks, IP lookup, sanctions screening and more). One node, usable in normal workflows and as a tool for the n8n AI Agent.

[Installation](#installation) · [Get a token](#get-a-token) · [Operations](#operations) · [Examples](#examples) · [Pricing](#pricing) · [Errors](#errors-and-billing)

## Installation

In n8n open **Settings > Community Nodes > Install** and enter `n8n-nodes-agentsvc`.
See the [n8n community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/) for details. The package has no runtime dependencies.

To use the node as an AI Agent tool on a self-hosted instance, set `N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE=true`.

## Get a token

The node authenticates with a prepaid credit token (sent as `Authorization: Bearer <token>`).

1. Open <https://agentsvc.io/start>. Enter your email and the code you receive. You get $0.10 of start credit. No card and no crypto wallet needed.
2. Copy the token.
3. In n8n create a credential of type **agentsvc.io API** and paste the token into **API Token**.

You can add more credit later by paying with USDC (x402 top-up, see <https://agentsvc.io/credits>).

## Operations

| Resource | Operation | Service | Fields |
|---|---|---|---|
| Email | Verify | `email-verify` | Email |
| News Article | Search | `news-search` | Query, Limit, Since (optional), Category, Days Back, Sort |
| Web Page | Scrape | `web-scrape` | URL, Render JavaScript, Max Characters, Include Links |
| Web Search | Search | `web-search` | Query, Result Count |
| Crypto Headline | Get Many | `crypto-news` | Coins, Query, Limit, Hours Back |
| Domain | Check | `domain-check` | Domain |
| IP Address | Look Up | `ip-lookup` | IP Address |
| Sanction Check | Screen | `sanctions-screen` | Name, Type, Match Threshold, Max Matches |
| Any Service | Call | any of the 145 | Service (dropdown, loaded live), Input (JSON) |

**Any Service** lists every service with its price. The JSON input follows the schema of that service; see <https://agentsvc.io/api/v1/services> or `https://agentsvc.io/services/<slug>.md`.

## Examples

Verify email addresses before sending outreach: add **agentsvc.io** with Resource *Email*, Operation *Verify*, Email `{{ $json.email }}`. The result contains `status` (`deliverable`, `undeliverable`, `catch_all`, `risky` or `unknown`) and `deliverable` (true or false). Follow with an IF node on `deliverable`.

Read a web page as Markdown: Resource *Web Page*, URL `https://example.com`. Enable *Render JavaScript* for pages that need a browser (the result is then plain text).

Call a service that has no dedicated form: Resource *Any Service*, pick `hash` in the dropdown, Input `{"text": "hello", "algorithm": "sha256"}`.

As an AI Agent tool: add the node to the **Tools** input of an AI Agent. The agent fills the fields itself.

## Pricing

Each call is charged from your credit balance at the price of the service. Prices of the dedicated operations (USD per call):

| Service | Price |
|---|---|
| web-scrape | 0.0015 |
| ip-lookup | 0.002 |
| crypto-news | 0.0025 |
| email-verify | 0.005 |
| news-search | 0.005 |
| sanctions-screen | 0.005 |
| web-search | 0.0055 |
| domain-check | 0.009 |

The catalog starts at $0.0015 per call; some services cost more. Current prices: <https://agentsvc.io/api/v1/services>.

## Errors and billing

- Failed calls are not charged.
- **HTTP 402**: the token is missing, invalid or the balance is empty. The node shows "Payment required" with a link to <https://agentsvc.io/start>.
- Other errors (invalid input, upstream failure) are returned with the message from agentsvc.io. Enable *Continue On Fail* to keep the workflow running and get the message in the output item.

## Free trial without a token

Every service has a free sample endpoint, `POST https://agentsvc.io/api/v1/try/<slug>`, which runs only the example input and is limited per day. It is not part of this node; use it with the HTTP Request node to look at an output format first.

## Development

```
npm install
npm run build
npm run lint
npm test    # builds, then runs test/run.js against the free /try endpoint and an unauthenticated 402 check
```

## License

[MIT](LICENSE.md)
