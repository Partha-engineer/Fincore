from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="FinCore Risk and Calculation Service", version="1.0.0")


class TransferCalculation(BaseModel):
    amount: str
    fee_rate: str = "0.01"
    risk_score: int = Field(default=10, ge=0, le=100)


class Reconciliation(BaseModel):
    provider_amount: str
    ledger_amount: str


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/calculate")
def calculate(body: TransferCalculation):
    try:
        amount = Decimal(body.amount)
        fee_rate = Decimal(body.fee_rate)
    except InvalidOperation as exc:
        raise HTTPException(status_code=400, detail="Invalid decimal value") from exc

    if amount <= 0 or fee_rate < 0:
        raise HTTPException(status_code=400, detail="Amount and fee rate must be valid")

    fee = (amount * fee_rate).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    total = (amount + fee).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    return {"amount": str(amount), "fee": str(fee), "total": str(total), "risk_score": body.risk_score}


@app.post("/reconcile")
def reconcile(body: Reconciliation):
    try:
        provider = Decimal(body.provider_amount)
        ledger = Decimal(body.ledger_amount)
    except InvalidOperation as exc:
        raise HTTPException(status_code=400, detail="Invalid decimal value") from exc

    return {
        "matched": provider == ledger,
        "difference": str((provider - ledger).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))
    }


@app.post("/risk")
def risk(body: TransferCalculation):
    level = "low"
    if body.risk_score >= 70:
        level = "high"
    elif body.risk_score >= 40:
        level = "medium"
    return {"risk_score": body.risk_score, "level": level}
