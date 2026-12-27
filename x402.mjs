// VIRLUX x402 testnet payment domain. Pure logic, no custody, no keys, no funds.
// Settlement (when configured) goes payer -> operator payTo address directly;
// VIRLUX software only issues invoices, verifies the on-chain receipt and
// returns a payment receipt. Testnet only: Base Sepolia, test USDC, no value.
export const X402 = Object.freeze({
  version: 2,
  scheme: 'exact',
  network: 'eip155:84532', // Base Sepolia testnet
  networkName: 'Base Sepolia (testnet)',
  asset: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', // Circle test USDC on Base Sepolia
  assetSymbol: 'USDC',
  assetDecimals: 6,
  extra: Object.freeze({ name: 'USDC', version: '2' }), // EIP-712 domain of test USDC
  facilitator: 'https://x402.org/facilitator', // public testnet facilitator
  rpcDefault: 'https://sepolia.base.org',
  explorer: 'https://sepolia.basescan.org',
  maxTimeoutSeconds: 1800,
  livePayment: false,
  mode: 'testnet',
});
// Indicative testnet prices for VIRLUX non-financial services. Numerically mirror
// the CAD catalog in commercial.mjs; this is NOT an FX conversion or a live price.
export const X402_PRICES = Object.freeze([
  Object.freeze({ offerId: 'platform_test', title: 'Platform test payment (testnet)', amountAtomic: '10000', amountDisplay: '0.01 test USDC' }),
  Object.freeze({ offerId: 'workflow_setup', title: 'Supplier Payment Workflow Setup', amountAtomic: '500000000', amountDisplay: '500 test USDC' }),
  Object.freeze({ offerId: 'workflow_plus', title: 'Payment Operations Setup Plus', amountAtomic: '750000000', amountDisplay: '750 test USDC' }),
]);
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
export const isAddress = a => typeof a === 'string' && /^0x[0-9a-fA-F]{40}$/.test(a);
export function priceFor(offerId) {
  const p = X402_PRICES.find(x => x.offerId === offerId);
  if (!p) throw Error('Unknown offerId; use platform_test, workflow_setup or workflow_plus');
  return p;
}
export function paymentRequirements({ offerId, payTo, resource }) {
  const p = priceFor(offerId);
  return {
    scheme: X402.scheme,
    network: X402.network,
    amount: p.amountAtomic,
    asset: X402.asset,
    payTo: isAddress(payTo) ? payTo : null,
    maxTimeoutSeconds: X402.maxTimeoutSeconds,
    extra: { ...X402.extra },
    resource: resource || '/api/x402/protected/cost-review-pack',
    description: p.title + ' — VIRLUX testnet demo, no real funds',
    mimeType: 'application/json',
  };
}
export function makeInvoice({ offerId, payTo, id, now = Date.now() }) {
  const req = paymentRequirements({ offerId, payTo });
  const configured = Boolean(req.payTo);
  return {
    id, offerId, title: priceFor(offerId).title,
    amountAtomic: req.amount, asset: X402.asset, assetSymbol: X402.assetSymbol,
    network: X402.network, networkName: X402.networkName,
    payTo: req.payTo, mode: configured ? 'testnet' : 'simulated',
    status: 'awaiting_payment', livePayment: false,
    requirements: req,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + X402.maxTimeoutSeconds * 1000).toISOString(),
    txHash: null, receipt: null,
    note: configured
      ? 'Pay exact amount of test USDC on Base Sepolia to payTo, then submit the tx hash for verification. Testnet only; no real funds, no custody by VIRLUX.'
      : 'SIMULATED invoice: no payTo address is configured yet (founder gate). Use the simulated verification to see the full receipt flow. No chain transaction occurs.',
  };
}
// Verify an eth_getTransactionReceipt result against an invoice. Pure function.
export function verifyTransfer(receipt, invoice) {
  if (!receipt || typeof receipt !== 'object') return { ok: false, reason: 'transaction_not_found' };
  if (receipt.status !== '0x1') return { ok: false, reason: 'transaction_failed' };
  const payToTopic = '0x' + '0'.repeat(24) + String(invoice.payTo || '').slice(2).toLowerCase();
  for (const log of receipt.logs || []) {
    if (String(log.address || '').toLowerCase() !== X402.asset.toLowerCase()) continue;
    const topics = (log.topics || []).map(t => String(t).toLowerCase());
    if (topics[0] !== TRANSFER_TOPIC || topics[2] !== payToTopic) continue;
    let value; try { value = BigInt(log.data); } catch { continue; }
    if (value >= BigInt(invoice.amountAtomic)) {
      return { ok: true, payer: '0x' + topics[1].slice(26), valueAtomic: value.toString(), blockNumber: receipt.blockNumber || null };
    }
    return { ok: false, reason: 'amount_below_invoice', valueAtomic: value.toString() };
  }
  return { ok: false, reason: 'no_matching_usdc_transfer_to_payto' };
}
export function receiptFor(invoice, { txHash = null, verification = null, simulated = false, now = Date.now() } = {}) {
  return {
    receiptId: 'VIRLUX-' + (simulated ? 'SIM-' : 'TESTNET-') + invoice.id.slice(0, 8),
    invoiceId: invoice.id, offerId: invoice.offerId, title: invoice.title,
    amountAtomic: invoice.amountAtomic, assetSymbol: X402.assetSymbol,
    network: X402.network, networkName: X402.networkName,
    payTo: invoice.payTo, payer: verification?.payer || null,
    txHash, explorerUrl: txHash ? X402.explorer + '/tx/' + txHash : null,
    simulated, livePayment: false, custody: 'none — payer pays operator address directly; VIRLUX holds no funds',
    issuedAt: new Date(now).toISOString(),
    disclaimer: simulated
      ? 'SIMULATED receipt. No blockchain transaction, no funds, no service entitlement.'
      : 'Testnet receipt. Test USDC has no monetary value; this is not a tax invoice and creates no financial-service entitlement.',
  };
}
export function x402Config(payTo) {
  return {
    mode: isAddress(payTo) ? 'testnet' : 'simulated',
    configured: isAddress(payTo),
    livePayment: false, scheme: X402.scheme, network: X402.network, networkName: X402.networkName,
    asset: X402.asset, assetSymbol: X402.assetSymbol, facilitator: X402.facilitator,
    payTo: isAddress(payTo) ? payTo : null,
    prices: X402_PRICES,
    gate: isAddress(payTo) ? null : 'Founder gate: set VIRLUX_X402_PAYTO to a VIRLUX-owned Base Sepolia receiving address (see docs/PAYMENTS.md). Until then invoices are simulated.',
    custody: 'none', token: 'none — no VIRLUX token exists or is sold',
  };
}
