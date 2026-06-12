# Agentic Payments Demo — System Blueprint

## What this app is

Live sandbox demonstrating AI agents handling payments autonomously — no human clicking "pay now." Agents hold cryptographic spending mandates, negotiate price with vendor agents, and settle via virtual card or USDC. Human intervention only triggers when policy rules say so.

This is a pitch tool, proof-of-concept, and reference implementation simultaneously.

---

## The Four Pillars

### 1. Bargaining Loop
Buyer agent runs an iterative counter-offer loop with a vendor agent (max 10 attempts). Merchant price drops toward `min_price`; buyer climbs toward `maxBudget`. Loop terminates when offers cross or merchant drops below budget cap.

- **Code:** `App.jsx:445–499` — negotiation loop
- **Strategy modes:** aggressive (push to floor) · moderate (volume discount) · passive (accept ask)
- **State:** `negotiationAttemptCount`, `showRetryPrompt`, `lastMerchantCounter`
- **Rule:** Never rewrite this loop. Extend via strategy params only.

### 2. Mandate Layer
Programmable permission slip with hard parameters enforced at two levels:
- **Off-chain gate (fast):** `MANDATES[id]` checked before any transfer — instant rejection if over cap
- **On-chain gate (trustless):** `USDC.approve(merchantAddr, maxBudget)` called at mandate creation — USDC contract itself enforces limit

- **Code:** `App.jsx:348–367` (frontend call) · `server/index.js:160–202` (endpoint + approve())
- **Fields:** `max_budget`, `vendor_id`, `approve_tx`
- **Rule:** Both gates must fire on every mandate. Never bypass on-chain approve() for simulation shortcuts.

### 3. Human Gate (HITL)
Interrupt handler that pauses execution and demands supervisor signature if `agreedPrice > hitlThreshold`. Not a failure state — a governance checkpoint.

- **Code:** `App.jsx:506–530` (threshold check) · `App.jsx:656–677` (approval handler) · `App.jsx:1081–1127` (modal JSX)
- **State:** `showHITL`, `pendingPayment`, `hitlThreshold`
- **Rule:** Never auto-approve HITL. The pause is the feature.

### 4. VCC Settlement
Single-use virtual card issued at exact post-negotiation amount, locked to that vendor, frozen the instant it processes. No leakage possible.

- **Code:** `App.jsx:557–654` (`generateCardAndSettle()`) · `server/index.js:291–304` (card endpoint)
- **State:** `virtualCard` — {card_number, cvv, expiry, limit, vendor_lock, status}
- **Freeze:** `setVirtualCard(prev => ({ ...prev, status: 'FROZEN / USED' }))` fires immediately post-settlement
- **Rule:** Card must always be frozen after use. Amount must always equal exact negotiated price. Never reuse a card object across transactions.

---

## Development Philosophies

- **Delegated authority first.** Focus on automated settlement, machine wallets, delegated spending parameters — not human checkout flows.
- **Respect the state machine.** `currentStep` (0=Idle · 1=Mandate · 2=Quote · 3=Negotiate · 4=Settle · -1=Failed) is the source of truth. Don't skip steps or mutate it from outside `triggerAgenticWorkflow`.
- **State integrity.** VCC tokens are single-use, TTL-bound, tied to exact post-negotiation cent amount. `vendor_lock` enforces merchant exclusivity.
- **No silent bypasses.** Simulation mode is acceptable but must be explicit — never silently skip on-chain logic without a logged warning.

---

## Architecture

```
frontend/src/
  App.jsx              — 1134 lines. All state, all workflow logic, all UI.
  App.css              — 3-column fixed-height layout
  components/
    ProtocolBar.jsx    — x.402 6-step protocol state indicator
    AgentThought.jsx   — Agent reasoning feed (plan/observe/decide)

server/
  index.js             — 334 lines. Express + viem. All 8 endpoints.
  package.json         — viem, express, cors, dotenv
  .env.example         — BUYER_PRIVATE_KEY, MERCHANT_ADDRESS, BASE_RPC_URL
  setup-wallets.js     — Generates test wallet keypairs

ecosystem.config.cjs   — PM2 config (both servers auto-start on boot)
```

### Server endpoints
| Route | Purpose |
|-------|---------|
| `GET  /balances` | On-chain USDC balanceOf or sim floats |
| `POST /agent/credential` | Issue agent DID (did:pkh:eip155) |
| `POST /mandate/create` | Off-chain cap + USDC.approve() |
| `POST /pay/execute` | Off-chain check + transferFrom/transfer |
| `POST /vendor/quote` | Return quote from catalogue |
| `POST /card/generate` | Issue single-use VCC |
| `POST /reset` | Clear mandates + reset sim balances |
| `GET  /network` | Chain info, explorer URL, wallet addresses |

### Chain config
- **Testnet:** Base Sepolia — `0x036CbD53842c5426634e7929541eC2318f3dCF7e` (USDC)
- **Mainnet:** Base — `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (USDC)
- **Simulation mode:** No `.env` keys → in-memory float ledger, same UI behaviour

---

## Use Cases (current — 6, expanding to 8)

| ID | Title | Pattern |
|----|-------|---------|
| `shopping` | Autonomous Shopping | Negotiate |
| `concierge` | Visual Styling | Negotiate |
| `replenishment` | Auto-Replenishment | Negotiate |
| `b2b` | B2B Procurement | Negotiate + HITL |
| `micropayment` | API Micropayments (x.402) | Per-call micropay |
| `iot` | IoT Device Payments | Fixed-rate M2M |

**Expanding to (approved, pending build):**
- `concert` — Concert & Event Tickets (Consumer · Time-sensitive · A2A)
- `luxury` — Luxury Goods Marketplace (Consumer · Escrow · Auth-gated)
- `supply-chain` — Supply Chain Procurement (B2B · A2A)
- `corporate-travel` — Corporate Travel Management (Corp · B2B)
- `healthcare` — Healthcare Claims Processing (B2B · A2A)
- `freight` — Freight & Logistics Bidding (B2B · A2A)
- `ai-marketplace` — AI Services Marketplace (A2A · x.402)
- `energy` — Energy Grid Micropayments (IoT · M2M)

---

## Market Expansion Roadmap

### Phase 1 — Multi-Merchant Cart Aggregation ("Taco Night")
Split a single human intent into parallel checkouts across multiple vendor API gateways simultaneously using a shared Agent Cross-Commerce Protocol (ACP) token. One mandate → fan out to N vendors → aggregate result.

**New surfaces needed:**
- `POST /cart/create` — bundle N vendor intents under one ACP token
- `POST /cart/execute` — parallel mandate execution across vendors
- Frontend: multi-vendor cart view, parallel pipeline indicators

### Phase 2 — Post-Purchase Lifecycle Automation
Reverse-settlement loop where consumer agent auto-initiates return, fetches API return label from merchant agent, tracks return, confirms token-matched refund hits the VCC.

**New surfaces needed:**
- `POST /return/initiate` — reverse settlement trigger
- `POST /return/label` — merchant agent issues return label
- `GET  /return/status` — track + confirm refund match

### Phase 3 — High-Frequency Micro-Compute Interoperability
MCP sub-agent micro-transactions handling sub-penny streams ($0.0001/task) via native machine wallets. Extends x.402 loop with MCP tool-call payment hooks.

**New surfaces needed:**
- MCP server wrapping existing endpoints (`caveman-shrink` pattern)
- Sub-agent wallet pool (HD wallet derivation per agent)
- Streaming micro-settlement accumulator

---

## Rules for future Claude sessions

1. Always read this file before modifying any payment logic.
2. Map changes to one of the four pillars before touching code.
3. Never rewrite the bargaining loop, HITL handler, or VCC freeze logic.
4. New use cases go in `USE_CASE_CONFIGS` — never branch the workflow state machine.
5. New server endpoints must respect dual mandate enforcement (off-chain + on-chain).
6. PM2 manages both servers — use `pm2 restart all` after backend changes, `pm2 logs` to debug.
7. Revert point for layout redesign: `git reset --hard e71877d`
