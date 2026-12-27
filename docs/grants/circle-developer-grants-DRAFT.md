# DRAFT — Circle Developer Grants application (NOT submitted; Sina approves exact text first)
Program: https://www.circle.com/grant · US$10k–100k USDC, milestone-paid, rolling.
Most grants US$10–20k; ≥US$25k needs demonstrated traction — we do not claim it.
Ask: US$15,000 (inside the typical band; zero traction stated honestly).
Status 2026-12-26: polished to submission boundary; NOT submitted, no account created.
Known gate before submission: Arc settlement demo + video (milestone M1 below is
the work the grant funds; a pre-submission Arc testnet proof + video strengthens
the file and is the recommended next build step).

## Project (form-ready text)
VIRLUX is an independent Canadian B2B international payment-intelligence and
orchestration platform: all-in cost comparison on identical amount/corridor/
timestamp, invoice-to-payment workflow with maker/checker approvals and audit
export, and partner-led regulated execution — VIRLUX never takes custody and
holds no licence today. Live sandbox (v0.6.0) with x402 checkout for
non-financial services on Base Sepolia test USDC (simulated and labelled until
an operator testnet payTo is configured, then on-chain receipt verification),
MCP agent tools (4 read/prepare), OpenAPI, llms.txt/llms-full.txt, evidence
and free-tools pages. Zero users, zero revenue, zero financial partners today
— stated on the site itself (/evidence, GET /api/status), not hidden.
Repo: github.com/Noetfield-Systems/VIRLUX (public). 18/18 automated tests.

## Why Circle / Arc
Canadian businesses paying international suppliers need stablecoin settlement
rails with Canadian-dollar corridor intelligence on top. Arc as the settlement
layer plus USDC/CCTP/Gateway gives VIRLUX a partner-led path: VIRLUX owns
intelligence, workflow and audit; Circle infrastructure and a contracted
authorized provider own regulated movement. The grant funds exactly that
integration, milestone by milestone, with public demo evidence per milestone.

## Milestones (US$15,000)
M1 (US$5k): Arc testnet settlement adapter for the x402 rail — invoice,
exact-amount USDC payment requirements, on-chain receipt verification,
receipt + audit export; public demo video of the full flow.
M2 (US$5k): CCTP/Gateway evaluation for CAD-corridor supplier-payment
orchestration with a contracted authorized provider; KYB/maker-checker
workflow hardening; security review of the payment surface.
M3 (US$5k): Founding-business pilot evidence: redacted cost reviews, pilot
workflow usage, published anonymized results; mainnet-readiness plan gated on
entity + partner + legal review. No mainnet money movement inside this grant.

## Evidence links to paste into the form
- Live product: https://virlux-payments.sina-kazemnezhad-ca.workers.dev/
- Evidence: https://virlux-payments.sina-kazemnezhad-ca.workers.dev/evidence
- Free tools: https://virlux-payments.sina-kazemnezhad-ca.workers.dev/tools
- Status API: https://virlux-payments.sina-kazemnezhad-ca.workers.dev/api/status
- Repo: https://github.com/Noetfield-Systems/VIRLUX

## Founder gates before submission (Sina)
- [ ] Approve this exact text and the US$15k ask.
- [ ] Applicant identity/entity for the portal; account creation approval.
- [ ] Arc testnet proof + demo video recorded (agent builds, Sina approves publish).
- [ ] Confirm no mainnet/real-funds commitment is made in the portal form.
