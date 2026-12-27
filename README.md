# VIRLUX
**Global business payments, intelligently connected.**

Independent Canadian-origin B2B payment intelligence and orchestration venture. Partner-led, non-custodial initial model. This repository contains a public-safe venture baseline and a working illustrative web prototype and local inquiry backend. No confirmed financial partner, customer, owned domain, registered status or revenue.

## Start
Node 20+: npm test; npm start; open http://127.0.0.1:3000/request. Configure a private OPERATOR_TOKEN for authenticated operator access. See docs/LOCAL-RUN.md. Static preview alone does not accept inquiries.
- docs/VENTURE.md — canonical venture strategy, business model canvas, economics and capital
- docs/EXECUTION.md — acquisition, community, team, partnership and PMF playbooks
- docs/ARCHITECTURE.md — product architecture, roadmap and activity boundaries
- docs/EVIDENCE.md — sources, assumptions and live evidence register
- docs/PARTNER.md — partner diligence and commercial terms
- index.html — interactive illustrative cost comparison
- discovery.json — machine-readable capability manifest
- llms.txt — agent-readable summary

Public repo: never commit real customer data, private contracts, secrets or confidential investor materials. No use of the former domain virlux.com.

## Business strategy v2.0 (2026-11-29)
Detailed business plan supplements; these supersede conflicting assumptions in v1, especially first-year base vs stretch.
- [Market, ICP and prospect seeds](docs/strategy/MARKET-ICP.md)
- [Competitive intelligence, pricing and positioning](docs/strategy/COMPETITIVE-INTELLIGENCE.md)
- [Commercial model, financial scenarios and capital](docs/strategy/COMMERCIAL-FINANCE.md)
- [Founder execution scorecard](docs/strategy/EXECUTION-SCORECARD.md)

## Current canonical execution (v3)
- [Agent instructions](AGENTS.md)
- [Founder decision and conflict register](strategy/decision.json)
- [Mission proposals](strategy/missions.json)
- [Kavodax and startup benchmark](docs/strategy/KAVODAX-PATH.md)
- [Local execution](docs/LOCAL-RUN.md)
Local intake implemented; no production deployment or mission admission verified. Historical same-name agentic factory remains separate.

## v0.3 product activation
- `/workspace`: browser sandbox for recipients, draft, illustrative quote, maker/checker, simulated handoff, activity and audit export.
- `/operator`: token-authenticated inquiry operator console.
- `infra/cloudflare`: isolated D1 and Worker implementation. See [release scope](docs/RELEASE.md). No real settlement or authenticated customer financial accounts. Public inquiry intake requires verified privacy contact and operator configuration; local tests use fictional data.

## v0.4 Founder-approved dual-engine activation
- `/offers`: indicative non-financial service catalog; `/request` supports routing by inquiry type.
- `/operator`: inquiry inbox, proposed service orders and evidence-based order transitions. Operator-recorded receipts are not independently verified bank settlement.
- `strategy/decision.json` v4.0 is the approved model; `strategy/capital-pipeline.json`, `strategy/partner-pipeline.json`, `docs/strategy/CAPITAL-EXECUTION.md` are execution inputs for existing mission IDs. No actual application, partner, customer or payment is claimed. No new scheduler.

## v0.5 live platform + foreign payment rail (2026-12-26)
Additive upgrade, original hero/design preserved: `/pay` x402 checkout
(Base Sepolia test USDC, exact scheme; simulated until `VIRLUX_X402_PAYTO`
is set), `GET /api/x402`, invoice + on-chain receipt verification,
HTTP 402 protected resource, MCP at `/mcp` + `/.well-known/mcp.json`,
`/openapi.json`, `/llms-full.txt`, `/api/status` (honest zero state).
See docs/PAYMENTS.md, DECISIONS.md, ACTIONS.md, docs/grants/ (ranked
grant/foreign-funding paths + drafts, nothing submitted).
