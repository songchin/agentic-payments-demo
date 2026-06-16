import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ProtocolBar from './components/ProtocolBar';
import UseCaseSelector from './components/UseCaseSelector';

const BACKEND_URL = `http://${window.location.hostname}:3001`;

const USE_CASE_CONFIGS = {

  // ── Consumer ─────────────────────────────────────────────────────────────────
  concert: {
    id: 'concert', icon: '🎟️', title: 'Concert & Event Tickets',
    tags: ['Consumer', 'Multi-Vendor', 'Time-sensitive'],
    desc: 'Fan agent runs a live quote race across Ticketmaster, StubHub, and SeatGeek nodes. Wins lowest compliant price before scalper bots do — mandate enforces face-value cap.',
    why: 'StubHub processes $5B/yr in resale tickets where prices spike 300%+ within seconds of drop. A fan\'s AI agent runs a parallel quote race across all platform nodes, auto-buys the lowest compliant price, and enforces a face-value-relative cap — no refresh-camping required.',
    realWorld: 'Coldplay MSG show drops. Fan agent queries Ticketmaster ($310), StubHub ($285), SeatGeek ($265) in parallel. Face value $189. Market comp avg: $285. Mandate: $350 max. Agent takes SeatGeek at $252 after one counter. HITL fires if any ask exceeds $300.',
    agentFlow: [
      '🤖 Fan Agent → [market recon] → face value $189 · comp avg $285',
      '🤖 Agent → [parallel RFQ] → Ticketmaster · StubHub · SeatGeek',
      '🏆 QuoteRace: SeatGeek wins at $265 vs $310 high',
      '🤝 Agent negotiates with winner: $265 → $252',
      '💳 Single-use VCC locked to SeatGeek node',
      '👤 HITL gate if resale > 160% face value',
    ],
    stats: { settlementTime: '< 3s', humanTouchpoints: 1, saving: '~44% vs peak resale' },
    multiVendorMode: true,
    competingVendors: [
      { id: 'ticketmaster_node', name: 'Ticketmaster',  icon: '🎫' },
      { id: 'stubhub_node',      name: 'StubHub',       icon: '🎟️' },
      { id: 'seatgeek_node',     name: 'SeatGeek',      icon: '📍' },
    ],
    marketData: {
      item: 'Coldplay MSG — Floor Section',
      faceValue: 189,
      spotAvg: 285,
      spotRange: [220, 380],
      source: 'SeatGeek Market · StubHub Resale · Ticketmaster',
    },
    defaultVendor: 'ticketmaster_node',
    vendors: [
      { id: 'ticketmaster_node', name: 'Ticketmaster (Ask: $310)' },
      { id: 'stubhub_node',      name: 'StubHub (Ask: $285)' },
      { id: 'seatgeek_node',     name: 'SeatGeek (Ask: $265)' },
    ],
    defaultProduct: 'Coldplay — MSG Show (Floor Section)',
    defaultBudget: 350, defaultHitl: 300, defaultStrategy: 'aggressive',
  },

  luxury: {
    id: 'luxury', icon: '⌚', title: 'Rolex Submariner — Grey Market',
    tags: ['Consumer', 'Multi-Vendor', 'Escrow', 'HITL'],
    desc: 'Buyer agent queries 3 grey market dealer nodes, cross-references WatchCharts spot data, and negotiates below ask using market comps as leverage. VCC issued as escrow.',
    why: 'Grey market watch prices vary 8–15% across dealers for identical references. An AI agent armed with real spot data identifies fair value, negotiates below ask using comp leverage, and settles via escrow VCC — eliminating counterfeit risk and manual wire delays.',
    realWorld: 'Collector wants a Rolex Submariner 126610LN. MSRP: $9,100. Grey market comp avg: $14,200. Agent queries Bob\'s Watches ($14,800), WatchBox ($14,500), Crown & Caliber ($15,100). Negotiates WatchBox down to $14,250 citing comps. HITL fires above $14,000.',
    agentFlow: [
      '🤖 Agent → [market recon] → MSRP $9,100 · comp avg $14,200 · WatchCharts',
      '🤖 Agent → [parallel RFQ] → Bob\'s Watches · WatchBox · Crown & Caliber',
      '🏆 QuoteRace: WatchBox wins at $14,500 vs $15,100 high',
      '🤝 Agent negotiates: "comp avg $14,200 — offering $14,250"',
      '💳 Escrow VCC — locked to dealer, held until auth delivery',
      '👤 HITL gate: $14,000 threshold · CFO approval required',
    ],
    stats: { settlementTime: 'Escrow hold', humanTouchpoints: 1, saving: '8-12% below opening ask' },
    multiVendorMode: true,
    competingVendors: [
      { id: 'bobs_watches',  name: "Bob's Watches",  icon: '⌚' },
      { id: 'watchbox',      name: 'WatchBox',        icon: '📦' },
      { id: 'crown_caliber', name: 'Crown & Caliber', icon: '👑' },
    ],
    marketData: {
      item: 'Rolex Submariner Date Ref. 126610LN — Unworn / Full Set',
      msrp: 9100,
      spotAvg: 14200,
      spotRange: [13500, 15500],
      papersBoxPremium: 900,
      conditionGrade: 'Unworn / Full Set',
      source: 'WatchCharts · Bob\'s Watches · Chrono24',
    },
    defaultVendor: 'bobs_watches',
    vendors: [
      { id: 'bobs_watches',  name: "Bob's Watches (Ask: $14,800)" },
      { id: 'watchbox',      name: 'WatchBox (Ask: $14,500)' },
      { id: 'crown_caliber', name: 'Crown & Caliber (Ask: $15,100)' },
    ],
    defaultProduct: 'Rolex Submariner Date Ref. 126610LN (Full Set)',
    defaultBudget: 15000, defaultHitl: 14000, defaultStrategy: 'moderate',
  },

  cart: {
    id: 'cart', icon: '🛒', title: 'Multi-Merchant Cart Aggregation',
    tags: ['Consumer', 'Parallel', 'ACP'],
    desc: 'Single agent intent fans out to 3 vendor nodes in parallel under a shared ACP token. Each runs its own mandate, negotiation, and VCC settlement simultaneously.',
    why: 'A single human intent ("buy ingredients for taco night") maps to purchases across multiple vendors with different pricing, APIs, and payment rails. An ACP-token-coordinated agent fans out, negotiates each independently, and settles all in parallel — one intent, N settlements, zero manual carts.',
    realWorld: 'Buyer says "taco night for 6." Agent simultaneously negotiates carne asada with butcher node, tortillas + salsa with produce node, cheese + sour cream with dairy node. Three parallel mandates, three VCCs frozen on settlement. Total trip: < 15 seconds.',
    agentFlow: [
      '🤖 Orchestrator → [ACP token init] → shared mandate context',
      '🤖 Agent ×3 → [parallel x.402 RFQ] → 🥩 🌮 🧀 Vendor Nodes',
      '🔐 3× USDC.approve() in parallel (one per vendor)',
      '🤖 3× quick negotiation loops running simultaneously',
      '💳 3× VCCs issued + frozen on settlement',
    ],
    stats: { settlementTime: '< 15s total', humanTouchpoints: 0, saving: 'vs manual multi-cart' },
    cartMode: true,
    cartItems: [
      { vendorId: 'taco_protein', productName: 'Carne Asada (2 lbs)',        budget: 22, hitl: 20, strategy: 'aggressive', icon: '🥩' },
      { vendorId: 'taco_produce', productName: 'Tortillas + Salsa Kit',      budget: 15, hitl: 13, strategy: 'moderate',   icon: '🌮' },
      { vendorId: 'taco_dairy',   productName: 'Cheese + Sour Cream Bundle', budget: 12, hitl: 10, strategy: 'passive',    icon: '🧀' },
    ],
    defaultVendor: 'taco_protein',
    vendors: [{ id: 'taco_protein', name: 'Taco Night Bundle (3 vendors)' }],
    defaultProduct: 'Taco Night Bundle', defaultBudget: 49, defaultHitl: 40, defaultStrategy: 'aggressive',
  },

  // ── B2B / Enterprise ─────────────────────────────────────────────────────────
  'supply-chain': {
    id: 'supply-chain', icon: '🏭', title: 'Supply Chain Procurement',
    tags: ['B2B', 'Multi-Vendor', 'Cross-border'],
    desc: 'Procurement agent runs a competitive quote race across 3 supplier nodes (Taiwan, Korea, Mexico), uses market comp data as leverage, settles lowest compliant bid via USDC mandate.',
    why: 'Global procurement cycles average 42 days and cost 3-5% of contract value in admin overhead. AI agents negotiate 24/7 across time zones, settle instantly via programmable USDC mandates — zero wire transfer delay, full on-chain audit trail.',
    realWorld: 'Semiconductor manufacturer needs USB-C controller ICs (10,000 units). Market spot: $8,500. Agent queries Supplier Alpha (Taiwan, $8,800), Supplier Beta (Korea, $8,200), Supplier Gamma (Mexico, $9,100). Beta wins at $8,200 → negotiated to $7,950. CFO notified.',
    agentFlow: [
      '🤖 Procurement Agent → [market recon] → IHS Markit · Arrow Electronics comps',
      '🤖 Agent → [parallel RFQ] → Alpha (Taiwan) · Beta (Korea) · Gamma (Mexico)',
      '🏆 QuoteRace: Supplier Beta wins at $8,200',
      '🤝 Agent negotiates: "spot avg $8,500 — offering $7,950"',
      '🔐 USDC.approve() locks mandate cap on-chain',
      '👤 CFO HITL gate if price > threshold',
    ],
    stats: { settlementTime: '< 8s', humanTouchpoints: 1, saving: '12-18% vs initial ask' },
    multiVendorMode: true,
    competingVendors: [
      { id: 'supplier_alpha', name: 'Supplier Alpha (Taiwan)', icon: '🏭' },
      { id: 'supplier_beta',  name: 'Supplier Beta (Korea)',   icon: '⚙️' },
      { id: 'supplier_gamma', name: 'Supplier Gamma (Mexico)', icon: '🔩' },
    ],
    marketData: {
      item: 'USB-C Controller ICs — 10,000 units',
      spotAvg: 8500,
      spotRange: [7800, 9200],
      source: 'IHS Markit · Arrow Electronics · Digi-Key',
    },
    defaultVendor: 'supplier_alpha',
    vendors: [
      { id: 'supplier_alpha', name: 'Supplier Alpha — Taiwan (Ask: $8,800)' },
      { id: 'supplier_beta',  name: 'Supplier Beta — Korea (Ask: $8,200)' },
      { id: 'supplier_gamma', name: 'Supplier Gamma — Mexico (Ask: $9,100)' },
    ],
    defaultProduct: 'USB-C Controller ICs (10,000 units)',
    defaultBudget: 9000, defaultHitl: 8200, defaultStrategy: 'aggressive',
  },

  'corporate-travel': {
    id: 'corporate-travel', icon: '✈️', title: 'Corporate Travel Management',
    tags: ['Corporate', 'Multi-Vendor', 'Policy-governed'],
    desc: 'Travel agent runs a quote race across Delta, United, and American airline nodes, picks best fare within policy mandate. Manager approval auto-triggers for overages.',
    why: 'Corporate T&E averages 12% overspend against policy. AI travel agent knows company mandate parameters, negotiates rates directly with airline nodes, and auto-flags overages before charging — eliminating manual expense reconciliation entirely.',
    realWorld: 'NYC→London business trip. Policy cap: $5,000. Agent queries Delta ($4,800), United ($5,100), American ($4,600). Market avg: $4,600. American wins. Agent negotiates to $4,420 citing comp data. Manager HITL fires above $4,500 policy threshold.',
    agentFlow: [
      '🤖 Travel Agent → [market recon] → Kayak · Google Flights · Amex GBT comps',
      '🤖 Agent → [parallel RFQ] → Delta · United · American',
      '🏆 QuoteRace: American wins at $4,600',
      '🤝 Negotiate: "market avg $4,600 — offering $4,420"',
      '💳 VCC policy-locked to American Airlines node',
      '👤 Manager HITL for overages above $4,500',
    ],
    stats: { settlementTime: '< 5s', humanTouchpoints: 1, saving: '12% vs avg booking' },
    multiVendorMode: true,
    competingVendors: [
      { id: 'delta_node',    name: 'Delta Air Lines', icon: '✈️' },
      { id: 'united_node',   name: 'United Airlines', icon: '🛫' },
      { id: 'american_node', name: 'American Airlines', icon: '🦅' },
    ],
    marketData: {
      item: 'Business Class — NYC to London (JFK→LHR)',
      spotAvg: 4600,
      spotRange: [3800, 5500],
      source: 'Kayak · Google Flights · Amex GBT',
    },
    defaultVendor: 'delta_node',
    vendors: [
      { id: 'delta_node',    name: 'Delta Air Lines (Ask: $4,800)' },
      { id: 'united_node',   name: 'United Airlines (Ask: $5,100)' },
      { id: 'american_node', name: 'American Airlines (Ask: $4,600)' },
    ],
    defaultProduct: 'JFK→LHR Business Class (2 travelers)',
    defaultBudget: 5000, defaultHitl: 4500, defaultStrategy: 'moderate',
  },

  healthcare: {
    id: 'healthcare', icon: '🏥', title: 'Healthcare Drug Pricing',
    tags: ['B2B', 'Multi-Vendor', 'Compliance'],
    desc: 'Patient agent runs live price comparison across CVS, Walgreens, and Express Scripts for the same prescription. Fills at lowest price within formulary mandate.',
    why: 'The same drug costs 2-3x more across pharmacies with zero transparency. An AI patient agent compares real-time prices, applies formulary mandate, and fills at the lowest compliant price — GoodRx-style but fully autonomous, no human searching required.',
    realWorld: 'Patient needs Humira 40mg biosimilar (30-day supply). GoodRx avg: $1,850. Agent queries CVS ($2,100), Walgreens ($1,950), Express Scripts ($1,750). Express Scripts wins. Agent negotiates to $1,680 citing Mark Cuban Cost Plus comps. Auto-fills prescription.',
    agentFlow: [
      '🤖 Patient Agent → [market recon] → GoodRx · CMS · Cost Plus comps',
      '🤖 Agent → [parallel RFQ] → CVS · Walgreens · Express Scripts',
      '🏆 QuoteRace: Express Scripts wins at $1,750',
      '🤝 Negotiate: "Cost Plus avg $1,680 — offering $1,680"',
      '🔐 Mandate: formulary cap + approved drug list',
      '💳 VCC locked to pharmacy, exact fill amount',
    ],
    stats: { settlementTime: 'Same-day', humanTouchpoints: 0, saving: '19% vs avg pharmacy price' },
    multiVendorMode: true,
    competingVendors: [
      { id: 'cvs_pharmacy',    name: 'CVS Pharmacy',     icon: '💊' },
      { id: 'walgreens',       name: 'Walgreens',         icon: '🏥' },
      { id: 'express_scripts', name: 'Express Scripts',   icon: '📋' },
    ],
    marketData: {
      item: 'Humira 40mg Biosimilar — 30-day supply',
      spotAvg: 1850,
      spotRange: [1200, 2800],
      source: 'GoodRx · CMS Drug Pricing · Mark Cuban Cost Plus',
    },
    defaultVendor: 'cvs_pharmacy',
    vendors: [
      { id: 'cvs_pharmacy',    name: 'CVS Pharmacy (Ask: $2,100)' },
      { id: 'walgreens',       name: 'Walgreens (Ask: $1,950)' },
      { id: 'express_scripts', name: 'Express Scripts (Ask: $1,750)' },
    ],
    defaultProduct: 'Humira 40mg Biosimilar (30-day supply)',
    defaultBudget: 2000, defaultHitl: 1800, defaultStrategy: 'moderate',
  },

  freight: {
    id: 'freight', icon: '📦', title: 'Freight & Logistics Bidding',
    tags: ['B2B', 'Multi-Vendor', 'Reverse-auction'],
    desc: 'Shipper agent broadcasts RFQ to FedEx, UPS, and DHL carrier nodes simultaneously. Scores bids by price + transit time, auto-awards lowest compliant carrier via USDC mandate.',
    why: 'Freight spot market moves $800B/yr. Manual broker calls average 4 hours per load booking. AI shipper agent broadcasts RFQ to carrier network, scores bids on price + ETA + reliability, and auto-awards within seconds — no brokers.',
    realWorld: 'Electronics manufacturer needs Chicago→LA LTL shipment (500 lbs). Market spot: $1,850. Agent queries FedEx ($2,400), UPS ($2,200), DHL ($2,600). UPS wins. Agent negotiates to $2,050 citing spot data. HITL fires if all bids exceed mandate cap.',
    agentFlow: [
      '🤖 Shipper Agent → [market recon] → FreightQuote · DAT · uShip spot data',
      '🤖 Agent → [parallel RFQ] → FedEx Freight · UPS Freight · DHL Express',
      '🏆 QuoteRace: UPS wins at $2,200 vs $2,600 high',
      '🤝 Negotiate: "spot avg $1,850 — offering $2,050"',
      '💸 USDC settles to winning carrier wallet',
      '👤 HITL if all bids exceed mandate cap',
    ],
    stats: { settlementTime: '< 10s', humanTouchpoints: 1, saving: '15-22% vs manual broker' },
    multiVendorMode: true,
    competingVendors: [
      { id: 'fedex_freight', name: 'FedEx Freight',  icon: '🚚' },
      { id: 'ups_freight',   name: 'UPS Freight',    icon: '📦' },
      { id: 'dhl_express',   name: 'DHL Express',    icon: '✈️' },
    ],
    marketData: {
      item: 'LTL Shipment — Chicago to Los Angeles (500 lbs)',
      spotAvg: 1850,
      spotRange: [1600, 2200],
      source: 'FreightQuote · DAT Freight · uShip',
    },
    defaultVendor: 'fedex_freight',
    vendors: [
      { id: 'fedex_freight', name: 'FedEx Freight (Ask: $2,400)' },
      { id: 'ups_freight',   name: 'UPS Freight (Ask: $2,200)' },
      { id: 'dhl_express',   name: 'DHL Express (Ask: $2,600)' },
    ],
    defaultProduct: 'LTL Shipment — Chicago to Los Angeles (500 lbs)',
    defaultBudget: 2300, defaultHitl: 2000, defaultStrategy: 'aggressive',
  },

  // ── Infrastructure · A2A ──────────────────────────────────────────────────────
  'micro-compute': {
    id: 'micro-compute',
    icon: '🧠',
    title: 'AI Services Marketplace (A2A)',
    tags: ['A2A', 'x.402', 'MCP', 'Sub-penny'],
    desc: 'Orchestrator AI agent breaks a research task into sub-tasks and dispatches each to specialist sub-agents. Each charges $0.0001/task via native machine wallets. Pure agent-to-agent micropayment stream.',
    why: 'AI multi-agent workflows need a payment primitive that works at machine speed and sub-penny scale. The x.402 protocol + USDC enables every sub-agent call to carry its own payment proof — no invoicing, no escrow delay, no human approval. The orchestrator pays exactly for what it consumes.',
    realWorld: 'Research orchestrator breaks "Analyze AI payments market" into 8 sub-tasks: 3 SearchAgent calls, 2 SummarizeAgent calls, 1 ClassifyAgent, 1 TranslateAgent, 1 EmbedAgent. Each charged $0.0001 USDC on task completion. Total cost: $0.0008.',
    agentFlow: [
      '🧠 Orchestrator → [blanket mandate $0.001] → USDC.approve()',
      '🧠 Orchestrator → [MCP dispatch] → 🔍 SearchAgent ×3',
      '🔍 SearchAgent → [result + $0.0001 charge] → 🧠 Orchestrator',
      '🧠 Orchestrator → [MCP dispatch] → 📝 SummarizeAgent ×2',
      '🧠 → 🏷️ ClassifyAgent · 🌐 TranslateAgent · ⚡ EmbedAgent',
      '🧠 Aggregates all outputs → delivers final report',
    ],
    stats: { settlementTime: '< 1s/task', humanTouchpoints: 0, saving: '$0.0001/task vs $0.01 API avg' },
    micropaymentMode: 'mcp',
    subAgents: [
      { id: 'search-agent',    name: 'SearchAgent',    icon: '🔍', task: 'semantic search',    rate: 0.0001 },
      { id: 'summarize-agent', name: 'SummarizeAgent', icon: '📝', task: 'text summarization', rate: 0.0001 },
      { id: 'classify-agent',  name: 'ClassifyAgent',  icon: '🏷️', task: 'classification',    rate: 0.0001 },
      { id: 'translate-agent', name: 'TranslateAgent', icon: '🌐', task: 'translation',        rate: 0.0001 },
      { id: 'embed-agent',     name: 'EmbedAgent',     icon: '⚡', task: 'vector embedding',   rate: 0.0001 },
    ],
    defaultVendor: 'ai_inference_api',
    vendors: [{ id: 'ai_inference_api', name: 'AI Compute Marketplace ($0.0001/task)' }],
    defaultProduct: 'Multi-Agent Research Pipeline',
    defaultBudget: 0.001,
    defaultHitl: 0.0009,
    defaultStrategy: 'passive',
  },
  micropayment: {
    id: 'micropayment', icon: '⚡', title: 'API Micropayments (x.402)',
    tags: ['x.402', 'M2M', 'Per-call'],
    desc: 'Agent pays for premium API calls inline via x.402 — server returns 402 Payment Required, agent signs USDC proof on Base, data delivered inline.',
    why: 'APIs that charge per-call have no good machine-native payment rail. x.402 embeds a USDC micropayment directly into the HTTP exchange — no API keys, no invoicing, no subscriptions. The server only delivers data after on-chain payment proof is verified in-flight.',
    realWorld: 'Agent calls a premium market data API 5 times. Each request receives a 402 Payment Required with a USDC requirement. Agent signs an ERC-3009 transferWithAuthorization for $0.005, attaches as X-Payment header. Data delivered inline per verified proof. 5 calls = $0.025 total.',
    agentFlow: [
      '🤖 Agent → [GET /api/data HTTP/1.1] → 🏪 API Node',
      '🏪 API Node → [402 Payment Required · USDC $0.005] → 🤖 Agent',
      '🤖 Agent signs ERC-3009 transferWithAuthorization on Base',
      '🤖 → [X-Payment: signed USDC proof header] → 🏪 API Node',
      '🏪 Node verifies signature → [200 OK + data payload] → 🤖',
      'Repeat ×5 · Total: $0.025 USDC',
    ],
    stats: { settlementTime: '< 1s/call', humanTouchpoints: 0, saving: 'vs $0.05/call API avg' },
    defaultVendor: 'market_data_api',
    vendors: [
      { id: 'market_data_api', name: 'Market Data API Node ($0.005/call)' },
      { id: 'ai_inference_api', name: 'AI Inference API Node ($0.01/call)' },
      { id: 'custom_vendor', name: 'Custom API Node' },
    ],
    defaultProduct: 'Real-time Market Data Feed',
    defaultBudget: 5, defaultHitl: 4.5, defaultStrategy: 'passive',
  },
};

function App() {
  // Use Case Selector State
  const [activeUseCase, setActiveUseCase] = useState('supply-chain');

  // Configurable Mandate & Policy States
  const [vendorId, setVendorId] = useState('supplier_a');
  const [productName, setProductName] = useState('PCB Components Batch (10,000 units)');
  const [maxBudget, setMaxBudget] = useState(450);
  const [strategy, setStrategy] = useState('aggressive');
  const [hitlThreshold, setHitlThreshold] = useState(400);

  // App Execution States
  const [balances, setBalances] = useState({ buyer_agent: 5000, merchant_agent: 0 });
  const [currentStep, setCurrentStep] = useState(0); // 0: Idle, 1: Mandate, 2: Quote, 3: Negotiating, 4: Settled, -1: Failed
  const [isRunning, setIsRunning] = useState(false);
  const [showHITL, setShowHITL] = useState(false);
  const [logs, setLogs] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [pendingPayment, setPendingPayment] = useState(null);

  // Virtual Card States
  const [virtualCard, setVirtualCard] = useState(null);
  const [auditLogCollapsed, setAuditLogCollapsed] = useState(false);

  // M2M Protocol Audit States (ITU-T X.402 specs)
  const [protocolStep, setProtocolStep] = useState('STANDBY'); // STANDBY, HANDSHAKE_INIT, CHALLENGE_VERIFIED, M2M_TUNNEL_SECURED, TERMINATED, FAILED
  const [txPayloadHash, setTxPayloadHash] = useState('0x0000000000000000000000000000000000000000000000000000000000000000');

  // Multi-attempt Bargaining Loop States
  const [negotiationAttemptCount, setNegotiationAttemptCount] = useState(0);
  const [showRetryPrompt, setShowRetryPrompt] = useState(false);
  const [lastMerchantCounter, setLastMerchantCounter] = useState(0);
  const [activeMandateId, setActiveMandateId] = useState(null);
  const [activeQuote, setActiveQuote] = useState(null);

  // Agent credential & settlement
  const [agentCredential, setAgentCredential] = useState(null);
  const [settlementCurrency, setSettlementCurrency] = useState('USD');

  // ROI & Audit metrics
  const [roiMoneySaved, setRoiMoneySaved] = useState(0);
  const [roiTimeSaved, setRoiTimeSaved] = useState('0.0m');
  const [roiEfficiency, setRoiEfficiency] = useState('0%');
  const [complianceStatus, setComplianceStatus] = useState('Awaiting Staging');
  const [currentActivity, setCurrentActivity] = useState('System ready for deployment.');

  // Network / wallet info from Node server
  const [networkInfo, setNetworkInfo] = useState({ mode: 'simulation', network: null, explorer: null, buyer_address: null, merchant_address: null });

  // Multi-merchant cart state
  const [cartResults, setCartResults] = useState([]);
  const [cartProgress, setCartProgress] = useState({});

  // Micro-compute sub-agent state
  const [mcpTasks, setMcpTasks] = useState([]);
  const [mcpTotal, setMcpTotal] = useState(0);

  // Multi-vendor quote race state
  const [vendorQuotes, setVendorQuotes] = useState([]); // [{ id, name, icon, price, status: 'pending'|'quoted'|'winner'|'declined' }]

  // Post-purchase return lifecycle state
  const [returnStep,  setReturnStep]  = useState(null); // null | 'initiated' | 'label_fetched' | 'in_transit' | 'refunding' | 'refunded'
  const [returnLabel, setReturnLabel] = useState(null); // { tracking_id, carrier }
  const [returnTx,    setReturnTx]    = useState(null); // { tx_hash, explorer_url }
  const [isReturning, setIsReturning] = useState(false);

  // Auto-scroll refs
  const consoleEndRef = useRef(null);
  const chatEndRef = useRef(null);

  // BroadcastChannel for pop-out audit log
  const bcRef = useRef(null);
  useEffect(() => {
    const bc = new BroadcastChannel('ap-logs');
    bcRef.current = bc;
    bc.onmessage = (e) => {
      if (e.data.type === 'request-sync') {
        setLogs(current => {
          bc.postMessage({ type: 'sync', logs: current });
          return current;
        });
      }
    };
    return () => bc.close();
  }, []);

  // Sync state values when active use case changes
  useEffect(() => {
    const config = USE_CASE_CONFIGS[activeUseCase];
    setVendorId(config.defaultVendor);
    setProductName(config.defaultProduct);
    setMaxBudget(config.defaultBudget);
    setHitlThreshold(config.defaultHitl);
    setStrategy(config.defaultStrategy);
    
    // Clear logs, virtual card and retry prompts on switch
    setCurrentStep(0);
    setLogs([]);
    bcRef.current?.postMessage({ type: 'clear' });
    setChatHistory([]);
    setVirtualCard(null);
    setCartResults([]);
    setCartProgress({});
    setReturnStep(null); setReturnLabel(null); setReturnTx(null); setIsReturning(false);
    setMcpTasks([]); setMcpTotal(0);
    setVendorQuotes([]);
    setProtocolStep('STANDBY');
    setTxPayloadHash('0x0000000000000000000000000000000000000000000000000000000000000000');
    setNegotiationAttemptCount(0);
    setShowRetryPrompt(false);
    setLastMerchantCounter(0);
    setActiveMandateId(null);
    setActiveQuote(null);
    setAgentCredential(null);
    setSettlementCurrency('USD');
    setComplianceStatus('Awaiting Staging');
    setCurrentActivity(`Switched to usecase: ${config.title}`);
  }, [activeUseCase]);

  // Sync custom product prefill when vendorId changes within active use case
  useEffect(() => {
    const defaults = {
      aws_mock: 'AWS Cloud Instance (t3.xlarge)',
      openai_mock: 'OpenAI API Credits (Tier 3)',
      salesforce_mock: 'Salesforce Seat Addon',
      shopify_mock: 'Braun Series 9 Electric Shaver',
      amazon_mock: 'Braun Series 9 Electric Shaver',
      luxury_scrape: 'Hugo Boss Gala Suit & Tie Package',
      nordstrom_mock: 'Nordstrom Retail Tuxedo Package',
      adyen_subscription: 'Organic Espresso Beans (3x 1kg Bundle)',
      stripe_billing: 'Stripe Auto-reorder Espresso Beans',
      market_data_api: 'Real-time Market Data Feed',
      ai_inference_api: 'AI Inference API Call',
      ev_charging: 'EV Charge Top-up (30 kWh)',
      iot_bandwidth: 'IoT Bandwidth Package (1 GB)',
    };
    if (defaults[vendorId] && vendorId !== 'custom_vendor') {
      setProductName(defaults[vendorId]);
    }
  }, [vendorId]);

  // Fetch balances + network info
  const fetchBalances = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/balances`);
      const data = await res.json();
      setBalances({ buyer_agent: data.buyer_agent, merchant_agent: data.merchant_agent });
      if (data.network) {
        setNetworkInfo({
          mode:             data.network === 'simulation' ? 'simulation' : 'onchain',
          network:          data.network,
          explorer:         data.explorer,
          buyer_address:    data.buyer_address,
          merchant_address: data.merchant_address,
        });
      }
    } catch (err) {
      console.error('Server connection error:', err);
    }
  };

  // Track whether offline warning was already shown (survives StrictMode double-invoke)
  const offlineWarned = useRef(false);

  useEffect(() => {
    fetch(`${BACKEND_URL}/balances`)
      .then(r => r.json())
      .then(data => {
        setBalances({ buyer_agent: data.buyer_agent, merchant_agent: data.merchant_agent });
        if (data.network) {
          setNetworkInfo({
            mode:             data.network === 'simulation' ? 'simulation' : 'onchain',
            network:          data.network,
            explorer:         data.explorer,
            buyer_address:    data.buyer_address,
            merchant_address: data.merchant_address,
          });
        }
        offlineWarned.current = false;
      })
      .catch(() => {
        if (!offlineWarned.current) {
          offlineWarned.current = true;
          addLog('Server offline — run: cd server && npm start', 'danger');
        }
      });
  }, []);

  // Auto scroll
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const addLog = (text, type = 'info', explorerUrl = null) => {
    const entry = { text, type, time: new Date().toLocaleTimeString(), explorerUrl };
    setLogs((prev) => [...prev, entry]);
    bcRef.current?.postMessage({ type: 'log', entry });
  };

  const resetSimulation = async () => {
    try {
      setIsRunning(false);
      setShowHITL(false);
      setPendingPayment(null);
      setCurrentStep(0);
      setLogs([]);
      bcRef.current?.postMessage({ type: 'clear' });
      setChatHistory([]);
      setVirtualCard(null);
      setProtocolStep('STANDBY');
      setTxPayloadHash('0x0000000000000000000000000000000000000000000000000000000000000000');
      setNegotiationAttemptCount(0);
      setShowRetryPrompt(false);
      setLastMerchantCounter(0);
      setActiveMandateId(null);
      setActiveQuote(null);
      setAgentCredential(null);
      setSettlementCurrency('USD');
      setRoiMoneySaved(0);
      setRoiTimeSaved('0.0m');
      setRoiEfficiency('0%');
      setComplianceStatus('Awaiting Staging');
      setCurrentActivity('System reset. Balances restored.');
      setCartResults([]);
      setCartProgress({});
      setReturnStep(null); setReturnLabel(null); setReturnTx(null); setIsReturning(false);
      setMcpTasks([]); setMcpTotal(0);
      setVendorQuotes([]);

      const res = await fetch(`${BACKEND_URL}/reset`, { method: 'POST' });
      const data = await res.json();
      setBalances(data.balances);
      addLog('Edge Ledger balances and cryptographic tokens cleared.', 'warn');
    } catch (err) {
      console.error(err);
      addLog('Failed to reset ledger.', 'danger');
    }
  };

  // ── Micro-Compute A2A Workflow ────────────────────────────────────────────────
  const DISPATCH_PLAN = [
    { agentId: 'search-agent',    taskType: 'search',    icon: '🔍', query: 'AI payments market size 2025',        result: 'Found: $47B TAM · 34% YoY growth · Base leads L2 volume' },
    { agentId: 'search-agent',    taskType: 'search',    icon: '🔍', query: 'Agentic payment protocol landscape',  result: 'Found: x.402, AP4M, NIP-57 · x.402 IETF draft adopted Q3' },
    { agentId: 'search-agent',    taskType: 'search',    icon: '🔍', query: 'USDC on-chain settlement volumes Q4', result: 'Found: Base TVL $2.1B · USDC daily vol $890M · growing 3×' },
    { agentId: 'summarize-agent', taskType: 'summarize', icon: '📝', query: 'Synthesise search results 1 + 2',     result: 'Key finding: AI payment infra growing fast. x.402 emerging as dominant standard.' },
    { agentId: 'summarize-agent', taskType: 'summarize', icon: '📝', query: 'Synthesise USDC volume data',         result: 'Key finding: Base USDC settlement accelerating. Institutional adoption up 2×.' },
    { agentId: 'classify-agent',  taskType: 'classify',  icon: '🏷️', query: 'Classify report intent + audience',  result: 'Intent: investment-research · Audience: institutional · Confidence: 0.97' },
    { agentId: 'translate-agent', taskType: 'translate', icon: '🌐', query: 'Translate exec summary → Spanish',   result: 'Resumen: El mercado de pagos IA alcanza $47B con crecimiento del 34% YoY.' },
    { agentId: 'embed-agent',     taskType: 'embed',     icon: '⚡', query: 'Generate RAG embeddings for report', result: 'Generated 1536-dim vector · FAISS index · 8 chunks persisted' },
  ];

  const triggerMicroComputeWorkflow = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStep(1);
    setLogs([]); setChatHistory([]); setMcpTasks([]); setMcpTotal(0);
    setVirtualCard(null);
    setProtocolStep('HANDSHAKE_INIT');
    setRoiMoneySaved(0); setRoiTimeSaved('0/8 tasks'); setRoiEfficiency('—');
    setComplianceStatus('Active Check');
    setCurrentActivity('Initialising orchestrator agent...');

    const PER_CALL = 0.0001;
    addLog('🧠 AI Services Marketplace — MCP orchestrator deploying...', 'info');
    addLog('[A2A] Sub-agent pool: Search ×3 · Summarize ×2 · Classify · Translate · Embed', 'info');

    try {
      // Step 1: Orchestrator credential
      addLog('Step 1/4: Orchestrator Credential (MCP coordinator DID)...', 'step');
      await new Promise(r => setTimeout(r, 600));
      const credRes  = await fetch(`${BACKEND_URL}/agent/credential`, { method: 'POST' });
      const credData = credRes.ok ? await credRes.json() : {};
      const did = credData.did || `did:ap4m:${Array.from({length:40},()=>Math.floor(Math.random()*16).toString(16)).join('')}`;
      setAgentCredential(did);
      addLog(`-> Orchestrator DID: ${did.substring(0, 42)}…`, 'success');

      // Step 2: Blanket mandate
      setCurrentStep(2);
      setCurrentActivity('Signing blanket micro-compute mandate...');
      addLog('Step 2/4: Blanket mandate for full sub-agent pool ($0.0010 cap)...', 'step');
      const mRes  = await fetch(`${BACKEND_URL}/mandate/create`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ max_budget: 0.001, vendor_id: 'ai-marketplace' }),
      });
      if (!mRes.ok) throw new Error('Mandate rejected');
      const mData = await mRes.json();
      setActiveMandateId(mData.mandate_id);
      addLog(`-> Mandate: ${mData.mandate_id} · cap $0.0010 USDC`, 'success');
      if (mData.approve_tx) addLog(`-> approve() confirmed ↗`, 'success', mData.explorer_url);

      // Step 3: Dispatch 8 tasks sequentially
      setCurrentStep(3);
      setProtocolStep('CHALLENGE_VERIFIED');
      addLog('Step 3/4: MCP task dispatch — 8 sub-agent calls × $0.0001...', 'step');
      setProtocolStep('M2M_TUNNEL_SECURED');
      let running = 0;

      for (let i = 0; i < DISPATCH_PLAN.length; i++) {
        const t = DISPATCH_PLAN[i];
        setCurrentActivity(`Dispatching task ${i+1}/8 → ${t.agentId}…`);
        addLog(`[${i+1}/8] ${t.icon} → ${t.agentId}: "${t.query}"`, 'info');
        setChatHistory(prev => [...prev,
          { sender: 'buyer', message: `[Orchestrator→${t.agentId}] Task ${i+1}/8: ${t.query}` },
        ]);

        await new Promise(r => setTimeout(r, 650));

        const tRes = await fetch(`${BACKEND_URL}/mcp/task`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mandate_id: mData.mandate_id, agent_id: t.agentId, task_type: t.taskType, query: t.query, rate: PER_CALL }),
        });

        if (!tRes.ok) {
          addLog(`-> ${t.agentId} FAILED: ${(await tRes.json()).detail}`, 'danger');
          continue;
        }

        const res = await tRes.json();
        running += PER_CALL;
        setMcpTotal(running);
        setBalances(res.balances);
        setMcpTasks(prev => [...prev, { ...t, status: 'completed', charged: PER_CALL, txHash: res.tx_hash }]);

        addLog(`-> ${t.icon} ${t.agentId}: ${t.result} · $${PER_CALL.toFixed(4)} ↗`, 'success', res.explorer_url);
        setChatHistory(prev => [...prev,
          { sender: 'merchant', message: `[${t.agentId}] ${t.result} · charged $${PER_CALL.toFixed(4)} USDC` },
        ]);
        setRoiTimeSaved(`${i+1}/8 tasks`);
        setRoiMoneySaved(running);
        setRoiEfficiency(`$${PER_CALL.toFixed(4)}/task`);
      }

      // Step 4: Aggregate
      setCurrentStep(4);
      setCurrentActivity('Orchestrator aggregating sub-agent outputs...');
      addLog('Step 4/4: Orchestrator assembling final research report...', 'step');
      await new Promise(r => setTimeout(r, 800));

      setProtocolStep('TERMINATED');
      setComplianceStatus('Fully Compliant');
      setCurrentActivity('Micro-compute pipeline complete.');
      setRoiTimeSaved('8/8 tasks');

      addLog(`🎉 PIPELINE COMPLETE! 8 tasks · $${running.toFixed(4)} USDC total · $${PER_CALL.toFixed(4)}/task`, 'success');
      addLog('[A2A] All sub-agent channels settled. Orchestrator mandate closed.', 'success');
      setChatHistory(prev => [...prev,
        { sender: 'buyer', message: `[Orchestrator] All 8 tasks settled. Total: $${running.toFixed(4)} USDC. Research report assembled and indexed.` },
      ]);

    } catch (err) {
      console.error(err);
      addLog(`Micro-compute error: ${err.message}`, 'danger');
      setProtocolStep('FAILED'); setCurrentStep(-1); setComplianceStatus('Error');
    } finally {
      setIsRunning(false);
    }
  };

  // ── Post-Purchase Return Lifecycle ───────────────────────────────────────────
  const triggerReturnWorkflow = async () => {
    if (isReturning || !activeMandateId) return;
    setIsReturning(true);
    setReturnStep('initiated');
    setReturnLabel(null);
    setReturnTx(null);

    const refundAmount = virtualCard?.limit ?? 0;

    addLog('↩ Post-purchase return lifecycle initiated...', 'info');
    addLog('[AP4M] Consumer agent dispatching return request to merchant agent...', 'step');

    try {
      // Step 1: Initiate return — merchant agent approves
      await new Promise(r => setTimeout(r, 800));
      const initRes = await fetch(`${BACKEND_URL}/return/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mandate_id: activeMandateId, vendor_id: vendorId, amount: refundAmount }),
      });
      if (!initRes.ok) throw new Error((await initRes.json()).detail);
      const init = await initRes.json();

      addLog(`-> Return ${init.return_id} approved · policy: ${init.policy}`, 'success');
      setChatHistory(prev => [...prev,
        { sender: 'buyer',    message: `Return request for mandate ${activeMandateId.slice(-8)}. Item unused, original packaging.` },
        { sender: 'merchant', message: `Return ${init.return_id} approved within policy window. Issuing prepaid label now...` },
      ]);

      // Step 2: Fetch return label from merchant agent
      setReturnStep('label_fetched');
      await new Promise(r => setTimeout(r, 1200));
      const labelRes = await fetch(`${BACKEND_URL}/return/label`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ return_id: init.return_id }),
      });
      if (!labelRes.ok) throw new Error((await labelRes.json()).detail);
      const label = await labelRes.json();
      setReturnLabel(label);

      addLog(`-> ${label.carrier} label issued · tracking: ${label.tracking_id}`, 'success');
      setChatHistory(prev => [...prev,
        { sender: 'merchant', message: `Prepaid ${label.carrier} label: ${label.tracking_id}. Drop-off window: ${label.estimated_days} business days.` },
      ]);

      // Step 3: Simulate carrier transit (3 stages)
      setReturnStep('in_transit');
      const stages = [
        `${label.carrier}: Package picked up by carrier`,
        `${label.carrier}: In transit to returns centre`,
        `${label.carrier}: Delivered — inspection passed ✓`,
      ];
      for (const stage of stages) {
        await new Promise(r => setTimeout(r, 1400));
        addLog(`-> ${stage}`, 'step');
        setChatHistory(prev => [...prev,
          { sender: 'merchant', message: `[Carrier Update] ${stage} · ${label.tracking_id}` },
        ]);
      }

      // Step 4: Token-matched refund execution
      setReturnStep('refunding');
      setCurrentActivity('Executing token-matched refund...');
      await new Promise(r => setTimeout(r, 1000));
      addLog('-> Token-matched refund executing — reversing USDC settlement...', 'step');

      const refundRes = await fetch(`${BACKEND_URL}/return/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ return_id: init.return_id, mandate_id: activeMandateId, amount: refundAmount, merchant_id: vendorId }),
      });
      if (!refundRes.ok) throw new Error((await refundRes.json()).detail);
      const refund = await refundRes.json();

      setBalances(refund.balances);
      setReturnTx(refund);
      setReturnStep('refunded');
      setVirtualCard(prev => prev ? { ...prev, status: 'REFUNDED' } : prev);
      setComplianceStatus('Return Settled');
      setCurrentActivity('Return lifecycle complete. Refund confirmed.');

      const txShort = refund.tx_hash ? refund.tx_hash.slice(0, 18) + '…' : 'Sim';
      addLog(`✅ REFUNDED $${refundAmount.toFixed(2)} · ${txShort}`, 'success', refund.explorer_url);
      addLog('[AP4M] Return lifecycle complete. Mandate closed.', 'success');

      setChatHistory(prev => [...prev,
        { sender: 'buyer',    message: `Refund of $${refundAmount.toFixed(2)} confirmed. Token matched to original VCC ****${virtualCard?.card_number?.slice(-4)}.` },
        { sender: 'merchant', message: `Refund complete. Funds returned to buyer agent wallet. Mandate ${activeMandateId.slice(-8)} closed.` },
      ]);

    } catch (err) {
      console.error(err);
      addLog(`Return error: ${err.message}`, 'danger');
      setReturnStep(null);
    } finally {
      setIsReturning(false);
    }
  };

  // ── Multi-Merchant Cart Workflow ─────────────────────────────────────────────
  const triggerCartWorkflow = async () => {
    if (isRunning) return;
    setIsRunning(true);
    setCurrentStep(1);
    setLogs([]);
    setChatHistory([]);
    setCartResults([]);
    setCartProgress({});
    setVirtualCard(null);
    setProtocolStep('HANDSHAKE_INIT');
    setRoiMoneySaved(0); setRoiTimeSaved('0.0m'); setRoiEfficiency('0%');
    setComplianceStatus('Active Check');

    const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join('');
    setTxPayloadHash(mockHash);
    const config = USE_CASE_CONFIGS['cart'];
    const items  = config.cartItems;

    addLog('🛒 Multi-Merchant Cart — deploying parallel agents...', 'info');
    addLog('[ACP] Agent Cross-Commerce Protocol token initialising...', 'info');

    try {
      // Step 1: Shared agent credential
      setCurrentActivity('Generating shared agent credential...');
      addLog('Step 1/4: Agent Credential (shared ACP token)...', 'step');
      await new Promise(r => setTimeout(r, 600));
      const credRes  = await fetch(`${BACKEND_URL}/agent/credential`, { method: 'POST' });
      const credData = credRes.ok ? await credRes.json() : {};
      const agentDid = credData.did || `did:ap4m:${Array.from({length:40},()=>Math.floor(Math.random()*16).toString(16)).join('')}`;
      setAgentCredential(agentDid);
      addLog(`-> ACP DID: ${agentDid.substring(0, 42)}…`, 'success');

      // Step 2: Parallel mandates
      setCurrentStep(2);
      setCurrentActivity('Creating mandates for all 3 vendors in parallel...');
      addLog('Step 2/4: Parallel mandate creation (3 × USDC.approve())...', 'step');

      const withMandates = await Promise.all(items.map(async item => {
        const res  = await fetch(`${BACKEND_URL}/mandate/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ max_budget: item.budget, vendor_id: item.vendorId }),
        });
        const data = await res.json();
        addLog(`-> ${item.icon} [${item.vendorId}] mandate: ${data.mandate_id}`, 'success');
        if (data.approve_tx) addLog(`-> ${item.icon} approve() confirmed ↗`, 'success', data.explorer_url);
        return { ...item, mandate_id: data.mandate_id };
      }));

      // Step 3: Parallel quote + quick 3-round negotiation
      setCurrentStep(3);
      setProtocolStep('CHALLENGE_VERIFIED');
      setCurrentActivity('Negotiating all 3 vendors in parallel...');
      addLog('Step 3/4: Parallel x.402 quote + negotiation (3 rounds each)...', 'step');
      setProtocolStep('M2M_TUNNEL_SECURED');

      const negotiated = await Promise.all(withMandates.map(async item => {
        const qRes  = await fetch(`${BACKEND_URL}/vendor/quote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vendor_id: item.vendorId, product_name: item.productName }),
        });
        const quote = await qRes.json();
        addLog(`-> ${item.icon} ${item.vendorId} ask: $${quote.price.toFixed(2)}`, 'info');

        let finalPrice = quote.price;
        for (let round = 1; round <= 3; round++) {
          const merchantOffer = parseFloat((Math.max(quote.min_price, quote.price - round * (quote.price - quote.min_price) / 3)).toFixed(2));
          const buyerOffer    = parseFloat((Math.min(item.budget, quote.min_price + round * (item.budget - quote.min_price) / 3)).toFixed(2));
          setChatHistory(prev => [...prev,
            { sender: 'buyer',    message: `${item.icon} [${item.vendorId}] R${round}: offering $${buyerOffer.toFixed(2)}` },
            { sender: 'merchant', message: `${item.icon} ${item.vendorId} R${round}: counter $${merchantOffer.toFixed(2)}` },
          ]);
          if (merchantOffer <= item.budget) { finalPrice = merchantOffer; break; }
          await new Promise(r => setTimeout(r, 350));
        }

        addLog(`-> ${item.icon} ${item.vendorId}: settled $${finalPrice.toFixed(2)}`, 'success');
        setCartProgress(prev => ({ ...prev, [item.vendorId]: 'settling' }));
        return { ...item, quote, finalPrice, originalPrice: quote.price };
      }));

      // Step 4: Parallel VCC issuance + settlement
      setCurrentStep(4);
      setCurrentActivity('Issuing VCCs + settling all vendors in parallel...');
      addLog('Step 4/4: Parallel VCC issuance + USDC settlement...', 'step');

      const settled = await Promise.all(negotiated.map(async item => {
        const cardRes = await fetch(`${BACKEND_URL}/card/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mandate_id: item.mandate_id, amount_limit: item.finalPrice, vendor_id: item.vendorId }),
        });
        const card = cardRes.ok ? await cardRes.json() : null;

        const payRes = await fetch(`${BACKEND_URL}/pay/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mandate_id: item.mandate_id, amount: item.finalPrice, merchant_id: item.vendorId }),
        });

        if (!payRes.ok) {
          const err = await payRes.json();
          addLog(`-> ${item.icon} ${item.vendorId}: FAILED — ${err.detail}`, 'danger');
          setCartProgress(prev => ({ ...prev, [item.vendorId]: 'failed' }));
          return { ...item, status: 'failed', card: null };
        }

        const outcome = await payRes.json();
        setBalances(outcome.balances);
        addLog(`-> ${item.icon} VCC ****${card?.card_number?.slice(-4)} · $${item.finalPrice.toFixed(2)} · frozen ↗`, 'success', outcome.explorer_url);
        setCartProgress(prev => ({ ...prev, [item.vendorId]: 'settled' }));
        return { ...item, status: 'settled', card, txHash: outcome.tx_hash, explorerUrl: outcome.explorer_url };
      }));

      setCartResults(settled);

      const totalSpent = settled.filter(i => i.status === 'settled').reduce((s,i) => s + i.finalPrice, 0);
      const totalSaved = settled.filter(i => i.status === 'settled').reduce((s,i) => s + (i.originalPrice - i.finalPrice), 0);
      const nOk = settled.filter(i => i.status === 'settled').length;

      setProtocolStep('TERMINATED');
      setComplianceStatus('Fully Compliant');
      setRoiMoneySaved(totalSaved);
      setRoiTimeSaved('Parallel');
      setRoiEfficiency('99.9%');
      setCurrentActivity(`Cart complete — ${nOk}/${settled.length} vendors settled.`);

      addLog(`🎉 CART SETTLED! ${nOk}/${settled.length} vendors · Total $${totalSpent.toFixed(2)} · Saved $${totalSaved.toFixed(2)}`, 'success');
      addLog('[ACP] Multi-merchant session complete. All VCCs frozen.', 'success');

    } catch (err) {
      console.error(err);
      addLog(`Cart error: ${err.message}`, 'danger');
      setProtocolStep('FAILED');
      setCurrentStep(-1);
      setComplianceStatus('Error');
    } finally {
      setIsRunning(false);
    }
  };

  const triggerMultiVendorWorkflow = async () => {
    if (isRunning) return;
    const config = USE_CASE_CONFIGS[activeUseCase];
    const md = config.marketData;
    const sleep = (ms) => new Promise(r => setTimeout(r, ms));

    setIsRunning(true); setCurrentStep(1); setVendorQuotes([]);
    setLogs([]); setChatHistory([]); setVirtualCard(null); setNegotiationAttemptCount(0);
    setProtocolStep('HANDSHAKE_INIT'); setShowRetryPrompt(false);
    bcRef.current?.postMessage({ type: 'clear' });

    try {
      // ── Step 0: Market Recon ─────────────────────────────────────
      if (md) {
        setCurrentActivity('Running market intelligence recon...');
        addLog(`[Market Recon] Querying ${md.source}...`, 'step');
        await sleep(700);
        if (md.msrp) addLog(`[Market Recon] MSRP (retail): $${md.msrp.toLocaleString()} · Grey market premium: ${Math.round((md.spotAvg / md.msrp - 1) * 100)}%`, 'info');
        if (md.faceValue) addLog(`[Market Recon] Face value: $${md.faceValue.toLocaleString()} · Resale premium: ${Math.round((md.spotAvg / md.faceValue - 1) * 100)}%`, 'info');
        addLog(`[Market Recon] 30-day comp avg: $${md.spotAvg.toLocaleString()} · Range: $${md.spotRange[0].toLocaleString()}–$${md.spotRange[1].toLocaleString()}`, 'info');
        if (md.papersBoxPremium) addLog(`[Market Recon] Full set w/ papers premium: +$${md.papersBoxPremium.toLocaleString()} vs watch-only`, 'info');
        addLog(`[Market Recon] Fair value target: ~$${md.spotAvg.toLocaleString()} · Budget cap: $${parseFloat(maxBudget).toLocaleString()}`, 'success');
        await sleep(400);
      }

      // ── Step 1: Credential ───────────────────────────────────────
      setCurrentActivity('Generating agent credential...');
      addLog(`Deploying ${config.title} Agent...`, 'info');
      addLog('[AP4M] Initialising agent identity layer...', 'info');
      await sleep(600);
      const credRes = await fetch(`${BACKEND_URL}/agent/credential`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ agent_type: 'buyer' }) });
      if (!credRes.ok) throw new Error('Credential issuance failed');
      const credData = await credRes.json();
      setAgentCredential(credData.did);
      addLog(`Step 1/4: AP4M DID issued — ${credData.did.substring(0, 40)}…`, 'success');
      addLog(`[AP4M] On-chain credential verified on ${credData.chain || 'base'}.`, 'success');
      await sleep(400);

      // ── Step 2: Quote Race ───────────────────────────────────────
      setCurrentStep(2);
      setCurrentActivity(`Broadcasting RFQ to ${config.competingVendors.length} vendor nodes...`);
      addLog(`Step 2/4: Quote Race — parallel RFQ to ${config.competingVendors.length} nodes`, 'step');
      addLog('[x.402] Parallel challenge-response initiated to all vendor nodes.', 'info');

      setVendorQuotes(config.competingVendors.map(v => ({ ...v, price: null, minPrice: null, status: 'pending' })));

      const quoteResults = await Promise.all(
        config.competingVendors.map(async (vendor, i) => {
          await sleep(350 + i * 480);
          const res = await fetch(`${BACKEND_URL}/vendor/quote`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ vendor_id: vendor.id, product_name: productName })
          });
          if (!res.ok) throw new Error(`Quote failed: ${vendor.name}`);
          const data = await res.json();
          setVendorQuotes(prev => prev.map(q => q.id === vendor.id ? { ...q, price: data.price, minPrice: data.min_price, status: 'quoted' } : q));
          addLog(`[x.402 ← 200 OK] ${vendor.name}: $${data.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'info');
          return { ...vendor, price: data.price, minPrice: data.min_price };
        })
      );

      await sleep(600);
      const sorted = [...quoteResults].sort((a, b) => a.price - b.price);
      const winner = sorted[0];
      const highAsk = sorted[sorted.length - 1].price;
      setVendorQuotes(prev => prev.map(q => ({ ...q, status: q.id === winner.id ? 'winner' : 'declined' })));
      addLog(`[Quote Race] 🏆 Winner: ${winner.name} at $${winner.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} — $${(highAsk - winner.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} below highest ask`, 'success');
      if (md) {
        const vsSpot = ((winner.price - md.spotAvg) / md.spotAvg * 100).toFixed(1);
        addLog(`[Market Intel] Winner ask is ${vsSpot >= 0 ? '+' : ''}${vsSpot}% vs 30-day comp avg ($${md.spotAvg.toLocaleString()})`, parseFloat(vsSpot) > 8 ? 'warn' : 'info');
      }
      await sleep(400);

      // ── Mandate for winner ────────────────────────────────────────
      setCurrentActivity(`Issuing mandate for ${winner.name}...`);
      addLog(`Requesting permission mandate — vendor: ${winner.id} · cap: $${parseFloat(maxBudget).toLocaleString()}`, 'step');
      const mandateRes = await fetch(`${BACKEND_URL}/mandate/create`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vendor_id: winner.id, max_budget: parseFloat(maxBudget), agent_did: credData.did })
      });
      if (!mandateRes.ok) throw new Error('Mandate creation failed');
      const mandateData = await mandateRes.json();
      setActiveMandateId(mandateData.mandate_id);
      addLog(`[AP4M] Mandate ${mandateData.mandate_id} issued · cap $${parseFloat(maxBudget).toLocaleString()} · vendor ${winner.id}`, 'success');
      if (mandateData.approve_tx) addLog(`[On-chain] USDC.approve() tx: ${mandateData.approve_tx.slice(0, 20)}…`, 'info');
      await sleep(400);

      // ── Step 3: Negotiate with winner ─────────────────────────────
      setCurrentStep(3);
      setCurrentActivity(`Negotiating with ${winner.name}...`);
      addLog(`Step 3/4: Negotiating with ${winner.name}`, 'step');
      if (md) addLog(`[Market Intel] Using comp data as leverage: fair value ~$${md.spotAvg.toLocaleString()}`, 'info');

      let currentAsk = winner.price;
      const minPrice = winner.minPrice;
      let agreedPrice = null;
      let attempt = 0;

      while (attempt < 10 && !agreedPrice) {
        attempt++;
        setNegotiationAttemptCount(attempt);

        const budget = parseFloat(maxBudget);
        let buyerOffer;
        if (strategy === 'passive') {
          buyerOffer = currentAsk;
        } else if (strategy === 'aggressive') {
          buyerOffer = attempt === 1
            ? Math.min(budget, md ? md.spotAvg * 0.99 : currentAsk * 0.88)
            : Math.min(budget, currentAsk * 0.972);
        } else {
          buyerOffer = attempt === 1
            ? Math.min(budget, md ? md.spotAvg * 1.005 : currentAsk * 0.92)
            : Math.min(budget, currentAsk * 0.986);
        }

        let buyerMsg = `Offering $${buyerOffer.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        if (attempt === 1 && md) {
          if (md.msrp) buyerMsg = `Market data: MSRP $${md.msrp.toLocaleString()}, 30-day comp avg $${md.spotAvg.toLocaleString()}. Offering $${buyerOffer.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} — fair given current market conditions.`;
          else if (md.faceValue) buyerMsg = `Face value $${md.faceValue.toLocaleString()}, market comp avg $${md.spotAvg.toLocaleString()}. Offering $${buyerOffer.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`;
          else buyerMsg = `Market comps avg $${md.spotAvg.toLocaleString()} (source: ${md.source}). Offering $${buyerOffer.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`;
        }

        setChatHistory(prev => [...prev, { sender: 'buyer', message: buyerMsg }]);
        addLog(`[Attempt ${attempt}/10] Buyer offers: $${buyerOffer.toFixed(2)}`, 'info');
        await sleep(750);

        if (buyerOffer >= currentAsk || strategy === 'passive') {
          agreedPrice = currentAsk;
          setChatHistory(prev => [...prev, { sender: 'vendor', message: `Accepted. Final price: $${agreedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.` }]);
          addLog(`[Attempt ${attempt}/10] ${winner.name} accepted: $${agreedPrice.toFixed(2)}`, 'success');
          break;
        }

        const dropRate = strategy === 'aggressive' ? 0.024 : 0.014;
        const merchantCounter = Math.max(minPrice, currentAsk * (1 - dropRate));

        if (merchantCounter <= buyerOffer) {
          agreedPrice = merchantCounter;
          setChatHistory(prev => [...prev, { sender: 'vendor', message: `Deal. Best I can do: $${agreedPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.` }]);
          addLog(`[Attempt ${attempt}/10] ${winner.name} accepted: $${agreedPrice.toFixed(2)}`, 'success');
          break;
        }

        currentAsk = merchantCounter;
        const vendorMsg = attempt === 1
          ? `Appreciate the offer, but demand is strong for this. Best I can do right now is $${merchantCounter.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`
          : `Counter: $${merchantCounter.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}.`;
        setChatHistory(prev => [...prev, { sender: 'vendor', message: vendorMsg }]);
        addLog(`[Attempt ${attempt}/10] ${winner.name} counters: $${merchantCounter.toFixed(2)}`, 'warn');
        await sleep(650);
      }

      if (!agreedPrice) {
        agreedPrice = minPrice;
        addLog(`Negotiation exhausted — accepting floor: $${agreedPrice.toFixed(2)}`, 'warn');
        setLastMerchantCounter(agreedPrice);
        setShowRetryPrompt(true);
        setCurrentActivity('Negotiation stalled. Awaiting supervisor instruction...');
        setIsRunning(false);
        return;
      }

      const savedVsAsk = winner.price - agreedPrice;
      addLog(`✅ Agreed: $${agreedPrice.toFixed(2)} · Saved $${savedVsAsk.toFixed(2)} vs opening ask (${((savedVsAsk / winner.price) * 100).toFixed(1)}%)`, 'success');
      setActiveQuote({ price: winner.price });
      setRoiMoneySaved(savedVsAsk);
      setComplianceStatus('Compliant');

      // ── HITL check ───────────────────────────────────────────────
      if (agreedPrice > parseFloat(hitlThreshold)) {
        addLog(`⚠️ HITL: $${agreedPrice.toFixed(2)} exceeds threshold $${parseFloat(hitlThreshold).toFixed(2)}. Pausing for supervisor.`, 'warn');
        setComplianceStatus('Suspended (Pending Approval)');
        setCurrentActivity('Awaiting supervisor signature...');
        setPendingPayment({ mandate_id: mandateData.mandate_id, amount: agreedPrice, merchant_id: winner.id, original_price: winner.price, savings: savedVsAsk });
        setVirtualCard({ card_number: `4111 1111 1111 ${Math.floor(1000 + Math.random() * 9000)}`, cvv: '***', expiry: 'MM/YY', card_holder: 'Autonome Buyer Agent', status: 'PENDING AUTHORIZATION', limit: agreedPrice, vendor_lock: winner.id });
        setShowHITL(true);
        return;
      }

      // ── Step 4: Settle ───────────────────────────────────────────
      await generateCardAndSettle(mandateData.mandate_id, agreedPrice, winner.id, winner.price);

    } catch (err) {
      console.error(err);
      addLog(`Execution error: ${err.message}`, 'danger');
      setProtocolStep('FAILED'); setCurrentStep(-1); setComplianceStatus('Error'); setIsRunning(false);
    }
  };

  const triggerAgenticWorkflow = async (overrideAttempts = false) => {
    if (USE_CASE_CONFIGS[activeUseCase]?.cartMode) return triggerCartWorkflow();
    if (USE_CASE_CONFIGS[activeUseCase]?.micropaymentMode === 'mcp') return triggerMicroComputeWorkflow();
    if (USE_CASE_CONFIGS[activeUseCase]?.multiVendorMode) return triggerMultiVendorWorkflow();
    if (isRunning && !overrideAttempts) return;
    setIsRunning(true);
    setCurrentStep(1);
    setShowRetryPrompt(false);
    
    if (!overrideAttempts) {
      setLogs([]);
      setChatHistory([]);
      setVirtualCard(null);
      setNegotiationAttemptCount(0);
      setProtocolStep('HANDSHAKE_INIT');
      
      // Generate simulated dynamic transaction signature hash for ITU-T X.402 payload
      const mockHash = '0x' + Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join('');
      setTxPayloadHash(mockHash);

      setRoiMoneySaved(0);
      setRoiTimeSaved('0.0m');
      setRoiEfficiency('0%');
      setComplianceStatus('Active Check');
      setCurrentActivity('Generating agent credential...');

      addLog(`Deploying ${USE_CASE_CONFIGS[activeUseCase].title} Agent...`, 'info');
      addLog('[AP4M] Initialising agent identity layer...', 'info');
    } else {
      addLog('Re-authorising agent for 10 more bargaining attempts...', 'info');
      setProtocolStep('M2M_TUNNEL_SECURED');
    }

    try {
      let mandate_id = activeMandateId;
      let quote = activeQuote;

      if (!overrideAttempts) {
        // Step 1: Credential (AP4M Credential Layer)
        addLog('Step 1/4: Generating Agent Credential (AP4M Credential Layer)...', 'step');
        await new Promise((r) => setTimeout(r, 700));
        const credRes = await fetch(`${BACKEND_URL}/agent/credential`, { method: 'POST' });
        const credData = credRes.ok ? await credRes.json() : {};
        const agentDid = credData.did || `did:ap4m:${Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join('')}`;
        setAgentCredential(agentDid);
        addLog(`-> Agent DID issued: ${agentDid.substring(0, 42)}...`, 'success');
        addLog(`[AP4M] On-chain credential verified on ${credData.chain || 'base'}. Identity confirmed.`, 'success');

        // Step 2: Permission / Mandate (AP4M Permission Layer)
        setCurrentStep(2);
        setCurrentActivity('Signing cryptographic mandate...');
        addLog('Step 2/4: Requesting Permission Mandate (AP4M Permission Layer)...', 'step');
        await new Promise((r) => setTimeout(r, 800));

        const mandateRes = await fetch(`${BACKEND_URL}/mandate/create`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ max_budget: parseFloat(maxBudget), vendor_id: vendorId })
        });

        if (!mandateRes.ok) throw new Error('Mandate signature rejected.');
        const mandateData = await mandateRes.json();
        mandate_id = mandateData.mandate_id;
        setActiveMandateId(mandate_id);
        addLog(`-> Off-chain mandate signed: ${mandate_id}`, 'success');
        addLog(`-> Spend cap locked: $${parseFloat(maxBudget).toFixed(2)} USDC · Vendor: ${vendorId}`, 'info');
        if (mandateData.approve_tx) {
          addLog(`-> On-chain USDC.approve() confirmed ↗`, 'success', mandateData.explorer_url);
        }

        // Step 3: Transact — Vendor Discovery via x.402
        setCurrentStep(3);
        setProtocolStep('CHALLENGE_VERIFIED');
        setCurrentActivity('Discovering vendor endpoint via x.402...');
        addLog('Step 3/4: Transact — Vendor Discovery (x.402 Protocol)...', 'step');
        addLog('[x.402] → GET /vendor/catalog  HTTP/1.1  (awaiting 402 challenge)...', 'info');
        await new Promise((r) => setTimeout(r, 500));
        addLog('[x.402] ← 402 Payment Required  { "currency": "USDC", "chain": "base", "amount": "0.001" }', 'warn');
        await new Promise((r) => setTimeout(r, 400));
        addLog('[x.402] → Attaching X-Payment proof header (signed USDC on Base)...', 'info');
        await new Promise((r) => setTimeout(r, 400));
        addLog('[x.402] ← 200 OK  Vendor catalog returned.', 'success');
        await new Promise((r) => setTimeout(r, 300));

        const quoteRes = await fetch(`${BACKEND_URL}/vendor/quote`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vendor_id: vendorId, product_name: productName })
        });
        quote = await quoteRes.json();
        setActiveQuote(quote);

        addLog(`-> Vendor node [${vendorId}] returned: ${quote.name}`, 'info');
        addLog(`-> Initial ask: $${quote.price.toFixed(4)} (Rating: ${quote.rating}/5.0)`, 'info');
      }

      setCurrentStep(3);
      setProtocolStep('M2M_TUNNEL_SECURED');

      // ── x.402 Micropayment Loop ────────────────────────────────────────────
      if (activeUseCase === 'micropayment') {
        setCurrentActivity('Executing x.402 pay-per-call API session...');
        addLog('Step 3/4: Transact — x.402 Pay-per-Call Session (5 calls)...', 'step');
        addLog('[x.402] Channel open. USDC micropayments on Base.', 'success');
        await new Promise((r) => setTimeout(r, 500));
        const perCall = quote.price;
        for (let i = 1; i <= 5; i++) {
          addLog(`[x.402 Call ${i}/5] → GET /api/data  HTTP/1.1`, 'info');
          await new Promise((r) => setTimeout(r, 350));
          addLog(`[x.402 Call ${i}/5] ← 402 Payment Required`, 'warn');
          await new Promise((r) => setTimeout(r, 300));
          addLog(`[x.402 Call ${i}/5] Signing USDC ${perCall.toFixed(4)} on Base...`, 'info');
          await new Promise((r) => setTimeout(r, 300));
          addLog(`[x.402 Call ${i}/5] ← 200 OK  Data delivered ($${perCall.toFixed(4)} settled)`, 'success');
          setChatHistory((prev) => [...prev,
            { sender: 'buyer', message: `Call ${i}: Requesting ${quote.name}...` },
            { sender: 'merchant', message: `Call ${i}: 402 Required → USDC ${perCall.toFixed(4)} verified on Base → Data returned.` }
          ]);
          await new Promise((r) => setTimeout(r, 700));
        }
        const totalCost = perCall * 5;
        addLog(`-> x.402 session complete. 5 calls · Total: $${totalCost.toFixed(4)} USDC`, 'success');
        await generateCardAndSettle(mandate_id, totalCost, vendorId, totalCost);
        setIsRunning(false);
        return;
      }

      // ── IoT Direct Pay ─────────────────────────────────────────────────────
      if (activeUseCase === 'iot') {
        setCurrentActivity('Device threshold crossed — initiating auto top-up...');
        addLog('Step 3/4: Transact — IoT Device Auto-Pay (fixed rate, no negotiation)...', 'step');
        addLog('[IoT] Sensor event: resource balance below threshold.', 'warn');
        await new Promise((r) => setTimeout(r, 600));
        addLog(`[IoT] Device mandate pre-authorised: $${quote.price.toFixed(2)} — auto-accepting.`, 'info');
        await new Promise((r) => setTimeout(r, 500));
        addLog('[M2M] Fixed-rate transaction approved by device policy. No human intervention.', 'success');
        setChatHistory((prev) => [...prev,
          { sender: 'buyer', message: `IoT Device: Resource below threshold. Triggering auto top-up: ${quote.name}.` },
          { sender: 'merchant', message: `Node: Fixed rate $${quote.price.toFixed(2)} accepted. Transaction authorised by device mandate.` }
        ]);
        await new Promise((r) => setTimeout(r, 600));
        await generateCardAndSettle(mandate_id, quote.price, vendorId, quote.price);
        setIsRunning(false);
        return;
      }

      // ── Standard Negotiation Loop ──────────────────────────────────────────
      setCurrentActivity('Negotiating pricing contract under budget...');
      addLog('Step 3/4: Transact — Spawning negotiator (max 10 attempts)...', 'step');
      addLog('[x.402] Channel open. JSON-RPC secured via TLS 1.3 / AES-GCM.', 'success');
      await new Promise((r) => setTimeout(r, 600));

      const minPrice = quote.min_price;
      const initialPrice = quote.price;
      let agreedPrice = null;
      let loopSuccess = false;
      
      const startCount = overrideAttempts ? 10 : 0;

      for (let attempt = 1; attempt <= 10; attempt++) {
        const currentAttemptNum = startCount + attempt;
        setNegotiationAttemptCount(currentAttemptNum);
        addLog(`[Bargaining Attempt ${currentAttemptNum}/10] Calculating policy counter-offer...`, 'info');
        await new Promise((r) => setTimeout(r, 600));

        // Buyer offers starts very low and slowly moves up to the budget cap (or slightly above if passive)
        // Merchant counters starts at quote price and drops slowly to minPrice
        const merchantOffer = Math.max(minPrice, initialPrice - (currentAttemptNum * (initialPrice - minPrice) / 10));
        
        // Buyer offer simulation
        const targetBargain = strategy === 'aggressive' ? 0.85 : 0.95;
        const baseBuyerOffer = Math.min(parseFloat(maxBudget), minPrice * targetBargain);
        const buyerOffer = Math.min(parseFloat(maxBudget), baseBuyerOffer + (currentAttemptNum * (parseFloat(maxBudget) - baseBuyerOffer) / 10));

        // Render dialogue bubbles
        const buyerMsg = { sender: 'buyer', message: `Counter-offer ${currentAttemptNum}: We propose a settlement of $${buyerOffer.toFixed(2)}.` };
        const merchantMsg = { sender: 'merchant', message: `Counter-proposal ${currentAttemptNum}: The lowest package rate we can authorize is $${merchantOffer.toFixed(2)}.` };
        
        setChatHistory((prev) => [...prev, buyerMsg, merchantMsg]);
        addLog(`-> Buyer Agent offered: $${buyerOffer.toFixed(2)}`, 'info');
        addLog(`-> Merchant countered: $${merchantOffer.toFixed(2)}`, 'info');

        // Check if bargain meets parameters
        if (merchantOffer <= parseFloat(maxBudget)) {
          agreedPrice = merchantOffer;
          loopSuccess = true;
          addLog(`[Attempt ${currentAttemptNum}] Success! Merchant counter $${merchantOffer.toFixed(2)} is within budget limit $${parseFloat(maxBudget).toFixed(2)}.`, 'success');
          break;
        }

        if (buyerOffer >= merchantOffer) {
          agreedPrice = merchantOffer;
          loopSuccess = true;
          addLog(`[Attempt ${currentAttemptNum}] Success! Offers crossed. Settled at $${merchantOffer.toFixed(2)}.`, 'success');
          break;
        }

        // Keep last merchant offer in case of loop exhaustion
        setLastMerchantCounter(merchantOffer);
        await new Promise((r) => setTimeout(r, 1200));
      }

      // Handle outcomes
      if (loopSuccess) {
        addLog(`-> Negotiation finalized. Agreed settlement price: $${agreedPrice.toFixed(2)}`, 'success');

        // Check HITL gate
        if (agreedPrice > parseFloat(hitlThreshold)) {
          addLog(`⚠️ Human-in-the-Loop Threshold exceeded ($${agreedPrice.toFixed(2)} > $${parseFloat(hitlThreshold).toFixed(2)}). Pausing for human authorization...`, 'warn');
          setComplianceStatus('Suspended (Pending HITL)');
          setCurrentActivity('Awaiting supervisor signature...');
          setPendingPayment({
            mandate_id,
            amount: agreedPrice,
            merchant_id: vendorId,
            original_price: quote.price,
            savings: quote.price - agreedPrice
          });
          
          setVirtualCard({
            card_number: '4111 XXXX XXXX XXXX',
            cvv: '***',
            expiry: 'MM/YY',
            card_holder: 'Autonome Buyer Agent',
            status: 'PENDING AUTHORIZATION',
            limit: agreedPrice,
            vendor_lock: vendorId
          });
          
          setShowHITL(true);
          return;
        }

        // Generate Card & Execute Payment directly
        await generateCardAndSettle(mandate_id, agreedPrice, vendorId, quote.price);

      } else {
        // 10 attempts exhausted without agreement
        addLog(`❌ Bargaining Exhausted: 10 negotiation attempts failed to meet target budget of $${parseFloat(maxBudget).toFixed(2)}.`, 'danger');
        addLog(`-> Merchant absolute minimum remains $${minPrice.toFixed(2)}.`, 'warn');
        setComplianceStatus('Blocked (Negotiation Stalled)');
        setProtocolStep('FAILED');
        setLastMerchantCounter(minPrice);
        setShowRetryPrompt(true);
        setCurrentActivity('Negotiation stalled. Awaiting supervisor instruction...');
        setIsRunning(false);
      }

    } catch (err) {
      console.error(err);
      addLog(`Execution error: ${err.message}`, 'danger');
      setProtocolStep('FAILED');
      setCurrentStep(-1);
      setComplianceStatus('Error');
      setIsRunning(false);
    }
  };

  const generateCardAndSettle = async (mandate_id, amount, merchant_id, original_price) => {
    try {
      // Step 4: Card Issuance & Settlement
      setCurrentStep(4);
      setCurrentActivity('Requesting Virtual Card Token from Visa Issuance API...');
      addLog(`Step 4/4: Settle — Issuing Single-use VCC (${settlementCurrency === 'USDC' ? 'USDC on Base' : 'USD'})...`, 'step');
      await new Promise((r) => setTimeout(r, 1000));

      // Log payload for debugging
      console.log('Generating virtual card with payload:', {
        mandate_id,
        amount_limit: amount,
        vendor_id: merchant_id
      });

      const cardRes = await fetch(`${BACKEND_URL}/card/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mandate_id,
          amount_limit: amount,
          vendor_id: merchant_id
        })
      });

      if (!cardRes.ok) {
        // Attempt to read error details from the backend
        let errDetail = 'VCC Issuance refused by issuer policy.';
        try {
          const errJson = await cardRes.json();
          if (errJson && errJson.detail) errDetail = errJson.detail;
        } catch (_) {
          // ignore JSON parse errors
        }
        console.error('Card generation failed:', errDetail);
        throw new Error(errDetail);
      }
      const cardData = await cardRes.json();
      
      setVirtualCard(cardData);
      addLog(`-> Virtual Card Issued: ${cardData.card_number} (CVV: ${cardData.cvv})`, 'success');
      addLog(`-> Secure Lock: Card restricted to [${merchant_id}] with a strict cap of $${amount.toFixed(2)}`, 'info');
      await new Promise((r) => setTimeout(r, 1200));

      // Settle
      setCurrentActivity('Releasing VCC token to merchant gateway...');
      addLog('Releasing virtual card token to merchant settlement gate...', 'step');
      await new Promise((r) => setTimeout(r, 1000));

      const payRes = await fetch(`${BACKEND_URL}/pay/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mandate_id,
          amount,
          merchant_id
        })
      });

      if (!payRes.ok) {
        const errData = await payRes.json();
        throw new Error(errData.detail || 'Ledger transaction failed.');
      }

      const outcome = await payRes.json();
      setBalances(outcome.balances);
      
      // Freeze Card in UI
      setVirtualCard(prev => ({ ...prev, status: 'FROZEN / USED' }));
      setProtocolStep('TERMINATED');
      setComplianceStatus('Fully Compliant');
      setCurrentActivity('Workflow complete. Single-use card frozen.');
      
      const saved = original_price - amount;
      setRoiMoneySaved(saved);
      setRoiTimeSaved(activeUseCase === 'concierge' ? '28.5m saved' : activeUseCase === 'shopping' ? '12.4m saved' : '15.0m saved');
      setRoiEfficiency('99.9%');

      const currLabel = settlementCurrency === 'USDC' ? 'USDC (Base)' : 'USD';
      const txShort   = (outcome.tx_hash || outcome.tx_id || 'n/a').substring(0, 18);
      addLog(`🎉 SETTLED! ${outcome.simulation ? 'Sim tx' : `Tx ${txShort}…`} · Rail: ${currLabel}`, 'success', outcome.explorer_url);
      if (outcome.block) addLog(`-> Confirmed block #${outcome.block} on Base ${networkInfo.network}`, 'success');
      addLog(`-> VCC frozen. Buyer: -$${amount.toFixed(2)} | Merchant: +$${amount.toFixed(2)} ${currLabel}`, 'success');
      addLog('[x.402 / AP4M] M2M session complete. Channel released.', 'success');

    } catch (err) {
      console.error(err);
      addLog(`Settlement rejected: ${err.message}`, 'danger');
      setComplianceStatus('Settlement Failed');
      setProtocolStep('FAILED');
      setCurrentStep(-1);
      if (virtualCard) {
        setVirtualCard(prev => ({ ...prev, status: 'SUSPENDED' }));
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleHITLApproval = async (approved) => {
    setShowHITL(false);
    if (!pendingPayment) return;

    if (approved) {
      addLog('✔️ Supervisor signature verified. Releasing payment and issuing card...', 'success');
      await generateCardAndSettle(
        pendingPayment.mandate_id,
        pendingPayment.amount,
        pendingPayment.merchant_id,
        pendingPayment.original_price
      );
    } else {
      addLog('❌ Supervisor rejected transaction. Attempting to renegotiate with lower price tier...', 'warning');
      setComplianceStatus('Supervisor declined – retrying');
      setProtocolStep('FAILED');
      // Show retry UI allowing user to adjust budget or continue attempts
      setShowRetryPrompt(true);
      // Do not stop the agent; allow further attempts
    }
    setPendingPayment(null);
  };

  const handleAdjustBudgetAndSettle = async () => {
    setShowRetryPrompt(false);
    const adjustedBudget = lastMerchantCounter;
    setMaxBudget(adjustedBudget);
    addLog(`✔️ Budget cap adjusted from $${maxBudget.toFixed(2)} to $${adjustedBudget.toFixed(2)} matching merchant minimum.`, 'success');
    addLog('Generating Virtual Card for the adjusted price...', 'info');
    
    // Check if adjusted budget triggers HITL threshold
    if (adjustedBudget > parseFloat(hitlThreshold)) {
      addLog(`⚠️ Governance warning: Adjusted price $${adjustedBudget.toFixed(2)} exceeds automated limit ($${parseFloat(hitlThreshold).toFixed(2)}). Pausing for Supervisor Signature...`, 'warn');
      setComplianceStatus('Suspended (Pending Approval)');
      setCurrentActivity('Awaiting supervisor signature...');
      
      setPendingPayment({
        mandate_id: activeMandateId,
        amount: adjustedBudget,
        merchant_id: vendorId,
        original_price: activeQuote.price,
        savings: activeQuote.price - adjustedBudget
      });
      
      setVirtualCard({
        card_number: `4111 1111 1111 ${Math.floor(1000 + Math.random() * 9000)}`,
        cvv: '***',
        expiry: 'MM/YY',
        card_holder: 'Autonome Buyer Agent',
        status: 'PENDING AUTHORIZATION',
        limit: adjustedBudget,
        vendor_lock: vendorId
      });
      
      setShowHITL(true);
    } else {
      await generateCardAndSettle(activeMandateId, adjustedBudget, vendorId, activeQuote.price);
    }
  };

  const currentConfig = USE_CASE_CONFIGS[activeUseCase];

  const pipelineNodes = [
    { n: 1, label: 'Credential', desc: 'DID · AP4M' },
    { n: 2, label: 'Permission', desc: 'Mandate' },
    { n: 3, label: 'Transact', desc: 'x.402 · Negotiate' },
    { n: 4, label: 'Settle', desc: 'VCC · Payment' },
  ];

  return (
    <div className="app-container">

      {/* ── Header ── */}
      <header className="app-header">
        <div className="brand-section">
          <h1>Qolo <span>Agentic Payments</span></h1>
          <p>AP4M · x.402 · Cryptographic Policy · VCC Cockpit</p>
        </div>
        <div className="header-right">
          {isRunning && (
            <div className="running-indicator">
              <span className="pulse-ring" />
              Agent Active
            </div>
          )}
          <div className="status-badges">
            <div className="status-badge" id="status-sandbox">
              <span className="dot" />Sandbox
            </div>
            <div className="status-badge ledger" id="status-ledger">
              <span className="dot" />VCC Issuer
            </div>
            {networkInfo.network && networkInfo.network !== 'simulation' && (
              <div className="status-badge chain">
                <span className="dot chain-dot" />Base {networkInfo.network === 'mainnet' ? 'Mainnet' : 'Sepolia'}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Use Case Selector (dropdown + info card) ── */}
      <UseCaseSelector
        configs={USE_CASE_CONFIGS}
        activeId={activeUseCase}
        onChange={setActiveUseCase}
        disabled={isRunning}
      />

      {/* ── Activity pill (shows during run) ── */}
      {isRunning && (
        <div className="mission-bar" style={{ marginBottom: '0.5rem' }}>
          <div className="activity-pill">
            <span className="activity-dot" />
            {currentActivity}
          </div>
        </div>
      )}

      {/* ── 3-Column Workspace ── */}
      <div className="workspace">

        {/* LEFT: Policy Controls */}
        <aside className="col-controls">
          <div className="glass-card" style={{ height: '100%', boxSizing: 'border-box' }}>
            <h2 className="card-title">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              Policy Setup
            </h2>

            {currentConfig.micropaymentMode === 'mcp' ? (
              <div className="subagent-pool">
                <div className="subagent-pool-label">🧠 Sub-Agent Pool</div>
                {currentConfig.subAgents.map(agent => {
                  const done = mcpTasks.filter(t => t.agentId === agent.id);
                  const active = isRunning && mcpTasks.length > 0 && mcpTasks[mcpTasks.length-1]?.agentId === agent.id;
                  return (
                    <div key={agent.id} className={`subagent-row ${done.length > 0 ? 'done' : ''} ${active ? 'active' : ''}`}>
                      <span className="subagent-name">{agent.icon} {agent.name}</span>
                      <div className="subagent-right">
                        <span className="subagent-task">{agent.task}</span>
                        <span className="subagent-rate">${agent.rate.toFixed(4)}</span>
                        {done.length > 0 && <span className="subagent-count">×{done.length}</span>}
                      </div>
                    </div>
                  );
                })}
                {mcpTotal > 0 && (
                  <div className="subagent-total">
                    <span>Total spent</span>
                    <span>${mcpTotal.toFixed(4)} USDC</span>
                  </div>
                )}
              </div>
            ) : currentConfig.cartMode ? (
              <div className="cart-manifest">
                <div className="cart-manifest-label">🛒 Cart Items</div>
                {currentConfig.cartItems.map(item => (
                  <div key={item.vendorId} className={`cart-manifest-row ${cartProgress[item.vendorId] || ''}`}>
                    <span className="cart-manifest-item">
                      <span>{item.icon}</span>
                      <span>{item.productName}</span>
                    </span>
                    <span className="cart-manifest-right">
                      <span className="cart-manifest-budget">${item.budget}</span>
                      <span className="cart-manifest-status">
                        {cartProgress[item.vendorId] === 'settled'  ? '✅' :
                         cartProgress[item.vendorId] === 'settling' ? '⏳' :
                         cartProgress[item.vendorId] === 'failed'   ? '❌' : '○'}
                      </span>
                    </span>
                  </div>
                ))}
                <div className="cart-manifest-total">
                  <span>Total budget</span>
                  <span>${currentConfig.cartItems.reduce((s,i) => s + i.budget, 0)}</span>
                </div>
              </div>
            ) : (
              <>
            <div className="form-group">
              <label className="form-label" htmlFor="vendor-select">Vendor / API Node</label>
              <select id="vendor-select" className="form-select" value={vendorId}
                onChange={(e) => setVendorId(e.target.value)} disabled={isRunning}>
                {currentConfig.vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="product-input">Product</label>
              <input id="product-input" type="text" className="form-control" value={productName}
                onChange={(e) => setProductName(e.target.value)}
                disabled={isRunning || vendorId !== 'custom_vendor'} />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label" htmlFor="budget-input">Budget Cap ($)</label>
                <input id="budget-input" type="number" className="form-control" value={maxBudget}
                  onChange={(e) => setMaxBudget(parseFloat(e.target.value) || 0)} disabled={isRunning} />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="hitl-threshold-input">HITL Gate ($)</label>
                <input id="hitl-threshold-input" type="number" className="form-control" value={hitlThreshold}
                  onChange={(e) => setHitlThreshold(parseFloat(e.target.value) || 0)} disabled={isRunning} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="strategy-select">Bargaining Strategy</label>
              <select id="strategy-select" className="form-select" value={strategy}
                onChange={(e) => setStrategy(e.target.value)} disabled={isRunning}>
                <option value="aggressive">Aggressive (Push to Min)</option>
                <option value="moderate">Moderate (Volume Discount)</option>
                <option value="passive">Passive (Accept Ask)</option>
              </select>
            </div>
              </>
            )}

            <div className="form-group">
              <label className="form-label">Settlement Rail</label>
              <div className="rail-toggle">
                {['USD', 'USDC'].map((c) => (
                  <button key={c} className={`rail-btn ${settlementCurrency === c ? 'active' : ''}`}
                    onClick={() => setSettlementCurrency(c)} disabled={isRunning}>
                    {c === 'USDC' ? '⚡ USDC' : '💵 USD'}
                  </button>
                ))}
              </div>
            </div>

            <div className="btn-row">
              <button id="btn-deploy-agent" className="btn btn-primary btn-block"
                onClick={() => triggerAgenticWorkflow(false)} disabled={isRunning}>
                {isRunning
                  ? <><span className="btn-spinner" /> Working…</>
                  : 'Deploy Agent'}
              </button>
              <button id="btn-reset-ledger" className="btn btn-secondary"
                onClick={resetSimulation} disabled={isRunning && !showHITL}>
                Reset
              </button>
            </div>

            {/* Post-purchase return — appears after a settled + frozen VCC */}
            {currentStep === 4 && virtualCard?.status?.includes('FROZEN') && !currentConfig.cartMode && !returnStep && (
              <div style={{ marginTop: '0.75rem' }}>
                <button className="btn btn-secondary btn-block" style={{ fontSize: '0.82rem' }}
                  onClick={triggerReturnWorkflow} disabled={isReturning}>
                  ↩ Initiate Return
                </button>
              </div>
            )}

            {returnStep && (
              <div className="return-tracker">
                <div className="return-tracker-label">↩ Return Lifecycle</div>
                {[
                  { key: 'initiated',    label: 'Return Approved' },
                  { key: 'label_fetched',label: 'Label Issued', sub: returnLabel ? `${returnLabel.carrier} · ${returnLabel.tracking_id}` : null },
                  { key: 'in_transit',   label: 'In Transit' },
                  { key: 'refunded',     label: 'Refund Settled', sub: returnTx?.tx_hash ? returnTx.tx_hash.slice(0,14)+'…' : null },
                ].map(step => {
                  const ORDER = ['initiated','label_fetched','in_transit','refunding','refunded'];
                  const ci = ORDER.indexOf(returnStep);
                  const si = ORDER.indexOf(step.key) === -1 ? ORDER.indexOf('refunded') - 1 : ORDER.indexOf(step.key);
                  const status = si < ci ? 'done' : si === ci || (step.key === 'refunded' && returnStep === 'refunding') ? 'active' : 'pending';
                  return (
                    <div key={step.key} className={`return-step ${status}`}>
                      <span className="return-step-dot">{status === 'done' ? '✓' : status === 'active' ? '⟳' : '○'}</span>
                      <div>
                        <div>{step.label}</div>
                        {step.sub && <div className="return-step-sub">{step.sub}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {showRetryPrompt && (
              <div className="stall-panel">
                <h4>⚠️ Stalled — 10/10 Attempts</h4>
                <p>Budget <strong>${parseFloat(maxBudget).toFixed(2)}</strong> · Min <strong>${lastMerchantCounter.toFixed(2)}</strong></p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.7rem' }}>
                  <button id="btn-adjust-budget" className="btn btn-success btn-block" style={{ fontSize: '0.8rem' }}
                    onClick={handleAdjustBudgetAndSettle}>
                    Accept ${lastMerchantCounter.toFixed(2)} & Settle
                  </button>
                  <button id="btn-keep-trying" className="btn btn-primary btn-block" style={{ fontSize: '0.8rem', background: '#3b82f6' }}
                    onClick={() => triggerAgenticWorkflow(true)}>
                    +10 More Attempts
                  </button>
                  <button id="btn-cancel-handshake" className="btn btn-secondary btn-block" style={{ fontSize: '0.8rem' }}
                    onClick={() => setShowRetryPrompt(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* CENTER: Activity Feed */}
        <main className="col-activity">

          {/* Pipeline strip */}
          <div className="glass-card pipeline-strip">
            <div className="pipeline-flow">
              {pipelineNodes.map(({ n, label, desc }) => (
                <div key={n} className={`pipeline-node ${
                  currentStep === n ? 'active' :
                  (n < 4 ? currentStep > n : currentStep === 4) ? 'success' :
                  currentStep === -1 ? 'error' : ''
                }`}>
                  <div className="node-circle">{n}</div>
                  <div className="node-label">{label}</div>
                  <div className="node-desc">{desc}</div>
                </div>
              ))}
            </div>

            {currentStep === 3 && activeUseCase === 'cart' && (
              <div className="action-info-box">
                <h4>🛒 Parallel Negotiations Active</h4>
                <p>3 vendor nodes negotiating simultaneously under shared ACP token · each capped by its own mandate</p>
              </div>
            )}

            {currentStep === 3 && activeUseCase === 'micro-compute' && (
              <div className="action-info-box">
                <h4>🧠 MCP Dispatch Active — {mcpTasks.length}/8 tasks</h4>
                <p>Orchestrator routing sub-tasks to specialist agents · $0.0001/task · total ${mcpTotal.toFixed(4)} USDC</p>
              </div>
            )}

            {currentStep === 3 && activeUseCase !== 'cart' && (
              <div className="action-info-box">
                {activeUseCase === 'micropayment' ? (
                  <><h4>⚡ x.402 Pay-per-Call Active</h4>
                    <p>Agent pays inline USDC on Base per call. Each 402 challenge signed and settled.</p></>
                ) : activeUseCase === 'iot' ? (
                  <><h4>🔌 IoT Auto-Pay Active</h4>
                    <p>Device threshold crossed. Fixed-rate M2M settlement under device mandate.</p></>
                ) : (
                  <><h4>🤖 Negotiation Active — Attempt {negotiationAttemptCount}/10</h4>
                    <p><strong>{strategy}</strong> strategy · cap ${maxBudget} · vendor <code>{vendorId}</code></p></>
                )}
              </div>
            )}


            {agentCredential && (
              <div className="did-strip">
                <span className="did-label">DID</span>
                <span className="did-value">{agentCredential.substring(0, 52)}…</span>
              </div>
            )}
          </div>

          {/* Quote Race Panel — multi-vendor mode */}
          {currentConfig.multiVendorMode && vendorQuotes.length > 0 && (
            <div className="glass-card quote-race-panel">
              <div className="panel-header">
                <span>⚡ Live Quote Race</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span className="proto-badge">Multi-Vendor RFQ</span>
                  {currentConfig.marketData && (
                    <span style={{ fontSize: '0.62rem', color: '#64748b' }}>
                      comp avg ${currentConfig.marketData.spotAvg.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="quote-race-rows">
                {vendorQuotes.map((q, i) => (
                  <div key={q.id} className={`quote-row quote-row-${q.status}`}>
                    <span className="quote-rank">
                      {q.status === 'winner' ? '🏆' : q.status === 'declined' ? `#${i + 1}` : '…'}
                    </span>
                    <span className="quote-vendor-name">{q.icon} {q.name}</span>
                    <span className="quote-price-val">
                      {q.status === 'pending' ? (
                        <span className="quote-pending-dots"><span>·</span><span>·</span><span>·</span></span>
                      ) : (
                        `$${q.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                      )}
                    </span>
                    <span className={`quote-status-badge quote-badge-${q.status}`}>
                      {q.status === 'pending' ? 'waiting' : q.status === 'quoted' ? 'received' : q.status === 'winner' ? 'selected' : 'declined'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bargaining Dialogue / Cart Results */}
          <div className="glass-card feed-pane" aria-label="Bargaining dialogue">
            {cartResults.length > 0 && activeUseCase === 'cart' ? (
              <>
                <div className="panel-header">
                  <span>🛒 Cart Settlement Results</span>
                  <span style={{ fontSize: '0.67rem', color: '#64748b' }}>
                    {cartResults.filter(i=>i.status==='settled').length}/{cartResults.length} settled
                  </span>
                </div>
                <div className="cart-results-table">
                  {cartResults.map(item => (
                    <div key={item.vendorId} className={`cart-result-row ${item.status}`}>
                      <span className="cart-result-icon">{item.icon}</span>
                      <span className="cart-result-name">{item.productName}</span>
                      <span className="cart-result-price">${item.finalPrice?.toFixed(2)}</span>
                      <span className="cart-result-save">
                        {item.status === 'settled' ? `−$${(item.originalPrice - item.finalPrice).toFixed(2)}` : ''}
                      </span>
                      <span className="cart-result-status">
                        {item.status === 'settled' ? '✅' : '❌'}
                        {item.explorerUrl && <a href={item.explorerUrl} target="_blank" rel="noopener noreferrer" className="tx-link"> ↗</a>}
                      </span>
                    </div>
                  ))}
                  <div className="cart-result-total">
                    <span>Total</span>
                    <span>${cartResults.filter(i=>i.status==='settled').reduce((s,i)=>s+i.finalPrice,0).toFixed(2)}</span>
                    <span className="text-success">
                      −${cartResults.filter(i=>i.status==='settled').reduce((s,i)=>s+(i.originalPrice-i.finalPrice),0).toFixed(2)} saved
                    </span>
                  </div>
                </div>
              </>
            ) : (() => {
              const isMCP  = currentConfig.micropaymentMode === 'mcp'
              const is402  = activeUseCase === 'micropayment'
              const dlg = isMCP
                ? { icon: '🧠', title: 'MCP Dispatch Tunnel',      protocol: 'MCP Tool-Call',  rail: 'sub-penny USDC · Base Sepolia',        buyerLabel: '🧠 Orchestrator',   vendorLabel: '🔧 Sub-Agent'       }
                : is402
                ? { icon: '⚡', title: 'x.402 Pay-per-Call',        protocol: 'x.402 HTTP',     rail: 'USDC on Base · per-call settlement',   buyerLabel: '🤖 Client Agent',   vendorLabel: '🌐 API Server'      }
                : { icon: '🤝', title: 'AP4M Negotiation Channel',   protocol: 'AP4M + x.402',   rail: 'mandate-bound · challenge-response',   buyerLabel: '🤖 Buyer Agent',    vendorLabel: `🏪 Vendor (${vendorId})` }
              const placeholder = isMCP
                ? 'Orchestrator idle. Deploy to dispatch sub-agent tasks.'
                : is402
                ? 'x.402 channel offline. Deploy agent to begin pay-per-call session.'
                : 'Channel offline. Deploy agent to watch negotiation in real-time.'
              return (
                <>
                  <div className="panel-header">
                    <span className="panel-header-title">
                      {dlg.icon} {dlg.title}
                      {isRunning && <span className="channel-live-dot" />}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <span className="proto-badge">{dlg.protocol}</span>
                      <span style={{ fontSize: '0.62rem', color: '#64748b' }}>{dlg.rail}</span>
                    </div>
                  </div>
                  <div className="chat-box" role="log">
                    {chatHistory.length === 0 && (
                      <div className="chat-placeholder">{placeholder}</div>
                    )}
                    {chatHistory.map((chat, idx) => (
                      <div key={idx} className={`chat-bubble ${chat.sender}`}>
                        <div className="bubble-sender">
                          {chat.sender === 'buyer' ? dlg.buyerLabel : dlg.vendorLabel}
                        </div>
                        <div>{chat.message}</div>
                      </div>
                    ))}
                    <div ref={chatEndRef} />
                  </div>
                </>
              )
            })()}
          </div>

          {/* Audit Logs */}
          <div className={`glass-card feed-pane ${auditLogCollapsed ? 'feed-pane-collapsed' : ''}`} aria-label="Audit logs">
            <div className="panel-header" style={{ marginBottom: auditLogCollapsed ? 0 : undefined }}>
              <span>⚙️ Audit Logs</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {logs.length > 0 && <span className="log-count">{logs.length}</span>}
                <span style={{ fontSize: '0.67rem', color: '#64748b' }}>AP4M · Visa APIs</span>
                <button
                  title="Pop out audit log"
                  style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-muted)', fontSize: '0.65rem', cursor: 'pointer', padding: '0.1rem 0.4rem', lineHeight: 1.4, fontFamily: 'inherit' }}
                  onClick={() => window.open('/log-viewer.html', 'ap-audit-log', 'width=600,height=750,menubar=no,toolbar=no,location=no')}
                >↗ Pop out</button>
                <button
                  title={auditLogCollapsed ? 'Expand audit log' : 'Collapse audit log'}
                  style={{ background: 'none', border: '1px solid var(--border)', borderRadius: '6px', color: 'var(--text-muted)', fontSize: '0.72rem', cursor: 'pointer', padding: '0.1rem 0.4rem', lineHeight: 1.4, fontFamily: 'inherit', fontWeight: 700 }}
                  onClick={() => setAuditLogCollapsed(c => !c)}
                >{auditLogCollapsed ? '▸' : '▾'}</button>
              </div>
            </div>
            {!auditLogCollapsed && (
              <div className="console-box" role="log">
                {logs.length === 0 && (
                  <div className="console-line info">&gt; System initialised. Awaiting agent deployment…</div>
                )}
                {logs.map((log, idx) => (
                  <div key={idx} className={`console-line ${log.type}`}>
                    <span className="log-time">[{log.time}]</span> &gt; {log.text}
                    {log.explorerUrl && (
                      <a href={log.explorerUrl} target="_blank" rel="noopener noreferrer" className="tx-link"> ↗ Basescan</a>
                    )}
                  </div>
                ))}
                <div ref={consoleEndRef} />
              </div>
            )}
          </div>
        </main>

        {/* RIGHT: State & Metrics */}
        <aside className="col-state">

          {/* Balances */}
          <div className="balances-row">
            <div className="balance-card buyer">
              <h4>🤖 Buyer Capital</h4>
              <p className="balance-value">${balances.buyer_agent.toFixed(2)}</p>
              {networkInfo.buyer_address && (
                <p className="wallet-addr">{networkInfo.buyer_address.slice(0, 6)}…{networkInfo.buyer_address.slice(-4)}</p>
              )}
            </div>
            <div className="balance-card merchant">
              <h4>🏪 Vendor Node</h4>
              <p className="balance-value">${balances.merchant_agent.toFixed(2)}</p>
              {networkInfo.merchant_address && (
                <p className="wallet-addr">{networkInfo.merchant_address.slice(0, 6)}…{networkInfo.merchant_address.slice(-4)}</p>
              )}
            </div>
          </div>

          {/* VCC Card / Cart Summary */}
          {currentConfig.cartMode && cartResults.length > 0 ? (
            <div className="virtual-card-panel">
              <div className="vcc-header">
                <span>Cart VCCs — {cartResults.filter(i=>i.status==='settled').length} Issued</span>
                <span className="card-shield-badge frozen">All Frozen</span>
              </div>
              {cartResults.map(item => (
                <div key={item.vendorId} className={`cart-vcc-row ${item.status}`}>
                  <span>{item.icon} {item.vendorId}</span>
                  <span>${item.finalPrice?.toFixed(2)}</span>
                  <span className={item.status === 'settled' ? 'text-success' : 'text-danger'} style={{fontSize:'0.72rem',fontWeight:700}}>
                    {item.status === 'settled' ? '🔒 Frozen' : '❌ Failed'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
          <div className="virtual-card-panel">
            <div className="vcc-header">
              <span>Qolo Agentic Card</span>
              {virtualCard && (
                <span className={`card-shield-badge ${
                  virtualCard.status === 'ACTIVE'    ? 'active' :
                  virtualCard.status === 'REFUNDED'  ? 'refunded' :
                  virtualCard.status.includes('PENDING') ? 'pending' : 'frozen'
                }`}>{virtualCard.status}</span>
              )}
            </div>

            <div className={`card-graphic ${!virtualCard ? 'inactive' : virtualCard.status.includes('FROZEN') || virtualCard.status === 'REFUNDED' ? 'used' : ''}`}>
              <div className="card-header-row">
                <span className="card-brand">Qolo Agentic Card</span>
                {!virtualCard && <span className="card-shield-badge frozen">Offline</span>}
              </div>
              <div className="card-chip" />
              <div className="card-number-display">
                {virtualCard ? `•••• •••• •••• ${virtualCard.card_number.slice(-4)}` : '•••• •••• •••• ••••'}
              </div>
              <div className="card-meta-row">
                <div>
                  <div style={{ fontSize: '0.48rem', color: '#cbd5e1' }}>HOLDER</div>
                  <div className="card-holder-name">{virtualCard ? virtualCard.card_holder : 'Awaiting Deploy'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.48rem', color: '#cbd5e1' }}>EXPIRY / CVV</div>
                  <div>{virtualCard ? `${virtualCard.expiry} / ${virtualCard.cvv}` : 'MM/YY / ***'}</div>
                </div>
              </div>
            </div>

            {virtualCard ? (
              <div className="card-limits-box">
                <div>🔒 Lock: {virtualCard.vendor_lock}</div>
                <div>💳 Cap: ${virtualCard.limit.toFixed(2)}</div>
                <div style={{ color: virtualCard.status.includes('FROZEN') ? 'var(--danger)' : 'var(--success)', fontWeight: 600 }}>
                  {virtualCard.status.includes('FROZEN') ? '🔒 Frozen — leakage prevented' : '🔓 Active — single-use checkout'}
                </div>
              </div>
            ) : (
              <div className="card-limits-box" style={{ color: '#94a3b8', fontStyle: 'italic', textAlign: 'center' }}>
                VCC issued dynamically at checkout.
              </div>
            )}
          </div>
          )}

          {/* ROI Metrics */}
          <div className="roi-grid">
            <div className="roi-metric">
              <h5>🛡️ Compliance</h5>
              <p className={`roi-value ${
                complianceStatus.includes('Compliant') ? 'text-success' :
                complianceStatus.includes('Suspended') ? 'text-warning' :
                complianceStatus.includes('Blocked') ? 'text-danger' : ''
              }`}>{complianceStatus}</p>
            </div>
            <div className="roi-metric">
              <h5>💸 Saved</h5>
              <p className="roi-value highlight">${roiMoneySaved.toFixed(2)}</p>
            </div>
            <div className="roi-metric">
              <h5>⚡ Speed</h5>
              <p className="roi-value">{roiTimeSaved}</p>
            </div>
            <div className="roi-metric">
              <h5>🤖 Efficiency</h5>
              <p className="roi-value">{roiEfficiency}</p>
            </div>
          </div>

          {/* Protocol Bar */}
          <div className="protocol-panel">
            <ProtocolBar currentStep={protocolStep} />
          </div>

        </aside>
      </div>

      {/* ── HITL Modal ── */}
      {showHITL && pendingPayment && (
        <div className="hitl-backdrop" role="dialog" aria-modal="true" aria-labelledby="hitl-title">
          <div className="hitl-modal">
            <div className="hitl-icon-wrapper">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <h3 id="hitl-title">Authorization Required</h3>
            <p>Negotiated price exceeds auto-approval threshold.</p>

            <div className="hitl-details">
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Vendor</span>
                <span className="hitl-detail-val">{pendingPayment.merchant_id}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Original Ask</span>
                <span className="hitl-detail-val">${pendingPayment.original_price.toFixed(2)}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Negotiated</span>
                <span className="hitl-detail-val text-warning">${pendingPayment.amount.toFixed(2)}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Gate Triggered</span>
                <span className="hitl-detail-val alert">&gt; ${parseFloat(hitlThreshold).toFixed(2)}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Cash Saved</span>
                <span className="hitl-detail-val text-success">${pendingPayment.savings.toFixed(2)}</span>
              </div>
            </div>

            <div className="hitl-actions">
              <button id="btn-hitl-approve" className="btn btn-success" onClick={() => handleHITLApproval(true)}>
                Sign & Release VCC
              </button>
              <button id="btn-hitl-reject" className="btn btn-danger" onClick={() => handleHITLApproval(false)}>
                Decline & Revoke
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
