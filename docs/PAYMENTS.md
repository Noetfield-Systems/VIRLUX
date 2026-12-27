# VIRLUX international payment rail — x402 testnet (v0.5, 2026-12-26)

## What works now (live platform)
- `GET /api/x402` — configuration + indicative testnet prices.
- `POST /api/x402/invoices {offerId}` — invoice + x402 v2 payment requirements
  (`exact` scheme, Base Sepolia `eip155:84532`, Circle test USDC
  `0x036CbD53842c5426634e7929541eC2318f3dCF7e`, EIP-712 extra `{name:"USDC",version:"2"}`).
- `POST /api/x402/invoices/{id}/verify {txHash}` — verifies the Base Sepolia
  transaction receipt via public RPC: USDC Transfer log to the operator
  `payTo`, amount >= invoice, duplicate tx rejected; issues a receipt.
- `GET /api/x402/protected/cost-review-pack` — HTTP 402 + `PAYMENT-REQUIRED`
  header until a paid invoice id is supplied (x402 resource semantics).
- `/pay` — human checkout UI. MCP tool `virlux_x402_quote` for agents.
- Public testnet facilitator reference: https://x402.org/facilitator
  (testnet only; VIRLUX verification is direct RPC receipt checking, so no
  facilitator account or key is needed for this flow).
- Prices (test USDC, numerically mirror the CAD catalog, NOT an FX rate):
  platform_test 0.01 · workflow_setup 500 · workflow_plus 750.

## Honest limits
Testnet only. Test USDC has no value. No custody: payer pays the operator
address directly; VIRLUX software only invoices/verifies/receipts. No token,
no banking/FX/money transmission, no licence or partner claimed. Zero users,
customers and revenue. A simulated/testnet receipt is not a tax invoice and
creates no financial-service entitlement.

## Founder gate 1 — activate real testnet receiving (no spend, no KYC)
Until `VIRLUX_X402_PAYTO` is set, invoices are SIMULATED (labelled everywhere).
To switch to real testnet verification, Sina:
1. Create/open a VIRLUX-owned EVM wallet (separate from other ventures).
2. Copy its public address only (never the private key/seed).
3. Give the address to the agent; it is set as the plain-text Worker variable
   `VIRLUX_X402_PAYTO` via the central Founder OS release (not a secret).
4. Agent re-releases and proves one 0.01 test-USDC payment end to end
   (faucet test USDC/ETH on Base Sepolia; no real funds).
Mainnet is a separate founder decision and is NOT configured.

## Founder/partner gates — real money (not done, not claimed)
1. Contracting entity + tax/privacy contact (also unblocks public intake).
2. Merchant onboarding/KYB with a payment provider (e.g. Stripe) or a
   contracted authorized MSB/PSP partner for regulated execution; custody and
   settlement stay with that provider. No account creation without Sina.
3. Legal review of FINTRAC MSB / RPAA / stablecoin treatment for the actual
   activity scope before any live corridor.
4. Only then: mainnet x402 facilitator + payment links, pricing in real
   currency, refunds/chargeback and accounting policy.
