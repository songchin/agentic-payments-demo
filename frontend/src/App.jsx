import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import ProtocolBar from './components/ProtocolBar';

const BACKEND_URL = `http://${window.location.hostname}:8000`;

const USE_CASE_CONFIGS = {
  shopping: {
    id: 'shopping',
    icon: '🛍️',
    title: 'Autonomous Shopping & Deal Hunting',
    desc: 'The agent searches online catalogs, counters initial quotes, and issues a Virtual Card (VCC) to secure Father\'s Day gifts under budget.',
    defaultVendor: 'shopify_mock',
    vendors: [
      { id: 'shopify_mock', name: 'Shopify Merchant Node (Ask: $115.00)' },
      { id: 'amazon_mock', name: 'Amazon Seller Node (Ask: $110.00)' },
      { id: 'custom_vendor', name: 'Custom Retailer Node' }
    ],
    defaultProduct: 'Braun Series 9 Electric Shaver',
    defaultBudget: 100,
    defaultHitl: 90,
    defaultStrategy: 'aggressive'
  },
  concierge: {
    id: 'concierge',
    icon: '👗',
    title: 'Visual Styling & Concierge',
    desc: 'The agent scrapes high-end retailer inventory, verifies outfit sizes, and coordinates styling purchases using single-use cards.',
    defaultVendor: 'luxury_scrape',
    vendors: [
      { id: 'luxury_scrape', name: 'Luxury Concierge Scrape Node (Ask: $520.00)' },
      { id: 'nordstrom_mock', name: 'Nordstrom Retail Tuxedo Node (Ask: $540.00)' },
      { id: 'custom_vendor', name: 'Custom Stylist Node' }
    ],
    defaultProduct: 'Hugo Boss Gala Suit & Tie Package',
    defaultBudget: 500,
    defaultHitl: 450,
    defaultStrategy: 'moderate'
  },
  replenishment: {
    id: 'replenishment',
    icon: '☕',
    title: 'Automated Replenishment & Subscriptions',
    desc: 'Household beans or detergent usage monitors automatically trigger procurement bids. VCC handles checkout securely.',
    defaultVendor: 'adyen_subscription',
    vendors: [
      { id: 'adyen_subscription', name: 'Adyen Subscription Bidding Node (Ask: $110.00)' },
      { id: 'stripe_billing', name: 'Stripe Auto-reorder Espresso Node (Ask: $105.00)' },
      { id: 'custom_vendor', name: 'Custom Supply Node' }
    ],
    defaultProduct: 'Organic Espresso Beans (3x 1kg Bundle)',
    defaultBudget: 95,
    defaultHitl: 80,
    defaultStrategy: 'aggressive'
  },
  b2b: {
    id: 'b2b',
    icon: '🛡️',
    title: 'B2B Procurement & Governance',
    desc: 'Agent-driven software and infrastructure provisioning governed by strict cryptographic expense caps and policy approvals.',
    defaultVendor: 'aws_mock',
    vendors: [
      { id: 'aws_mock', name: 'AWS Mock Infrastructure (Ask: $490.00)' },
      { id: 'openai_mock', name: 'OpenAI Mock API Tokens (Ask: $350.00)' },
      { id: 'salesforce_mock', name: 'Salesforce Mock Seats (Ask: $600.00)' },
      { id: 'custom_vendor', name: 'Custom License Node' }
    ],
    defaultProduct: 'AWS Cloud Instance (t3.xlarge)',
    defaultBudget: 450,
    defaultHitl: 400,
    defaultStrategy: 'aggressive'
  },
  micropayment: {
    id: 'micropayment',
    icon: '⚡',
    title: 'API Micropayments (x.402)',
    desc: 'Agent pays for premium data API calls inline using the x.402 HTTP protocol — server returns 402 Payment Required, agent signs USDC proof on Base, data is delivered.',
    defaultVendor: 'market_data_api',
    vendors: [
      { id: 'market_data_api', name: 'Market Data API Node ($0.005/call)' },
      { id: 'ai_inference_api', name: 'AI Inference API Node ($0.01/call)' },
      { id: 'custom_vendor', name: 'Custom API Node' }
    ],
    defaultProduct: 'Real-time Market Data Feed',
    defaultBudget: 5,
    defaultHitl: 4.5,
    defaultStrategy: 'passive'
  },
  iot: {
    id: 'iot',
    icon: '🔌',
    title: 'IoT Device Payments',
    desc: 'Smart device autonomously tops up energy or bandwidth when thresholds are crossed — pure M2M, no human at the point of transaction.',
    defaultVendor: 'ev_charging',
    vendors: [
      { id: 'ev_charging', name: 'EV Charging Station Node ($18.50)' },
      { id: 'iot_bandwidth', name: 'IoT Bandwidth Provider Node ($12.00)' },
      { id: 'custom_vendor', name: 'Custom Device Node' }
    ],
    defaultProduct: 'EV Charge Top-up (30 kWh)',
    defaultBudget: 20,
    defaultHitl: 25,
    defaultStrategy: 'passive'
  }
};

function App() {
  // Use Case Selector State
  const [activeUseCase, setActiveUseCase] = useState('b2b');

  // Configurable Mandate & Policy States
  const [vendorId, setVendorId] = useState('aws_mock');
  const [productName, setProductName] = useState('AWS Cloud Instance (t3.xlarge)');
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

  // Fetch balances initially
  const fetchBalances = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/balances`);
      const data = await res.json();
      setBalances(data);
    } catch (err) {
      console.error('Ledger connection error:', err);
      addLog('Ledger connection offline. Ensure backend is running.', 'danger');
    }
  };

  useEffect(() => {
    fetchBalances();
  }, []);

  // Auto scroll
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const addLog = (text, type = 'info') => {
    setLogs((prev) => [...prev, { text, type, time: new Date().toLocaleTimeString() }]);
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

      const res = await fetch(`${BACKEND_URL}/reset`, { method: 'POST' });
      const data = await res.json();
      setBalances(data.balances);
      addLog('Edge Ledger balances and cryptographic tokens cleared.', 'warn');
    } catch (err) {
      console.error(err);
      addLog('Failed to reset ledger.', 'danger');
    }
  };

  const triggerAgenticWorkflow = async (overrideAttempts = false) => {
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
        addLog(`-> Permission mandate signed: ${mandate_id}`, 'success');
        addLog(`-> Spend cap locked: $${parseFloat(maxBudget).toFixed(2)} · Vendor: ${vendorId}`, 'info');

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
      addLog(`🎉 SETTLED! Tx Hash: ${(outcome.tx_id || outcome.id || 'n/a').substring(0, 16)} · Rail: ${currLabel}`, 'success');
      addLog(`-> Virtual Card automatically FROZEN/SHIELDED by Shielding Engine to prevent leaks.`, 'success');
      addLog(`-> Buyer Agent Capital: -$${amount.toFixed(2)} | Merchant Node: +$${amount.toFixed(2)} ${currLabel}`, 'success');
      addLog('[x.402 / AP4M] M2M Session completed cleanly. Channel released.', 'success');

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

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="brand-section">
          <h1>Agentic Payments Demo</h1>
          <p>Autonomous Agentic Commerce · Cryptographic Policy Governance · Virtual Card Cockpit</p>
        </div>
        <div className="status-badges">
          <div className="status-badge" id="status-sandbox">
            <span className="dot"></span>
            Sandbox Active
          </div>
          <div className="status-badge ledger" id="status-ledger">
            <span className="dot"></span>
            VCC Issuer Online
          </div>
        </div>
      </header>

      {/* Use Case Tabs */}
      <nav className="usecase-tabs" aria-label="Use case selector">
        {Object.values(USE_CASE_CONFIGS).map((config) => (
          <button 
            key={config.id}
            id={`tab-usecase-${config.id}`}
            className={`usecase-tab ${activeUseCase === config.id ? 'active' : ''}`}
            onClick={() => setActiveUseCase(config.id)}
            disabled={isRunning}
          >
            <span>{config.icon}</span>
            {config.title}
          </button>
        ))}
      </nav>

      {/* Active Description Alert */}
      <div style={{ background: 'var(--primary-light)', border: '1px solid rgba(99,102,241,0.2)', padding: '0.85rem 1.25rem', borderRadius: '10px', marginBottom: '1.5rem', fontSize: '0.88rem', color: '#3730a3', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <span style={{ fontSize: '1.1rem' }}>{currentConfig.icon}</span>
        <span><strong style={{ color: 'var(--primary)' }}>Mission:</strong> {currentConfig.desc}</span>
      </div>

      {/* Main Grid */}
      <main className="dashboard-grid">
        {/* Left Card: Governance & Policy Setup */}
        <section className="glass-card" aria-labelledby="policy-setup-heading">
          <h2 className="card-title" id="policy-setup-heading">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
            Cryptographic Mandate & Governance Rules
          </h2>
          
          <div className="form-group">
            <label className="form-label" htmlFor="vendor-select">Target Vendor / API Node</label>
            <select 
              id="vendor-select" 
              className="form-select"
              value={vendorId} 
              onChange={(e) => setVendorId(e.target.value)}
              disabled={isRunning}
            >
              {currentConfig.vendors.map(v => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="product-input">Product / Description</label>
            <input 
              id="product-input"
              type="text" 
              className="form-control"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              disabled={isRunning || vendorId !== 'custom_vendor'}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="budget-input">Cryptographic Budget Cap ($)</label>
              <input 
                id="budget-input"
                type="number" 
                className="form-control"
                value={maxBudget}
                onChange={(e) => setMaxBudget(parseFloat(e.target.value) || 0)}
                disabled={isRunning}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="strategy-select">Negotiation Bargaining</label>
              <select 
                id="strategy-select"
                className="form-select"
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                disabled={isRunning}
              >
                <option value="aggressive">Aggressive (Push to Min Price)</option>
                <option value="moderate">Moderate (Standard Volume Discount)</option>
                <option value="passive">Fixed / Passive (Accept Ask Price)</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Settlement Rail</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['USD', 'USDC'].map((c) => (
                <button
                  key={c}
                  onClick={() => setSettlementCurrency(c)}
                  disabled={isRunning}
                  style={{
                    flex: 1, padding: '0.55rem', borderRadius: '7px', fontSize: '0.85rem',
                    fontWeight: 600, cursor: isRunning ? 'not-allowed' : 'pointer',
                    border: `1px solid ${settlementCurrency === c ? 'var(--primary)' : 'var(--border)'}`,
                    background: settlementCurrency === c ? 'var(--primary-light)' : 'var(--bg-subtle)',
                    color: settlementCurrency === c ? 'var(--primary)' : 'var(--text-secondary)',
                  }}
                >
                  {c === 'USDC' ? '⚡ USDC on Base' : '💵 USD (Fiat)'}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="hitl-threshold-input">
              Human-in-the-Loop Gate Threshold ($)
            </label>
            <input 
              id="hitl-threshold-input"
              type="number" 
              className="form-control"
              value={hitlThreshold}
              onChange={(e) => setHitlThreshold(parseFloat(e.target.value) || 0)}
              disabled={isRunning}
            />
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.3rem', display: 'block' }}>
              Requires supervisor's signature if negotiated price is above this value.
            </span>
          </div>

          <div className="btn-row">
            <button 
              id="btn-deploy-agent"
              className="btn btn-primary btn-block" 
              onClick={() => triggerAgenticWorkflow(false)} 
              disabled={isRunning}
            >
              {isRunning ? 'Agent Working Mission...' : 'Deploy Autonomous Agent'}
            </button>
            <button 
              id="btn-reset-ledger"
              className="btn btn-secondary" 
              onClick={resetSimulation} 
              disabled={isRunning && !showHITL}
            >
              Reset Sandbox
            </button>
          </div>

          {/* Stalled Loop Action Panel */}
          {showRetryPrompt && (
            <div style={{ marginTop: '1.5rem', padding: '1.25rem', background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '12px' }}>
              <h4 style={{ color: '#f87171', margin: '0 0 0.5rem 0', fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>⚠️ Negotiation Stalled (10/10 Attempts)</h4>
              <p style={{ color: '#cbd5e1', fontSize: '0.85rem', margin: '0 0 1rem 0', lineHeight: '1.4' }}>
                The agent failed to negotiate the price down to your budget limit of <strong>${maxBudget.toFixed(2)}</strong>. The merchant's minimum price is <strong>${lastMerchantCounter.toFixed(2)}</strong>.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.75rem' }}>
                <button id="btn-adjust-budget" className="btn btn-success" style={{ fontSize: '0.85rem', padding: '0.6rem 1rem' }} onClick={handleAdjustBudgetAndSettle}>
                  Adjust Budget Cap to ${lastMerchantCounter.toFixed(2)} & Settle
                </button>
                <button id="btn-keep-trying" className="btn btn-primary" style={{ fontSize: '0.85rem', padding: '0.6rem 1rem', background: '#3b82f6' }} onClick={() => triggerAgenticWorkflow(true)}>
                  Keep Trying (Authorize 10 More Attempts)
                </button>
                <button id="btn-cancel-handshake" className="btn btn-secondary" style={{ fontSize: '0.85rem', padding: '0.6rem 1rem' }} onClick={() => setShowRetryPrompt(false)}>
                  Cancel Handshake
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Card: Ledgers, Card Issuance & ROI */}
        <section className="glass-card" aria-labelledby="ledger-issuance-heading">
          <h2 className="card-title" id="ledger-issuance-heading">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" ry="2"/>
              <line x1="2" y1="10" x2="22" y2="10"/>
            </svg>
            Card Issuance & ROI Verification
          </h2>

          <div className="balances-row">
            <div className="balance-card buyer">
              <h4>🤖 Buyer Agent Capital</h4>
              <p className="balance-value">${balances.buyer_agent.toFixed(2)}</p>
            </div>
            <div className="balance-card merchant">
              <h4>🏪 Vendor Settlement Node</h4>
              <p className="balance-value">${balances.merchant_agent.toFixed(2)}</p>
            </div>
          </div>

          {/* Virtual Card Graphic */}
          <div className="virtual-card-panel">
            <h4 style={{ alignSelf: 'flex-start', margin: '0 0 10px 0', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748b' }}>
              Visa Issuing Virtual Debit Card:
            </h4>
            
            <div className={`card-graphic ${!virtualCard ? 'inactive' : virtualCard.status.includes('FROZEN') ? 'used' : ''}`}>
              <div className="card-header-row">
                <span className="card-brand">VISA Agentic Pay</span>
                <span className={`card-shield-badge ${!virtualCard ? 'frozen' : virtualCard.status === 'ACTIVE' ? 'active' : virtualCard.status.includes('PENDING') ? 'pending' : 'frozen'}`}>
                  {!virtualCard ? 'Shield Offline' : virtualCard.status}
                </span>
              </div>
              <div className="card-chip"></div>
                <div className="card-number-display">
                  {virtualCard ? `•••• •••• •••• ${virtualCard.card_number.slice(-4)}` : '•••• •••• •••• ••••'}
                </div>
              <div className="card-meta-row">
                <div>
                  <div style={{ fontSize: '0.55rem', color: '#cbd5e1' }}>CARD HOLDER</div>
                  <div className="card-holder-name">{virtualCard ? virtualCard.card_holder : 'Awaiting Deployment'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.55rem', color: '#cbd5e1' }}>EXPIRY / CVV</div>
                  <div>{virtualCard ? `${virtualCard.expiry} / ${virtualCard.cvv}` : 'MM/YY / ***'}</div>
                </div>
              </div>
            </div>

            <div className="card-limits-box">
              {virtualCard ? (
                <>
                  <div>🔒 **Vendor Lock:** restricted to `{virtualCard.vendor_lock}`</div>
                  <div>💳 **Card Cap:** strict limit at `$${virtualCard.limit.toFixed(2)}`</div>
                  <div style={{ color: virtualCard.status.includes('FROZEN') ? 'var(--danger)' : 'var(--success)', fontWeight: 'bold' }}>
                    {virtualCard.status.includes('FROZEN') ? '🔒 Secured: Card frozen instantly to prevent leakage.' : '🔓 Active: Authorized for single-use checkout.'}
                  </div>
                </>
              ) : (
                <div style={{ color: '#475569', fontStyle: 'italic', textAlign: 'center' }}>
                  No virtual card generated. VCC will be dynamically issued at checkout.
                </div>
              )}
            </div>
          </div>

          <div className="protocol-panel">
            <ProtocolBar currentStep={protocolStep} />
          </div>

          {/* ROI Metric Grid */}
          <div className="roi-grid" style={{ marginTop: '1.5rem' }}>
            <div className="roi-metric">
              <h5>🛡️ Policy Audit</h5>
              <p className={`roi-value ${complianceStatus.includes('Compliant') ? 'text-success' : complianceStatus.includes('Suspended') ? 'text-warning' : complianceStatus.includes('Blocked') ? 'text-danger' : ''}`}>
                {complianceStatus}
              </p>
            </div>
            <div className="roi-metric">
              <h5>💸 Cash Saved</h5>
              <p className="roi-value highlight">${roiMoneySaved.toFixed(2)}</p>
            </div>
            <div className="roi-metric">
              <h5>⚡ Speed Saved</h5>
              <p className="roi-value">{roiTimeSaved}</p>
            </div>
            <div className="roi-metric">
              <h5>🤖 Efficiency Rate</h5>
              <p className="roi-value">{roiEfficiency}</p>
            </div>
          </div>
        </section>
      </main>

      {/* Visual Pipeline Section */}
      <section className="glass-card pipeline-section" aria-labelledby="pipeline-heading">
        <h2 className="card-title" id="pipeline-heading">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
          </svg>
          Active Multi-Step Pipeline Tracking
        </h2>

        <div className="pipeline-flow">
          <div className={`pipeline-node ${currentStep === 1 ? 'active' : currentStep > 1 ? 'success' : currentStep === -1 ? 'error' : ''}`}>
            <div className="node-circle">1</div>
            <div className="node-label">Credential</div>
            <div className="node-desc">Agent DID · AP4M</div>
          </div>
          <div className={`pipeline-node ${currentStep === 2 ? 'active' : currentStep > 2 ? 'success' : currentStep === -1 ? 'error' : ''}`}>
            <div className="node-circle">2</div>
            <div className="node-label">Permission</div>
            <div className="node-desc">Mandate & spend cap</div>
          </div>
          <div className={`pipeline-node ${currentStep === 3 ? 'active' : currentStep > 3 ? 'success' : currentStep === -1 ? 'error' : ''}`}>
            <div className="node-circle">3</div>
            <div className="node-label">Transact</div>
            <div className="node-desc">x.402 · quote · negotiate</div>
          </div>
          <div className={`pipeline-node ${currentStep === 4 ? 'success' : currentStep === -1 ? 'error' : ''}`}>
            <div className="node-circle">4</div>
            <div className="node-label">Settle</div>
            <div className="node-desc">VCC issuance · payment</div>
          </div>
        </div>

        {currentStep === 3 && activeUseCase !== 'micropayment' && activeUseCase !== 'iot' && (
          <div className="action-info-box">
            <h4>🤖 AP4M Transact — Negotiation Active (Attempt {negotiationAttemptCount}/10)...</h4>
            <p>
              Agent is using the <strong>{strategy}</strong> bargaining strategy, negotiating via a secured x.402 channel to settle under the <strong>${maxBudget}</strong> permission mandate.
            </p>
          </div>
        )}
        {currentStep === 3 && activeUseCase === 'micropayment' && (
          <div className="action-info-box">
            <h4>⚡ x.402 Micropayment Session Active...</h4>
            <p>
              Agent is executing pay-per-call API requests. Each call triggers a <strong>402 Payment Required</strong> challenge, the agent signs a USDC proof on Base, and data is delivered inline.
            </p>
          </div>
        )}
        {currentStep === 3 && activeUseCase === 'iot' && (
          <div className="action-info-box">
            <h4>🔌 IoT Device Auto-Pay — M2M Transaction...</h4>
            <p>
              Device threshold crossed. Agent is executing a fixed-rate payment autonomously under the pre-authorised device mandate. No human intervention required.
            </p>
          </div>
        )}
        {agentCredential && (
          <div style={{ marginTop: '1rem', padding: '0.65rem 1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', fontSize: '0.72rem', color: '#166534' }}>
            <strong>Agent DID:</strong> <span style={{ fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{agentCredential}</span>
          </div>
        )}
      </section>

      {/* System details and conversation logs */}
      <section className="detail-panels" aria-label="System details and conversation logs">
        <div>
          <div className="panel-header">
            <span>⚙️ System Execution Stream (Audit Logs)</span>
            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>FastAPI &bull; Pydantic &bull; Visa APIs</span>
          </div>
          <div className="console-box" role="log" aria-label="System logs output">
            {logs.length === 0 && (
              <div className="console-line info">&gt; System initialized. Awaiting machine mandate deployment parameters...</div>
            )}
            {logs.map((log, idx) => (
              <div key={idx} className={`console-line ${log.type}`}>
                <span style={{ color: '#475569', marginRight: '0.5rem' }}>[{log.time}]</span>
                &gt; {log.text}
              </div>
            ))}
            <div ref={consoleEndRef} />
          </div>
        </div>

        <div>
          <div className="panel-header">
            <span>💬 Agent-Vendor Bargaining Dialogue</span>
            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>Secure Tunnel</span>
          </div>
          <div className="chat-box" aria-label="Bargaining chat log">
            {chatHistory.length === 0 && (
              <div className="chat-placeholder">
                Dialogue channel offline. Deploy the agent to watch negotiation play out in real-time.
              </div>
            )}
            {chatHistory.map((chat, idx) => (
              <div key={idx} className={`chat-bubble ${chat.sender}`}>
                <div className="bubble-sender">
                  {chat.sender === 'buyer' ? (
                    <>
                      <span>🤖 Buyer Agent</span>
                    </>
                  ) : (
                    <>
                      <span>🏪 Vendor Node ({vendorId})</span>
                    </>
                  )}
                </div>
                <div>{chat.message}</div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
        </div>
      </section>

      {/* Human-in-the-Loop Threshold Overlay */}
      {showHITL && pendingPayment && (
        <div className="hitl-backdrop" role="dialog" aria-modal="true" aria-labelledby="hitl-title">
          <div className="hitl-modal">
            <div className="hitl-icon-wrapper">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/>
                <line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <h3 id="hitl-title">Human-in-the-Loop Authorization Needed</h3>
            <p>
              An autonomous transaction has reached the final settlement phase but triggered a boundary exception: the negotiated price exceeds your automatic approval threshold.
            </p>

            <div className="hitl-details">
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Vendor ID:</span>
                <span className="hitl-detail-val">{pendingPayment.merchant_id}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Original Quote:</span>
                <span className="hitl-detail-val">${pendingPayment.original_price.toFixed(2)}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Negotiated Price:</span>
                <span className="hitl-detail-val text-warning">${pendingPayment.amount.toFixed(2)}</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Policy Gate Triggered:</span>
                <span className="hitl-detail-val alert">&gt; ${parseFloat(hitlThreshold).toFixed(2)} limit</span>
              </div>
              <div className="hitl-detail-row">
                <span className="hitl-detail-label">Est. Cash Saved:</span>
                <span className="hitl-detail-val text-success">${pendingPayment.savings.toFixed(2)}</span>
              </div>
            </div>

            <div className="hitl-actions">
              <button 
                id="btn-hitl-approve"
                className="btn btn-success" 
                onClick={() => handleHITLApproval(true)}
              >
                Sign & Release VCC
              </button>
              <button 
                id="btn-hitl-reject"
                className="btn btn-danger" 
                onClick={() => handleHITLApproval(false)}
              >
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
