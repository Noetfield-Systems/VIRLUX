// Agent-readable platform surface: MCP tools (read/prepare only) + discovery.
// No imports: this file is concatenated into the Cloudflare Worker bundle by the
// central release script, and imported by server.mjs locally. Dependencies are
// passed in via ctx.
export const MCP_TOOLS = Object.freeze([
  { name: 'virlux_cost_compare', description: 'Illustrative all-in cost comparison from user-entered assumptions. Not a quote, not provider rates.', inputSchema: { type: 'object', required: ['amount', 'incumbentPct', 'alternativePct'], properties: { amount: { type: 'number' }, incumbentPct: { type: 'number' }, alternativePct: { type: 'number' }, fixedIncumbent: { type: 'number' }, fixedAlternative: { type: 'number' } } } },
  { name: 'virlux_offers', description: 'Indicative non-financial service catalog (CAD) plus x402 testnet prices. No checkout for real funds.', inputSchema: { type: 'object', properties: {} } },
  { name: 'virlux_x402_quote', description: 'x402 payment requirements (Base Sepolia testnet, test USDC) for a VIRLUX service offer. Prepare-only; agents must not send real funds.', inputSchema: { type: 'object', required: ['offerId'], properties: { offerId: { type: 'string', enum: ['platform_test', 'workflow_setup', 'workflow_plus'] } } } },
  { name: 'virlux_status', description: 'Honest platform status: sandbox/testnet, zero verified users, revenue, partners or licences.', inputSchema: { type: 'object', properties: {} } },
]);
export function mcpCard(origin) {
  return {
    name: 'virlux', version: '0.6.0', protocol: 'mcp', transport: 'streamable-http',
    endpoint: (origin || '') + '/mcp',
    description: 'VIRLUX B2B payment-intelligence sandbox: cost comparison, service catalog, x402 testnet payment requirements. Read/prepare only; no live money movement, custody, quotes or accounts.',
    tools: MCP_TOOLS.map(t => t.name), livePayment: false, mode: 'sandbox-testnet',
  };
}
export function handleMcp(body, ctx) {
  const reply = (id, result) => ({ jsonrpc: '2.0', id: id ?? null, result });
  const fail = (id, code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (!body || typeof body !== 'object') return fail(null, -32700, 'Parse error');
  const { id, method, params } = body;
  if (method === 'initialize') return reply(id, { protocolVersion: '2025-03-26', capabilities: { tools: {} }, serverInfo: { name: 'virlux', version: '0.6.0' } });
  if (method === 'notifications/initialized') return null;
  if (method === 'tools/list') return reply(id, { tools: MCP_TOOLS });
  if (method === 'ping') return reply(id, {});
  if (method !== 'tools/call') return fail(id, -32601, 'Method not found');
  const name = params?.name, args = params?.arguments || {};
  try {
    let data;
    if (name === 'virlux_cost_compare') data = { ...ctx.compare(args.amount, args.incumbentPct, args.alternativePct, args.fixedIncumbent || 0, args.fixedAlternative || 0), disclaimer: 'Illustrative comparison from your assumptions; not a VIRLUX price or binding quote.' };
    else if (name === 'virlux_offers') data = { offers: ctx.offers, indicative: true, checkout: false, x402: ctx.x402Config() };
    else if (name === 'virlux_x402_quote') data = { x402Version: 2, accepts: [ctx.paymentRequirements({ offerId: args.offerId, payTo: ctx.payTo })], livePayment: false };
    else if (name === 'virlux_status') data = ctx.status();
    else return fail(id, -32602, 'Unknown tool');
    return reply(id, { content: [{ type: 'text', text: JSON.stringify(data) }], structuredContent: data });
  } catch (e) { return reply(id, { content: [{ type: 'text', text: e.message }], isError: true }); }
}
export function platformStatus({ payTo, source } = {}) {
  return {
    service: 'virlux', version: '0.6.0', mode: 'sandbox-testnet', livePayment: false,
    source: source || null,
    users: 0, revenue: 0, customers: 0, financialPartners: 0, licences: [],
    custody: 'none', token: 'none',
    x402: { network: 'eip155:84532', configured: Boolean(payTo) },
    note: 'Independent venture in development. No banking, custody, currency exchange or money transmission. Partner-led model; regulated execution only via a future contracted authorized provider.',
  };
}
