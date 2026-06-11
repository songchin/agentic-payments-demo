# Agentic Payments Demo

## What Are Agentic Payments?

Agentic payments (also called machine-to-machine or M2M payments) are transactions that are **initiated, negotiated, and executed autonomously by AI agents or connected software** — without a human clicking "pay" at the point of sale. The agent acts on behalf of a user or organization, operating within pre-authorized rules (mandates, spend caps, vendor locks).

---

## Key Industry Protocols This Demo References

### AP4M — Agent Pay for Machines (Mastercard)
Launched June 10, 2026 by Mastercard. An open protocol enabling AI agents to transact at machine speed — including micropayments worth fractions of a cent.

**The 4-pillar flow AP4M defines:**

| Pillar | What it means |
|---|---|
| **Credential** | The agent has a verifiable identity stored on-chain (Polygon, Solana, Base) |
| **Permission** | The user/org pre-authorizes what the agent is allowed to spend and where |
| **Transact** | Agent executes purchases across card rails, account rails, or stablecoin |
| **Settle** | Final settlement in fiat or stablecoin, near-instant |

Partners at launch: Coinbase, Adyen, Stripe, Cloudflare, XRP Ledger, and 27 others.

**This demo simulates:** Credential (mandate token), Permission (budget cap + vendor lock), Transact (negotiation + VCC issuance), Settle (ledger debit/credit).

---

### x.402 — HTTP-Native Payment Protocol (Coinbase, open standard)
An open-source protocol that activates the dormant HTTP `402 Payment Required` status code, enabling AI agents to pay for APIs and data sources inline, without accounts or logins.

**The x.402 flow:**

```
Agent → GET /resource
Server ← 402 Payment Required  { payment_instructions }
Agent signs stablecoin tx (USDC on Base, Solana, Polygon, etc.)
Agent → GET /resource  + X-Payment: <proof>
Server verifies on-chain → returns data
```

- Micropayments as low as **$0.001**, sub-second settlement
- Chain-agnostic: Base, Solana, Ethereum, Polygon, Starknet
- V2 (Dec 2025) adds pluggable facilitators for legacy rails (ACH, SEPA, card)
- Used inside Google's Agent Payments Protocol (AP2)

**This demo simulates:** The 402 challenge-response as the M2M handshake in the ProtocolBar (HANDSHAKE_INIT → CHALLENGE_VERIFIED → M2M_TUNNEL_SECURED).

---

### Visa Intelligent Commerce (VIC)
Visa's framework for agent-driven card payments. Key features:
- **Tokenized Virtual Cards (VCC)**: single-use cards issued per transaction, vendor-locked, amount-capped
- **Spend Controls**: cryptographic policy limits on what agents can authorize
- **Trusted Agent Protocol**: open framework to distinguish legitimate AI agents from malicious bots
- Pilot partners include AWS, Highnote, Mesh, Payabli; broader rollout in 2026

**This demo simulates:** VCC issuance with vendor lock and amount cap, FROZEN/USED card state after settlement.

---

## What This Demo Shows

This sandbox walks through a complete agentic payment lifecycle:

```
[Human sets policy] → [Agent signs mandate] → [Agent queries vendor]
→ [Agent negotiates price] → [HITL gate if needed] → [VCC issued]
→ [Payment settled] → [Card frozen]
```

### Step-by-Step Flow

1. **Mandate Signing** — User pre-authorizes a budget cap and vendor target. This is the "permission" layer in AP4M. The agent gets a mandate token it must present for every downstream action.

2. **Vendor Quote Discovery** — Agent queries the vendor API node for a catalog price. In x.402, this is analogous to the agent hitting an endpoint and receiving pricing metadata in the response.

3. **Price Bargaining Loop** — Agent autonomously runs up to 10 counter-offer rounds using a configurable strategy (aggressive, moderate, passive). The merchant converges toward its minimum acceptable price.

4. **Human-in-the-Loop (HITL) Gate** — If the agreed price exceeds the automatic approval threshold, the workflow pauses and requires a supervisor signature. This mirrors Visa's Trusted Agent Protocol and AP4M's permissioning controls — not every agent action is fully autonomous.

5. **Virtual Card Issuance** — A single-use Visa VCC is generated, locked to the specific vendor and capped at the exact negotiated amount. Cannot be used elsewhere.

6. **Settlement & Card Freeze** — Payment executes against the ledger. The VCC is immediately frozen to prevent reuse or leakage.

---

## Use Cases Demonstrated

| Scenario | What the agent does | Key governance pattern |
|---|---|---|
| **B2B Procurement** | Provisions cloud/SaaS licenses autonomously (AWS, OpenAI, Salesforce) | Strict budget cap, HITL above threshold |
| **Autonomous Shopping** | Finds best deal across Shopify/Amazon nodes, negotiates price | Aggressive bargaining, VCC checkout |
| **Concierge** | Scrapes luxury inventory, verifies sizing, coordinates purchase | Moderate strategy, supervisor approval |
| **Replenishment** | Triggers re-order when household supplies run low, bids across subscription nodes | Aggressive strategy, recurring mandate pattern |

---

## Improvement Roadmap (Planned)

### Align More Closely with AP4M
- Add **agent identity / credential** display — show the agent's on-chain DID or credential hash before the mandate step
- Show the 4 AP4M pillars explicitly as pipeline stages (Credential → Permission → Transact → Settle)
- Add **stablecoin settlement toggle** (USDC) alongside fiat, matching AP4M's multi-rail settlement

### Align More Closely with x.402
- Simulate the **402 challenge-response** more explicitly: show the server returning `402 Payment Required` with a payment header, and the agent attaching a payment proof header before retrying
- Add a **pay-per-API-call** use case: agent calling an AI data API that charges $0.001 per request (true x.402 micropayment pattern)

### New Use Cases
- **IoT / Device Payments**: smart device autonomously pays for bandwidth, compute, or energy top-up — pure machine-to-machine, no human delegate
- **Agent-to-Agent Payments**: one AI sub-agent paying another for a specialist task (e.g., a research agent paying a data agent for a premium dataset)

### Trust & Governance Improvements
- **Agent Identity Panel**: display the agent's credential, what it is authorized to do, and its audit trail
- **Policy Violation Logging**: clearly surface when and why a transaction is blocked, not just that it failed
- **Multi-signature mandate**: require 2-of-3 approvers to authorize transactions above a higher threshold

---

## Tech Stack

| Layer | Technology |
|---|---|
| Backend API | Python, FastAPI, Pydantic |
| Frontend | React 18, Vite |
| Payment Simulation | In-memory ledger (no real money) |
| Protocol References | AP4M (Mastercard), x.402 (Coinbase/open), Visa Intelligent Commerce |

---

## Sources

- [Mastercard Launches Agent Pay for Machines (AP4M)](https://ffnews.com/newsarticle/paytech/mastercard-launches-agent-pay-for-machines-to-unlock-super-fast-always-on-payments) — June 10, 2026
- [Mastercard AP4M + Crypto Partners](https://thedefiant.io/converge/tradfi-and-fintech/mastercard-agent-pay-machines-ap4m-ai-agents-crypto-partners)
- [x402 Protocol Whitepaper](https://www.x402.org/x402-whitepaper.pdf)
- [x402 Explained — Allium](https://www.allium.so/blog/x402-explained-the-internet-native-payments-standard-for-apis-data-and-agent-commerce/)
- [AI Agents That Pay for Themselves — Nodit](https://blog.nodit.io/ai-agents-that-pay-for-themselves-how-the-x402-protocol-works/)
- [Visa Intelligent Commerce](https://corporate.visa.com/en/products/intelligent-commerce.html)
- [Visa Completes Secure AI Transactions](https://usa.visa.com/about-visa/newsroom/press-releases.releaseId.21961.html)
