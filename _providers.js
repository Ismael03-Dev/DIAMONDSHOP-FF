const crypto = require("crypto");
const env = process.env;

const mtnBase = () => env.MOMO_BASE_URL || "https://sandbox.momodeveloper.mtn.com";
const mtnTarget = () => env.MOMO_TARGET_ENV || "sandbox";

async function mtnHeaders() {
  const basic = Buffer.from(`${env.MOMO_API_USER}:${env.MOMO_API_KEY}`).toString("base64");
  const common = { "Ocp-Apim-Subscription-Key": env.MOMO_SUBSCRIPTION_KEY, "X-Target-Environment": mtnTarget() };
  const r = await fetch(`${mtnBase()}/collection/token/`, { method: "POST", headers: { ...common, Authorization: `Basic ${basic}` } });
  const out = await r.json();
  if (!out.access_token) throw new Error("MTN token refusé");
  return { ...common, Authorization: `Bearer ${out.access_token}` };
}

const mtn = {
  async start(order) {
    const ref = crypto.randomUUID();
    const headers = await mtnHeaders();
    const r = await fetch(`${mtnBase()}/collection/v1_0/requesttopay`, {
      method: "POST",
      headers: { ...headers, "X-Reference-Id": ref, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: String(order.amount),
        currency: env.MOMO_CURRENCY || "EUR",
        externalId: ref,
        payer: { partyIdType: "MSISDN", partyId: order.msisdn },
        payerMessage: "HedgehogStore",
        payeeNote: `FF ${order.player} ${order.items}`.slice(0, 150)
      })
    });
    if (r.status !== 202) throw new Error(`MTN ${r.status} ${await r.text()}`);
    return { ref };
  },
  async status(order) {
    const headers = await mtnHeaders();
    const r = await fetch(`${mtnBase()}/collection/v1_0/requesttopay/${order.ref}`, { headers });
    const d = await r.json();
    if (d.status === "SUCCESSFUL") {
      const ok = Number(d.amount) >= order.amount && d.currency === (env.MOMO_CURRENCY || "EUR");
      return ok ? "paid" : "failed";
    }
    return d.status === "FAILED" ? "failed" : "pending";
  }
};

async function omToken() {
  const r = await fetch("https://api.orange.com/oauth/v3/token", {
    method: "POST",
    headers: { Authorization: env.OM_AUTH_HEADER, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials"
  });
  const out = await r.json();
  if (!out.access_token) throw new Error("Orange token refusé");
  return out.access_token;
}

const omUrl = path => `https://api.orange.com/orange-money-webpay/${env.OM_ENV || "dev"}/v1/${path}`;

const orange = {
  async start(order, origin) {
    const ref = `HS${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
    const token = await omToken();
    const r = await fetch(omUrl("webpayment"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        merchant_key: env.OM_MERCHANT_KEY,
        currency: env.OM_CURRENCY || "OUV",
        order_id: ref,
        amount: order.amount,
        return_url: `${origin}/paiement.html`,
        cancel_url: `${origin}/paiement.html?cancel=1`,
        notif_url: `${origin}/api/notif`,
        lang: "fr",
        reference: `FF ${order.player}`
      })
    });
    const out = await r.json();
    if (!out.payment_url || !out.pay_token) throw new Error(`Orange ${JSON.stringify(out)}`);
    return { ref, payToken: out.pay_token, link: out.payment_url };
  },
  async status(order) {
    const token = await omToken();
    const r = await fetch(omUrl("transactionstatus"), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: order.ref, amount: order.amount, pay_token: order.payToken })
    });
    const d = await r.json();
    if (d.status === "SUCCESS") return "paid";
    return d.status === "FAILED" || d.status === "EXPIRED" ? "failed" : "pending";
  }
};

module.exports = { providers: { "MTN Mobile Money": mtn, "Orange Money": orange } };
