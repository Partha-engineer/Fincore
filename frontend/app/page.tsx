"use client";

import { useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function Home() {
  const [token, setToken] = useState("");
  const [wallet, setWallet] = useState<{ balance: number; currency: string } | null>(null);
  const [beneficiaries, setBeneficiaries] = useState<Array<{ id: string; name: string }>>([]);
  const [transfers, setTransfers] = useState<Array<{ id: string; amount: number; status: string }>>([]);
  const [name, setName] = useState("");
  const [beneficiaryId, setBeneficiaryId] = useState("");
  const [amount, setAmount] = useState("25");
  const [message, setMessage] = useState("Sign in to start.");

  async function login() {
    const response = await fetch(`${API}/api/auth/demo-login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "customer" })
    });
    const body = await response.json();
    setToken(body.data.token);
    setMessage("Signed in with a simulated customer account.");
  }

  useEffect(() => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    fetch(`${API}/api/wallets`, { headers }).then(r => r.json()).then(b => setWallet(b.data[0]));
    fetch(`${API}/api/beneficiaries`, { headers }).then(r => r.json()).then(b => setBeneficiaries(b.data));
    fetch(`${API}/api/transfers`, { headers }).then(r => r.json()).then(b => setTransfers(b.data));
  }, [token]);

  async function addBeneficiary() {
    const response = await fetch(`${API}/api/beneficiaries`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name })
    });
    const body = await response.json();
    if (response.ok) {
      setBeneficiaries(items => [...items, body.data]);
      setBeneficiaryId(body.data.id);
      setName("");
      setMessage("Beneficiary added.");
    } else setMessage(body.error.message);
  }

  async function transfer() {
    const response = await fetch(`${API}/api/transfers`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "Idempotency-Key": `demo-${Date.now()}`
      },
      body: JSON.stringify({ beneficiaryId, amount })
    });
    const body = await response.json();
    if (response.ok) {
      setTransfers(items => [body.data, ...items]);
      setMessage("Simulated transfer completed.");
      fetch(`${API}/api/wallets`, { headers: { Authorization: `Bearer ${token}` } })
        .then(r => r.json()).then(b => setWallet(b.data[0]));
    } else setMessage(body.error.message);
  }

  return (
    <main className="shell">
      <header className="top">
        <div>
          <div className="brand">FinCore</div>
          <div className="muted">Simulated digital wallet</div>
        </div>
        <button className="secondary" onClick={login}>Demo sign in</button>
      </header>

      <div className="grid">
        <section className="card">
          <div className="muted">Available balance</div>
          <div className="balance">${wallet?.balance?.toFixed(2) ?? "0.00"} {wallet?.currency ?? "USD"}</div>
          <div className="notice">{message}</div>
        </section>

        <section className="card">
          <strong>Beneficiaries</strong>
          <div className="form">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Beneficiary name" />
            <button onClick={addBeneficiary} disabled={!token}>Add beneficiary</button>
          </div>
        </section>

        <section className="card">
          <strong>Transfer</strong>
          <div className="form">
            <select value={beneficiaryId} onChange={e => setBeneficiaryId(e.target.value)}>
              <option value="">Choose beneficiary</option>
              {beneficiaries.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <input value={amount} onChange={e => setAmount(e.target.value)} type="number" min="0.01" />
            <button onClick={transfer} disabled={!token || !beneficiaryId}>Send simulated funds</button>
          </div>
        </section>
      </div>

      <section className="card" style={{ marginTop: 16 }}>
        <strong>Recent transfers</strong>
        {transfers.length === 0 ? <p className="muted">No transfers yet.</p> : (
          <table className="table">
            <thead><tr><th>ID</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>{transfers.map(item => (
              <tr key={item.id}><td>{item.id}</td><td>${item.amount.toFixed(2)}</td><td>{item.status}</td></tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </main>
  );
}
