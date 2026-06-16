import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import { createPublicClient, createWalletClient, http, parseUnits, formatUnits, parseAbi } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { baseSepolia, base } from 'viem/chains'
import { randomBytes } from 'crypto'

// ── Chain config ─────────────────────────────────────────────────────────────

const NETWORK  = process.env.NETWORK === 'mainnet' ? 'mainnet' : 'sepolia'
const chain    = NETWORK === 'mainnet' ? base : baseSepolia
const RPC_URL  = process.env.BASE_RPC_URL || (NETWORK === 'mainnet' ? 'https://mainnet.base.org' : 'https://sepolia.base.org')
const EXPLORER = NETWORK === 'mainnet' ? 'https://basescan.org' : 'https://sepolia.basescan.org'

const USDC_ADDRESS = NETWORK === 'mainnet'
  ? '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'
  : '0x036CbD53842c5426634e7929541eC2318f3dCF7e'

const USDC_ABI = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)',
  'function allowance(address owner, address spender) view returns (uint256)',
])

const USDC_DECIMALS = 6
const toUsdc   = (n) => parseUnits(n.toString(), USDC_DECIMALS)
const fromUsdc = (n) => parseFloat(formatUnits(n, USDC_DECIMALS))

// ── Wallet setup ─────────────────────────────────────────────────────────────

const SIMULATION_MODE = !process.env.BUYER_PRIVATE_KEY

let buyerAccount, merchantAccount, publicClient, buyerWalletClient, merchantWalletClient

if (SIMULATION_MODE) {
  console.warn('⚠️  No BUYER_PRIVATE_KEY set — running in simulation mode.')
  console.warn('   Run: node setup-wallets.js  to generate wallets.')
} else {
  buyerAccount    = privateKeyToAccount(process.env.BUYER_PRIVATE_KEY)
  merchantAccount = process.env.MERCHANT_PRIVATE_KEY
    ? privateKeyToAccount(process.env.MERCHANT_PRIVATE_KEY)
    : null

  publicClient = createPublicClient({ chain, transport: http(RPC_URL) })

  buyerWalletClient = createWalletClient({
    account: buyerAccount,
    chain,
    transport: http(RPC_URL),
  })

  if (merchantAccount) {
    merchantWalletClient = createWalletClient({
      account: merchantAccount,
      chain,
      transport: http(RPC_URL),
    })
  }

  console.log(`🔗  Base ${NETWORK}  ${RPC_URL}`)
  console.log(`👤  Buyer:    ${buyerAccount.address}`)
  console.log(`🏪  Merchant: ${merchantAccount?.address ?? process.env.MERCHANT_ADDRESS ?? '(unset)'}`)
}

// ── In-memory state ───────────────────────────────────────────────────────────

const MANDATES = {}
const RETURNS  = {}
let SIM_BALANCES = { buyer_agent: 5000.00, merchant_agent: 0.00 }

// ── Helpers ───────────────────────────────────────────────────────────────────

function merchantAddress() {
  return merchantAccount?.address ?? process.env.MERCHANT_ADDRESS ?? null
}

function txUrl(hash) {
  return hash ? `${EXPLORER}/tx/${hash}` : null
}

async function readBalances() {
  if (SIMULATION_MODE) {
    return {
      buyer_agent:      SIM_BALANCES.buyer_agent,
      merchant_agent:   SIM_BALANCES.merchant_agent,
      buyer_address:    null,
      merchant_address: null,
      network:          'simulation',
      explorer:         null,
    }
  }

  const merchantAddr = merchantAddress() ?? '0x0000000000000000000000000000000000000000'
  const [buyerBal, merchantBal] = await Promise.all([
    publicClient.readContract({ address: USDC_ADDRESS, abi: USDC_ABI, functionName: 'balanceOf', args: [buyerAccount.address] }),
    publicClient.readContract({ address: USDC_ADDRESS, abi: USDC_ABI, functionName: 'balanceOf', args: [merchantAddr] }),
  ])

  return {
    buyer_agent:      fromUsdc(buyerBal),
    merchant_agent:   fromUsdc(merchantBal),
    buyer_address:    buyerAccount.address,
    merchant_address: merchantAddr,
    network:          NETWORK,
    explorer:         EXPLORER,
  }
}

// ── Vendor catalogue (ported from ledger.py) ──────────────────────────────────

const QUOTES = {
  aws_mock:           { name: 'AWS Cloud Instance (t3.xlarge)',           price: 490.00, min_price: 410.00, rating: 4.9 },
  openai_mock:        { name: 'OpenAI API Credits (Tier 3)',              price: 350.00, min_price: 310.00, rating: 4.8 },
  salesforce_mock:    { name: 'Salesforce Seat Addon',                    price: 600.00, min_price: 550.00, rating: 4.5 },
  shopify_mock:       { name: 'Braun Series 9 Electric Shaver (Shopify)', price: 115.00, min_price:  95.00, rating: 4.7 },
  amazon_mock:        { name: 'Braun Series 9 Electric Shaver (Amazon)',  price: 110.00, min_price:  98.00, rating: 4.6 },
  luxury_scrape:      { name: 'Hugo Boss Gala Suit & Tie Package',        price: 520.00, min_price: 440.00, rating: 4.9 },
  nordstrom_mock:     { name: 'Nordstrom Retail Tuxedo Package',          price: 540.00, min_price: 480.00, rating: 4.8 },
  adyen_subscription: { name: 'Organic Espresso Beans (3x 1kg Bundle)',   price: 110.00, min_price:  85.00, rating: 4.8 },
  stripe_billing:     { name: 'Stripe Auto-reorder Espresso Beans',       price: 105.00, min_price:  90.00, rating: 4.7 },
  market_data_api:    { name: 'Real-time Market Data Feed (x.402)',       price:   0.005, min_price: 0.005, rating: 4.9 },
  ai_inference_api:   { name: 'AI Inference API Call (x.402)',            price:   0.010, min_price: 0.010, rating: 4.8 },
  ev_charging:        { name: 'EV Charge Top-up (30 kWh)',                price:  18.50, min_price:  18.50, rating: 4.7 },
  iot_bandwidth:      { name: 'IoT Bandwidth Package (1 GB)',             price:  12.00, min_price:  12.00, rating: 4.6 },
  custom_vendor:      { name: 'Custom API License',                       price: 480.00, min_price: 420.00, rating: 4.2 },

  // Concert & Event Tickets (multi-vendor quote race)
  ticketmaster_node: { name: 'Coldplay MSG — Ticketmaster',                  price: 310.00, min_price: 260.00, rating: 4.5 },
  stubhub_node:      { name: 'Coldplay MSG — StubHub',                       price: 285.00, min_price: 240.00, rating: 4.3 },
  seatgeek_node:     { name: 'Coldplay MSG — SeatGeek',                      price: 265.00, min_price: 220.00, rating: 4.4 },

  // Luxury Goods Marketplace
  chrono24_node:     { name: 'Rolex Daytona 116500LN — Chrono24',           price: 9200.00, min_price: 8200.00, rating: 4.9 },
  firstdibs_node:    { name: 'Rolex Daytona 116500LN — 1stDibs',            price: 8800.00, min_price: 7800.00, rating: 4.8 },

  // Supply Chain Procurement
  supplier_a:        { name: 'PCB Components — Supplier Node A (Taiwan)',    price:  490.00, min_price:  420.00, rating: 4.7 },
  supplier_b:        { name: 'PCB Components — Supplier Node B (Korea)',     price:  470.00, min_price:  405.00, rating: 4.8 },
  supplier_c:        { name: 'PCB Components — Supplier Node C (Mexico)',    price:  460.00, min_price:  395.00, rating: 4.6 },

  // Corporate Travel
  airline_node:      { name: 'SFO→JFK — United Airlines Node',              price:  620.00, min_price:  540.00, rating: 4.5 },
  hotel_node:        { name: 'NYC Marriott — Hotel Booking Node (2 nights)', price:  550.00, min_price:  480.00, rating: 4.6 },

  // Healthcare Claims
  hospital_billing:  { name: 'ER Visit Claim #CLM-2025-8847',               price:  485.00, min_price:  388.00, rating: 4.7 },
  clinic_billing:    { name: 'Urgent Care Clinic Claim #CLM-2025-9201',     price:  320.00, min_price:  256.00, rating: 4.8 },

  // Freight & Logistics
  flexport_node:     { name: 'CHI→MIA LTL — Flexport Carrier Node',         price: 2200.00, min_price: 1900.00, rating: 4.8 },
  convoy_node:       { name: 'CHI→MIA LTL — Convoy Carrier Node',           price: 1950.00, min_price: 1700.00, rating: 4.7 },
  echo_node:         { name: 'CHI→MIA LTL — Echo Global Node',              price: 2100.00, min_price: 1850.00, rating: 4.6 },

  // MCP sub-agents (micro-compute marketplace)
  'search-agent':    { name: 'SearchAgent (semantic search)',    price: 0.0001, min_price: 0.0001, rating: 4.9 },
  'summarize-agent': { name: 'SummarizeAgent (summarization)',   price: 0.0001, min_price: 0.0001, rating: 4.8 },
  'classify-agent':  { name: 'ClassifyAgent (classification)',   price: 0.0001, min_price: 0.0001, rating: 4.9 },
  'translate-agent': { name: 'TranslateAgent (translation)',     price: 0.0001, min_price: 0.0001, rating: 4.7 },
  'embed-agent':     { name: 'EmbedAgent (vector embedding)',    price: 0.0001, min_price: 0.0001, rating: 4.8 },
  'ai-marketplace':  { name: 'AI Compute Marketplace',           price: 0.0001, min_price: 0.0001, rating: 4.9 },

  // Multi-merchant cart (Taco Night)
  taco_protein:       { name: 'Carne Asada (2 lbs)',                       price:  22.00, min_price:  16.00, rating: 4.8 },
  taco_produce:       { name: 'Tortillas + Salsa Kit',                     price:  14.50, min_price:  10.00, rating: 4.7 },
  taco_dairy:         { name: 'Cheese + Sour Cream Bundle',                price:  11.50, min_price:   8.50, rating: 4.6 },

  // Rolex grey market — multi-vendor (luxury)
  bobs_watches:       { name: "Rolex Sub 126610LN — Bob's Watches",        price: 14800.00, min_price: 13800.00, rating: 4.8 },
  watchbox:           { name: 'Rolex Sub 126610LN — WatchBox',             price: 14500.00, min_price: 13600.00, rating: 4.9 },
  crown_caliber:      { name: 'Rolex Sub 126610LN — Crown & Caliber',      price: 15100.00, min_price: 14000.00, rating: 4.7 },

  // Supply chain — multi-vendor (new vendor IDs)
  supplier_alpha:     { name: 'USB-C ICs — Supplier Alpha (Taiwan)',        price:  8800.00, min_price:  7800.00, rating: 4.7 },
  supplier_beta:      { name: 'USB-C ICs — Supplier Beta (Korea)',          price:  8200.00, min_price:  7400.00, rating: 4.8 },
  supplier_gamma:     { name: 'USB-C ICs — Supplier Gamma (Mexico)',        price:  9100.00, min_price:  8000.00, rating: 4.6 },

  // Corporate travel — airline multi-vendor
  delta_node:         { name: 'JFK→LHR Business — Delta Air Lines',        price:  4800.00, min_price:  4200.00, rating: 4.7 },
  united_node:        { name: 'JFK→LHR Business — United Airlines',        price:  5100.00, min_price:  4400.00, rating: 4.5 },
  american_node:      { name: 'JFK→LHR Business — American Airlines',      price:  4600.00, min_price:  4000.00, rating: 4.6 },

  // Healthcare pharmacy — multi-vendor
  cvs_pharmacy:       { name: 'Humira 40mg Biosimilar — CVS Pharmacy',     price:  2100.00, min_price:  1800.00, rating: 4.5 },
  walgreens:          { name: 'Humira 40mg Biosimilar — Walgreens',         price:  1950.00, min_price:  1650.00, rating: 4.6 },
  express_scripts:    { name: 'Humira 40mg Biosimilar — Express Scripts',   price:  1750.00, min_price:  1500.00, rating: 4.8 },

  // Freight — multi-vendor (new carrier IDs)
  fedex_freight:      { name: 'CHI→LAX LTL — FedEx Freight',               price:  2400.00, min_price:  2100.00, rating: 4.7 },
  ups_freight:        { name: 'CHI→LAX LTL — UPS Freight',                 price:  2200.00, min_price:  1950.00, rating: 4.8 },
  dhl_express:        { name: 'CHI→LAX LTL — DHL Express',                 price:  2600.00, min_price:  2300.00, rating: 4.6 },
}

// ── Express app ───────────────────────────────────────────────────────────────

const app = express()
app.use(cors())
app.use(express.json())

// GET /balances
app.get('/balances', async (_req, res) => {
  try {
    res.json(await readBalances())
  } catch (err) {
    res.status(500).json({ detail: err.message })
  }
})

// POST /agent/credential
app.post('/agent/credential', (_req, res) => {
  const addr = SIMULATION_MODE
    ? `0x${randomBytes(20).toString('hex')}`
    : buyerAccount.address

  res.json({
    did:              `did:pkh:eip155:${chain.id}:${addr}`,
    chain:            NETWORK === 'mainnet' ? 'base' : 'base-sepolia',
    status:           'VERIFIED',
    credential_hash:  addr,
    wallet_address:   addr,
  })
})

// POST /mandate/create
// Dual enforcement: store off-chain cap + call USDC.approve() on-chain
app.post('/mandate/create', async (req, res) => {
  const { max_budget, vendor_id } = req.body
  const mandateId = `mandate_${randomBytes(4).toString('hex')}`

  // ── Check 1: off-chain cap (fast gate) ──────────────────────────────────────
  MANDATES[mandateId] = { max_budget, vendor_id, created_at: Date.now() }

  let approveTxHash   = null
  let onChainApproval = false

  // ── Check 2: on-chain ERC-20 approve() (trustless gate) ────────────────────
  if (!SIMULATION_MODE) {
    const mAddr = merchantAddress()
    if (mAddr) {
      try {
        const hash = await buyerWalletClient.writeContract({
          address:      USDC_ADDRESS,
          abi:          USDC_ABI,
          functionName: 'approve',
          args:         [mAddr, toUsdc(max_budget)],
        })
        await publicClient.waitForTransactionReceipt({ hash, timeout: 30_000 })
        approveTxHash   = hash
        onChainApproval = true
        MANDATES[mandateId].approve_tx      = hash
        MANDATES[mandateId].approved_spender = mAddr
        console.log(`✅  approve() ${hash}`)
      } catch (err) {
        console.warn('approve() failed (continuing with off-chain only):', err.shortMessage ?? err.message)
      }
    }
  }

  res.json({
    status:           'signed',
    mandate_id:       mandateId,
    on_chain_approval: onChainApproval,
    approve_tx:       approveTxHash,
    explorer_url:     txUrl(approveTxHash),
  })
})

// POST /pay/execute
// Off-chain cap check → on-chain transferFrom (if approved) or transfer()
app.post('/pay/execute', async (req, res) => {
  const { mandate_id, amount, merchant_id } = req.body

  if (!MANDATES[mandate_id]) {
    return res.status(404).json({ detail: 'Invalid mandate' })
  }

  const mandate = MANDATES[mandate_id]

  // ── Off-chain check ──────────────────────────────────────────────────────────
  if (amount > mandate.max_budget) {
    return res.status(400).json({ detail: `Amount $${amount} exceeds mandate cap $${mandate.max_budget}` })
  }

  // ── Simulation fallback ──────────────────────────────────────────────────────
  if (SIMULATION_MODE) {
    if (SIM_BALANCES.buyer_agent < amount) {
      return res.status(400).json({ detail: 'Insufficient balance' })
    }
    SIM_BALANCES.buyer_agent   -= amount
    SIM_BALANCES.merchant_agent += amount
    return res.json({
      status:       'SETTLED',
      tx_id:        `0x${randomBytes(32).toString('hex')}`,
      tx_hash:      null,
      explorer_url: null,
      simulation:   true,
      balances:     await readBalances(),
    })
  }

  // ── On-chain payment ─────────────────────────────────────────────────────────
  try {
    const mAddr = merchantAddress()
    if (!mAddr) throw new Error('No merchant address configured')

    let txHash

    if (mandate.approve_tx && merchantWalletClient) {
      // Merchant pulls via prior approval (transferFrom)
      txHash = await merchantWalletClient.writeContract({
        address:      USDC_ADDRESS,
        abi:          USDC_ABI,
        functionName: 'transferFrom',
        args:         [buyerAccount.address, mAddr, toUsdc(amount)],
      })
      console.log(`↗  transferFrom() ${txHash}`)
    } else {
      // Buyer pushes directly (transfer)
      txHash = await buyerWalletClient.writeContract({
        address:      USDC_ADDRESS,
        abi:          USDC_ABI,
        functionName: 'transfer',
        args:         [mAddr, toUsdc(amount)],
      })
      console.log(`↗  transfer() ${txHash}`)
    }

    const receipt  = await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: 60_000 })
    const balances = await readBalances()

    res.json({
      status:       'SETTLED',
      tx_id:        txHash,
      tx_hash:      txHash,
      block:        receipt.blockNumber.toString(),
      explorer_url: txUrl(txHash),
      simulation:   false,
      balances,
    })
  } catch (err) {
    console.error('payment failed:', err.shortMessage ?? err.message)
    res.status(400).json({ detail: err.shortMessage ?? err.message })
  }
})

// POST /vendor/quote
app.post('/vendor/quote', (req, res) => {
  const { vendor_id, product_name } = req.body
  const key  = QUOTES[vendor_id] ? vendor_id : 'custom_vendor'
  const data = { ...QUOTES[key] }
  if (key === 'custom_vendor' && product_name) data.name = product_name
  res.json(data)
})

// POST /card/generate
app.post('/card/generate', (req, res) => {
  const { amount_limit, vendor_id } = req.body
  const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min
  res.json({
    card_number:  `4111 ${rand(1000, 9999)} ${rand(1000, 9999)} ${rand(1000, 9999)}`,
    cvv:          `${rand(100, 999)}`,
    expiry:       '07/27',
    card_holder:  'Autonome Buyer Agent',
    status:       'ACTIVE',
    limit:        amount_limit,
    vendor_lock:  vendor_id,
  })
})

// ── MCP micro-compute endpoint ────────────────────────────────────────────────

const TASK_RESULTS = {
  search:    'Semantic matches found in AI payments corpus · sources indexed',
  summarize: 'Key insights extracted and compressed to summary block',
  classify:  'Intent classified: investment-research · Confidence: 0.97',
  translate: 'Executive summary translated to target language',
  embed:     '1536-dim vector generated · persisted to FAISS index',
}

app.post('/mcp/task', async (req, res) => {
  const { mandate_id, agent_id, task_type, rate } = req.body
  if (!MANDATES[mandate_id]) return res.status(404).json({ detail: 'Mandate not found' })

  const mandate = MANDATES[mandate_id]
  if (rate > mandate.max_budget) return res.status(400).json({ detail: 'Rate exceeds mandate cap' })

  if (SIMULATION_MODE) {
    if (SIM_BALANCES.buyer_agent < rate) return res.status(400).json({ detail: 'Insufficient balance' })
    SIM_BALANCES.buyer_agent    -= rate
    SIM_BALANCES.merchant_agent += rate
    return res.json({
      status: 'COMPLETED', agent_id,
      result: TASK_RESULTS[task_type] ?? 'Task completed',
      charged: rate, tx_hash: null, explorer_url: null, simulation: true,
      balances: await readBalances(),
    })
  }

  // On-chain: fire micro-transfer without waiting for receipt (too slow at $0.0001)
  try {
    const mAddr = merchantAddress()
    if (!mAddr) throw new Error('No merchant address configured')
    const txHash = await buyerWalletClient.writeContract({
      address: USDC_ADDRESS, abi: USDC_ABI,
      functionName: 'transfer', args: [mAddr, toUsdc(rate)],
    })
    console.log(`⚡ mcp/task ${agent_id} ${txHash}`)
    res.json({
      status: 'COMPLETED', agent_id,
      result: TASK_RESULTS[task_type] ?? 'Task completed',
      charged: rate, tx_hash: txHash, explorer_url: txUrl(txHash), simulation: false,
      balances: await readBalances(),
    })
  } catch (err) {
    res.status(400).json({ detail: err.shortMessage ?? err.message })
  }
})

// ── Return lifecycle endpoints ────────────────────────────────────────────────

// POST /return/initiate
app.post('/return/initiate', (req, res) => {
  const { mandate_id, vendor_id, amount } = req.body
  if (!MANDATES[mandate_id]) return res.status(404).json({ detail: 'Mandate not found' })

  const returnId = `RTN_${randomBytes(4).toString('hex').toUpperCase()}`
  RETURNS[returnId] = { mandate_id, vendor_id, amount, status: 'APPROVED', created_at: Date.now() }

  res.json({ return_id: returnId, status: 'APPROVED', policy: '30-day return window' })
})

// POST /return/label
app.post('/return/label', (req, res) => {
  const { return_id } = req.body
  if (!RETURNS[return_id]) return res.status(404).json({ detail: 'Return not found' })

  const carriers   = ['FedEx', 'UPS', 'USPS']
  const carrier    = carriers[Math.floor(Math.random() * carriers.length)]
  const trackingId = `${carrier.substring(0,3).toUpperCase()}${randomBytes(5).toString('hex').toUpperCase()}`

  RETURNS[return_id].tracking_id = trackingId
  RETURNS[return_id].carrier     = carrier

  res.json({ tracking_id: trackingId, carrier, label_code: return_id, estimated_days: 2 })
})

// POST /return/refund  — reverse settlement
app.post('/return/refund', async (req, res) => {
  const { return_id, mandate_id, amount, merchant_id } = req.body
  if (!RETURNS[return_id])  return res.status(404).json({ detail: 'Return not found' })
  if (!MANDATES[mandate_id]) return res.status(404).json({ detail: 'Mandate not found' })

  if (SIMULATION_MODE) {
    SIM_BALANCES.buyer_agent    += amount
    SIM_BALANCES.merchant_agent -= amount
    RETURNS[return_id].status    = 'REFUNDED'
    return res.json({ status: 'REFUNDED', tx_hash: null, explorer_url: null, simulation: true, balances: await readBalances() })
  }

  try {
    let txHash
    if (merchantWalletClient) {
      txHash = await merchantWalletClient.writeContract({
        address: USDC_ADDRESS, abi: USDC_ABI,
        functionName: 'transfer',
        args: [buyerAccount.address, toUsdc(amount)],
      })
    } else {
      // No merchant wallet — simulate refund balance only
      SIM_BALANCES.buyer_agent    += amount
      SIM_BALANCES.merchant_agent -= amount
      RETURNS[return_id].status    = 'REFUNDED'
      return res.json({ status: 'REFUNDED', tx_hash: null, simulation: true, balances: await readBalances() })
    }
    const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash, timeout: 60_000 })
    RETURNS[return_id].status = 'REFUNDED'
    res.json({ status: 'REFUNDED', tx_hash: txHash, explorer_url: txUrl(txHash), block: receipt.blockNumber.toString(), simulation: false, balances: await readBalances() })
  } catch (err) {
    res.status(400).json({ detail: err.shortMessage ?? err.message })
  }
})

// POST /reset
app.post('/reset', async (_req, res) => {
  Object.keys(MANDATES).forEach(k => delete MANDATES[k])
  Object.keys(RETURNS).forEach(k => delete RETURNS[k])
  if (SIMULATION_MODE) SIM_BALANCES = { buyer_agent: 5000.00, merchant_agent: 0.00 }
  res.json({ status: 'reset', balances: await readBalances() })
})

// GET /network  — surface chain info to UI
app.get('/network', (_req, res) => {
  res.json({
    mode:             SIMULATION_MODE ? 'simulation' : 'onchain',
    network:          SIMULATION_MODE ? 'simulation' : NETWORK,
    chain_id:         chain.id,
    usdc_contract:    USDC_ADDRESS,
    explorer:         EXPLORER,
    buyer_address:    SIMULATION_MODE ? null : buyerAccount?.address,
    merchant_address: SIMULATION_MODE ? null : merchantAddress(),
  })
})

// ── Start ─────────────────────────────────────────────────────────────────────

const PORT = process.env.PORT ?? 3001
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀  Agentic Payment Server  :${PORT}  (all interfaces)`)
  console.log(`🔒  Mode: ${SIMULATION_MODE ? 'SIMULATION (no .env keys)' : `ONCHAIN — Base ${NETWORK}`}`)
  if (!SIMULATION_MODE) console.log(`🔍  Explorer: ${EXPLORER}\n`)
})
