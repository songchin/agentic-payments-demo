import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ProtocolBar from './components/ProtocolBar';
import UseCaseSelector from './components/UseCaseSelector';

const BACKEND_URL = `http://${window.location.hostname}:3001`;

const USE_CASE_CONFIGS = {

  // ── Consumer ─────────────────────────────────────────────────────────────────
  concert: {
    id: 'concert', icon: '🎟️', title: 'Concert & Event Tickets',
    tags: ['Consumer', 'Time-sensitive', 'A2A'],
    desc: 'Fan agent monitors multiple ticket platform nodes simultaneously, auto-buys at first compliant price, and blocks scalper listings via mandate.',
    why: 'StubHub processes $5B/yr in resale tickets where prices spike 300%+ within seconds of drop. A fan\'s AI agent monitors multiple platform nodes simultaneously, auto-buys at first compliant price, and enforces a face-value-relative cap — no refresh-camping required.',
    realWorld: 'Coldplay MSG show drops. Fan agent monitors Ticketmaster, StubHub, and SeatGeek nodes in parallel. Face value $85. Mandate: $150 max, aggressive strategy. Grabs first seat under $120 before secondary market spikes. HITL fires if any node quotes above $110 (130% of face).',
    agentFlow: [
      '🤖 Fan Agent → [x.402 live watch] → 🏪 Ticketmaster / StubHub / SeatGeek',
      '🏪 Nodes → [real-time price feed] → 🤖 Fan Agent',
      '🔐 USDC mandate: $150 cap · aggressive strategy',
      '🤖 Grabs first listing under cap before scalper bots',
      '💳 Single-use VCC locked to winning node',
      '👤 HITL gate if resale > 130% face value',
    ],
    stats: { settlementTime: '< 2s', humanTouchpoints: 1, saving: '~40% vs peak resale' },
    defaultVendor: 'ticketmaster_node',
    vendors: [
      { id: 'ticketmaster_node', name: 'Ticketmaster Node (Face: $85.00)' },
      { id: 'stubhub_node',      name: 'StubHub Reseller Node (Ask: $128.00)' },
      { id: 'seatgeek_node',     name: 'SeatGeek Marketplace (Ask: $115.00)' },
    ],
    defaultProduct: 'Coldplay — MSG Show (Floor Section)',
    defaultBudget: 150, defaultHitl: 110, defaultStrategy: 'aggressive',
  },

  luxury: {
    id: 'luxury', icon: '💎', title: 'Luxury Goods Marketplace',
    tags: ['Consumer', 'Escrow', 'Auth-gated'],
    desc: 'Collector agent verifies provenance hash before committing. VCC issued as escrow — locked to seller, frozen until authenticated delivery confirmed.',
    why: '$50B in luxury goods are counterfeited annually. AI buyer agent verifies provenance NFT hashes, seller DID credentials, and condition reports before committing any funds. Escrow VCC only activates on authenticated delivery — eliminating counterfeit risk and 14-day wire settlement delays.',
    realWorld: 'Collector agent searches Chrono24 and 1stDibs nodes for a Rolex Daytona. Each listing\'s provenance hash and dealer DID score verified before negotiating. VCC issued to winning node but held escrow — released only when courier agent confirms delivery and condition match.',
    agentFlow: [
      '🤖 Buyer Agent → [browse + provenance verify] → 🏪 Dealer Nodes',
      '🏪 Nodes → [provenance hash + DID credential] → 🤖 Agent verifies',
      '🔐 USDC.approve() escrow amount to mandate',
      '🤖 Bargaining loop — negotiates below ask',
      '💳 VCC issued (vendor-locked, escrow hold)',
      '👤 Owner HITL if negotiated price > threshold',
    ],
    stats: { settlementTime: 'Escrow hold', humanTouchpoints: 1, saving: '8-15% below ask' },
    defaultVendor: 'chrono24_node',
    vendors: [
      { id: 'chrono24_node',  name: 'Chrono24 Dealer Node (Ask: $9,200)' },
      { id: 'firstdibs_node', name: '1stDibs Certified Node (Ask: $8,800)' },
      { id: 'custom_vendor',  name: 'Private Seller Node' },
    ],
    defaultProduct: 'Rolex Daytona ref. 116500LN (Stainless)',
    defaultBudget: 8000, defaultHitl: 7000, defaultStrategy: 'moderate',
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
    tags: ['B2B', 'A2A', 'Cross-border'],
    desc: 'Manufacturer procurement agent negotiates with competing supplier nodes, auto-settles cheapest compliant bid via USDC mandate.',
    why: 'Global procurement cycles average 42 days and cost 3-5% of contract value in admin overhead. AI agents negotiate 24/7 across time zones, settle instantly via programmable USDC mandates — zero wire transfer delay, full on-chain audit trail.',
    realWorld: 'Semiconductor manufacturer\'s procurement AI bids across 3 supplier nodes (Taiwan, Korea, Mexico) for PCB components. $450 spend cap mandate, aggressive strategy. On-chain approve() enforces limit. CFO auto-notified if negotiated price > $400.',
    agentFlow: [
      '🤖 Procurement Agent → [x.402 RFQ] → 🏪 Supplier A / B / C',
      '🏪 Nodes → [quotes + min prices] → 🤖 Agent',
      '🔐 USDC.approve() locks mandate cap on-chain',
      '🤖 10-round bargaining loop → lowest compliant bid wins',
      '💸 transferFrom() settles USDC on Base',
      '👤 CFO HITL gate if price > threshold',
    ],
    stats: { settlementTime: '< 8s', humanTouchpoints: 1, saving: '12-18% vs initial ask' },
    defaultVendor: 'supplier_a',
    vendors: [
      { id: 'supplier_a', name: 'Supplier Node A — Taiwan (Ask: $490.00)' },
      { id: 'supplier_b', name: 'Supplier Node B — Korea (Ask: $470.00)' },
      { id: 'supplier_c', name: 'Supplier Node C — Mexico (Ask: $460.00)' },
    ],
    defaultProduct: 'PCB Components Batch (10,000 units)',
    defaultBudget: 450, defaultHitl: 400, defaultStrategy: 'aggressive',
  },

  'corporate-travel': {
    id: 'corporate-travel', icon: '✈️', title: 'Corporate Travel Management',
    tags: ['Corporate', 'B2B', 'Policy-governed'],
    desc: 'Employee travel agent negotiates with airline and hotel booking nodes within company policy mandate. Manager approval auto-triggers for overages.',
    why: 'Corporate T&E averages 12% overspend against policy. AI travel agent knows company mandate parameters, negotiates rates directly with airline and hotel nodes, and auto-flags overages before charging — eliminating manual expense reconciliation entirely.',
    realWorld: 'SF→NYC quarterly review trip. Travel agent queries United and Delta nodes for best fare under $600 policy cap. Negotiates direct vs. connecting. Queries Marriott node for $250/night max. Auto-approves both. Flags upgrade request to manager.',
    agentFlow: [
      '🤖 Travel Agent → [x.402 availability query] → ✈️ Airline Nodes',
      '🤖 Travel Agent → [x.402 rate query] → 🏨 Hotel Nodes',
      '🔐 Mandate: $600 flight cap + $250/night hotel cap',
      '🤖 Negotiates best rate within policy mandate',
      '💳 Separate VCC per vendor, policy-locked',
      '👤 Manager HITL for upgrades or overages',
    ],
    stats: { settlementTime: '< 5s', humanTouchpoints: 1, saving: '12% vs avg booking' },
    defaultVendor: 'airline_node',
    vendors: [
      { id: 'airline_node',  name: 'United Airlines Node (Ask: $620.00)' },
      { id: 'hotel_node',    name: 'Marriott Hotel Node (Ask: $275/night × 2)' },
      { id: 'custom_vendor', name: 'Custom Travel Node' },
    ],
    defaultProduct: 'SFO→JFK Economy + 2 nights Midtown',
    defaultBudget: 600, defaultHitl: 550, defaultStrategy: 'moderate',
  },

  healthcare: {
    id: 'healthcare', icon: '🏥', title: 'Healthcare Claims Processing',
    tags: ['B2B', 'A2A', 'Compliance'],
    desc: 'Insurance agent auto-adjudicates claim with hospital billing agent, settles approved amount instantly via VCC. Eliminates 30-day payment cycles.',
    why: 'US healthcare loses $300B/yr to claims processing friction with an average 30-day payment cycle. AI insurance agent reads the EOB, cross-checks against policy mandate, negotiates any disputed line items directly with the hospital billing agent, and settles same-day.',
    realWorld: 'Patient\'s insurer AI adjudicates $485 ER claim from Memorial Hospital billing node. Policy covers 80% after deductible. Agent negotiates the 20% co-pay line item. Settles $388 approved amount directly to provider. Patient auto-notified.',
    agentFlow: [
      '🏥 Hospital Billing Agent → [claim EDI submission] → 🤖 Insurance Agent',
      '🤖 Insurance Agent → [policy rules engine] → adjudication decision',
      '🔐 Mandate: approved amount cap',
      '🤖 Negotiates disputed line items',
      '💳 VCC issued to hospital, locked to claim ID',
      '👤 HITL if claim triggers exception rule',
    ],
    stats: { settlementTime: 'Same-day', humanTouchpoints: 0, saving: 'Eliminates 30-day cycle' },
    defaultVendor: 'hospital_billing',
    vendors: [
      { id: 'hospital_billing', name: 'Memorial Hospital Billing (Claim: $485.00)' },
      { id: 'clinic_billing',   name: 'Urgent Care Clinic (Claim: $320.00)' },
      { id: 'custom_vendor',    name: 'Custom Provider Node' },
    ],
    defaultProduct: 'ER Visit — Claim #CLM-2025-8847',
    defaultBudget: 450, defaultHitl: 400, defaultStrategy: 'moderate',
  },

  freight: {
    id: 'freight', icon: '📦', title: 'Freight & Logistics Bidding',
    tags: ['B2B', 'A2A', 'Reverse-auction'],
    desc: 'Shipper agent posts load requirements. Carrier agents bid competitively. Agent auto-awards lowest compliant bid and settles via USDC mandate.',
    why: 'Freight spot market moves $800B/yr. Manual broker calls average 4 hours per load booking. AI shipper agent broadcasts RFQ to carrier network, evaluates bids by price + ETA + reliability score, and auto-awards within seconds — no brokers.',
    realWorld: 'Electronics manufacturer needs Chicago→Miami LTL shipment. Shipper agent broadcasts to Flexport, Convoy, and Echo Global nodes. Evaluates competing bids on price + transit + carrier rating. Auto-awards Convoy at $1,850 vs $2,200 initial ask.',
    agentFlow: [
      '🤖 Shipper Agent → [x.402 RFQ broadcast] → 📦 Carrier Nodes',
      '📦 Carrier Nodes → [competing bids] → 🤖 Shipper Agent',
      '🔐 Mandate: max freight budget cap',
      '🤖 Scores bids: price × ETA × reliability rating',
      '💸 USDC settles to winning carrier wallet',
      '👤 HITL if all bids exceed mandate cap',
    ],
    stats: { settlementTime: '< 10s', humanTouchpoints: 1, saving: '15-22% vs manual broker' },
    defaultVendor: 'flexport_node',
    vendors: [
      { id: 'flexport_node', name: 'Flexport Carrier Node (Ask: $2,200)' },
      { id: 'convoy_node',   name: 'Convoy Carrier Node (Ask: $1,950)' },
      { id: 'echo_node',     name: 'Echo Global Node (Ask: $2,100)' },
    ],
    defaultProduct: 'LTL Shipment — Chicago to Miami (800 lbs)',
    defaultBudget: 1900, defaultHitl: 1700, defaultStrategy: 'aggressive',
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
  const [balances, setBalances] = useState({ buyer_agent: 1000, merchant_agent: 0 });
  const [currentStep, setCurrentStep] = useState(0); // 0: Idle, 1: Mandate, 2: Quote, 3: Negotiating, 4: Settled, -1: Failed
  const [isRunning, setIsRunning] = useState(false);
  const [showHITL, setShowHITL] = useState(false);
  const [logs, setLogs] = useState([]);
  const [chatHistory, setChatHistory] = useState([]);
  const [pendingPayment, setPendingPayment] = useState(null);

  // Virtual Card States
  const [virtualCard, setVirtualCard] = useState(null);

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

  // Post-purchase return lifecycle state
  const [returnStep,  setReturnStep]  = useState(null); // null | 'initiated' | 'label_fetched' | 'in_transit' | 'refunding' | 'refunded'
  const [returnLabel, setReturnLabel] = useState(null); // { tracking_id, carrier }
  const [returnTx,    setReturnTx]    = useState(null); // { tx_hash, explorer_url }
  const [isReturning, setIsReturning] = useState(false);

  // Auto-scroll refs
  const consoleEndRef = useRef(null);
  const chatEndRef = useRef(null);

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
    setChatHistory([]);
    setVirtualCard(null);
    setCartResults([]);
    setCartProgress({});
    setReturnStep(null); setReturnLabel(null); setReturnTx(null); setIsReturning(false);
    setMcpTasks([]); setMcpTotal(0);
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
    setLogs((prev) => [...prev, { text, type, time: new Date().toLocaleTimeString(), explorerUrl }]);
  };

  const resetSimulation = async () => {
    try {
      setIsRunning(false);
      setShowHITL(false);
      setPendingPayment(null);
      setCurrentStep(0);
      setLogs([]);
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

  const triggerAgenticWorkflow = async (overrideAttempts = false) => {
    if (USE_CASE_CONFIGS[activeUseCase]?.cartMode) return triggerCartWorkflow();
    if (USE_CASE_CONFIGS[activeUseCase]?.micropaymentMode === 'mcp') return triggerMicroComputeWorkflow();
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
          <h1>Agentic<span> Payments</span></h1>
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

          {/* Audit Logs */}
          <div className="glass-card feed-pane" aria-label="Audit logs">
            <div className="panel-header">
              <span>⚙️ Audit Logs</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {logs.length > 0 && <span className="log-count">{logs.length}</span>}
                <span style={{ fontSize: '0.67rem', color: '#64748b' }}>FastAPI · Visa APIs</span>
              </div>
            </div>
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
          </div>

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
            ) : (
              <>
                <div className="panel-header">
                  <span>💬 Bargaining Dialogue</span>
                  <span style={{ fontSize: '0.67rem', color: '#64748b' }}>Secure x.402 Tunnel</span>
                </div>
                <div className="chat-box" role="log">
                  {chatHistory.length === 0 && (
                    <div className="chat-placeholder">
                      Channel offline. Deploy agent to watch negotiation in real-time.
                    </div>
                  )}
                  {chatHistory.map((chat, idx) => (
                    <div key={idx} className={`chat-bubble ${chat.sender}`}>
                      <div className="bubble-sender">
                        {chat.sender === 'buyer' ? '🤖 Buyer Agent' : `🏪 Vendor (${vendorId})`}
                      </div>
                      <div>{chat.message}</div>
                    </div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
              </>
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
              <span>Virtual Debit Card</span>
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
                <span className="card-brand">VISA Agentic Pay</span>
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
