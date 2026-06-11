from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uuid

app = FastAPI(title="Simulated Agentic Ledger")

# Allow your React web browser interface to talk to this backend securely
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MANDATES = {}
BALANCES = {"buyer_agent": 1000.00, "merchant_agent": 0.00}

class MandateSchema(BaseModel):
    max_budget: float
    vendor_id: str

class PaymentPayload(BaseModel):
    mandate_id: str
    amount: float
    merchant_id: str

class QuoteRequest(BaseModel):
    vendor_id: str
    product_name: str

class NegotiateRequest(BaseModel):
    mandate_id: str
    vendor_id: str
    original_price: float
    min_acceptable_price: float
    strategy: str  # "aggressive", "moderate", "passive"

@app.get("/balances")
def get_balances():
    return BALANCES

@app.post("/mandate/create")
def create_mandate(data: MandateSchema):
    mandate_id = f"mandate_{uuid.uuid4().hex[:8]}"
    MANDATES[mandate_id] = data.dict()
    return {"status": "signed", "mandate_id": mandate_id}

@app.post("/pay/execute")
def execute_payment(payload: PaymentPayload):
    if payload.mandate_id not in MANDATES:
        raise HTTPException(status_code=404, detail="Invalid tokenized mandate")
    
    mandate = MANDATES[payload.mandate_id]
    
    if payload.amount > mandate["max_budget"]:
        raise HTTPException(status_code=400, detail="Transaction exceeds mandate limit")
        
    if BALANCES["buyer_agent"] < payload.amount:
        raise HTTPException(status_code=400, detail="Insufficient simulated funds")
        
    BALANCES["buyer_agent"] -= payload.amount
    BALANCES["merchant_agent"] += payload.amount
    
    return {
        "status": "SETTLED", 
        "tx_id": uuid.uuid4().hex,
        "balances": BALANCES
    }

@app.post("/vendor/quote")
def get_vendor_quote(payload: QuoteRequest):
    quotes = {
        # B2B
        "aws_mock": {"name": "AWS Cloud Instance (t3.xlarge)", "price": 490.00, "min_price": 410.00, "rating": 4.9},
        "openai_mock": {"name": "OpenAI API Credits (Tier 3)", "price": 350.00, "min_price": 310.00, "rating": 4.8},
        "salesforce_mock": {"name": "Salesforce Seat Addon", "price": 600.00, "min_price": 550.00, "rating": 4.5},

        # Shopping
        "shopify_mock": {"name": "Braun Series 9 Electric Shaver (Shopify)", "price": 115.00, "min_price": 95.00, "rating": 4.7},
        "amazon_mock": {"name": "Braun Series 9 Electric Shaver (Amazon)", "price": 110.00, "min_price": 98.00, "rating": 4.6},

        # Concierge
        "luxury_scrape": {"name": "Hugo Boss Gala Suit & Tie Package", "price": 520.00, "min_price": 440.00, "rating": 4.9},
        "nordstrom_mock": {"name": "Nordstrom Retail Tuxedo Package", "price": 540.00, "min_price": 480.00, "rating": 4.8},

        # Replenishment
        "adyen_subscription": {"name": "Organic Espresso Beans (3x 1kg Bundle)", "price": 110.00, "min_price": 85.00, "rating": 4.8},
        "stripe_billing": {"name": "Stripe Auto-reorder Espresso Beans", "price": 105.00, "min_price": 90.00, "rating": 4.7},

        # x.402 Micropayment APIs (price = per-call rate)
        "market_data_api": {"name": "Real-time Market Data Feed (x.402)", "price": 0.005, "min_price": 0.005, "rating": 4.9},
        "ai_inference_api": {"name": "AI Inference API Call (x.402)", "price": 0.010, "min_price": 0.010, "rating": 4.8},

        # IoT / Device Payments (fixed rate, no negotiation)
        "ev_charging": {"name": "EV Charge Top-up (30 kWh)", "price": 18.50, "min_price": 18.50, "rating": 4.7},
        "iot_bandwidth": {"name": "IoT Bandwidth Package (1 GB)", "price": 12.00, "min_price": 12.00, "rating": 4.6},

        # Custom
        "custom_vendor": {"name": payload.product_name or "Custom API License", "price": 480.00, "min_price": 420.00, "rating": 4.2}
    }
    vendor = payload.vendor_id if payload.vendor_id in quotes else "custom_vendor"
    data = quotes[vendor].copy()
    if vendor == "custom_vendor" and payload.product_name:
        data["name"] = payload.product_name
    return data

@app.post("/agent/negotiate")
def agent_negotiate(payload: NegotiateRequest):
    if payload.mandate_id not in MANDATES:
        raise HTTPException(status_code=404, detail="Invalid tokenized mandate")
    
    mandate = MANDATES[payload.mandate_id]
    max_budget = mandate["max_budget"]
    
    history = []
    current_price = payload.original_price
    min_price = payload.min_acceptable_price
    strategy = payload.strategy
    
    history.append({
        "sender": "merchant",
        "message": f"Initial quote for {payload.vendor_id}: ${current_price:.2f}."
    })
    
    # Negotiation turns
    if current_price <= max_budget:
        target_discount = 0.15 if strategy == "aggressive" else 0.05
        buyer_offer = max(min_price, current_price * (1 - target_discount))
        history.append({
            "sender": "buyer",
            "message": f"We notice the price is ${current_price:.2f}. As an automated agent with a pre-approved mandate, we can settle immediately if you accept ${buyer_offer:.2f}."
        })
    else:
        buyer_offer = max(min_price, max_budget * 0.95)
        history.append({
            "sender": "buyer",
            "message": f"Our mandate has a strict cryptographic budget cap of ${max_budget:.2f}. We cannot approve ${current_price:.2f}. Can you meet us at ${buyer_offer:.2f}?"
        })
        
    if buyer_offer >= min_price:
        if strategy == "aggressive":
            agreed_price = max(min_price, buyer_offer + (current_price - buyer_offer) * 0.2)
            history.append({
                "sender": "merchant",
                "message": f"Understood. We can offer a volume discount. Our counter-proposal is ${agreed_price:.2f}."
            })
        else:
            agreed_price = max(min_price, buyer_offer + (current_price - buyer_offer) * 0.4)
            history.append({
                "sender": "merchant",
                "message": f"We can't go that low, but we can offer a mid-point of ${agreed_price:.2f}."
            })
    else:
        agreed_price = min_price
        history.append({
            "sender": "merchant",
            "message": f"That is below our cost threshold. The absolute lowest we can support is ${min_price:.2f}."
        })
        
    success = False
    final_price = agreed_price
    
    if final_price <= max_budget:
        success = True
        history.append({
            "sender": "buyer",
            "message": f"Final evaluation: Agreed price of ${final_price:.2f} is within mandate threshold (${max_budget:.2f}). Proceeding to settlement."
        })
    else:
        history.append({
            "sender": "buyer",
            "message": f"Final evaluation: Best offer of ${final_price:.2f} exceeds mandate threshold (${max_budget:.2f}). Transaction flagged for policy violation."
        })
        
    return {
        "success": success,
        "final_price": final_price,
        "history": history
    }

class CardGenerationRequest(BaseModel):
    mandate_id: str
    amount_limit: float
    vendor_id: str

@app.post("/card/generate")
def generate_virtual_card(payload: CardGenerationRequest):
    # Generate mock card numbers dynamically
    import random
    card_number = f"4111 {random.randint(1000, 9999)} {random.randint(1000, 9999)} {random.randint(1000, 9999)}"
    cvv = f"{random.randint(100, 999)}"
    expiry = "07/26"
    
    card_data = {
        "card_number": card_number,
        "cvv": cvv,
        "expiry": expiry,
        "card_holder": "Autonome Buyer Agent",
        "status": "ACTIVE",
        "limit": payload.amount_limit,
        "vendor_lock": payload.vendor_id
    }
    return card_data

@app.post("/agent/credential")
def generate_agent_credential():
    import hashlib
    seed = uuid.uuid4().hex
    did_hash = hashlib.sha256(seed.encode()).hexdigest()
    return {
        "did": f"did:ap4m:{did_hash}",
        "chain": "base",
        "status": "VERIFIED",
        "credential_hash": f"0x{did_hash[:40]}"
    }

@app.post("/reset")
def reset_balances():
    global BALANCES, MANDATES
    BALANCES = {"buyer_agent": 1000.00, "merchant_agent": 0.00}
    MANDATES = {}
    return {"status": "reset", "balances": BALANCES}


