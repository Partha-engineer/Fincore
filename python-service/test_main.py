from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_decimal_fee_calculation():
    response = client.post("/calculate", json={"amount": "10.005", "fee_rate": "0.10"})
    assert response.status_code == 200
    assert response.json()["fee"] == "1.00"
    assert response.json()["total"] == "11.01"


def test_negative_amount_is_rejected():
    response = client.post("/calculate", json={"amount": "-1", "fee_rate": "0.01"})
    assert response.status_code == 400


def test_reconciliation_detects_difference():
    response = client.post("/reconcile", json={"provider_amount": "25.00", "ledger_amount": "24.50"})
    assert response.status_code == 200
    assert response.json()["matched"] is False
    assert response.json()["difference"] == "0.50"
