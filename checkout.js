const { PRODUCTS, CURRENCY } = require("./_catalog");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  const key = process.env.FLW_SECRET_KEY;
  if (!key) return res.status(500).json({ error: "Paiement non configuré" });

  let b = req.body || {};
  if (typeof b === "string") {
    try { b = JSON.parse(b); } catch { b = {}; }
  }

  const currency = CURRENCY[b.country];
  if (!currency) return res.status(400).json({ error: "Pays non pris en charge" });
  if (!/^\d{6,14}$/.test(b.player || "")) return res.status(400).json({ error: "ID joueur invalide" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email || "")) return res.status(400).json({ error: "E-mail invalide" });
  if (!/^[+\d][\d\s-]{6,16}$/.test(b.phone || "")) return res.status(400).json({ error: "Numéro invalide" });

  let amount = 0;
  const parts = [];
  for (const it of Array.isArray(b.items) ? b.items : []) {
    const product = PRODUCTS[it.id];
    const qty = Number(it.qty);
    if (!product || !Number.isInteger(qty) || qty < 1 || qty > 20) return res.status(400).json({ error: "Panier invalide" });
    amount += product.price * qty;
    parts.push(`${it.id}:${qty}`);
  }
  if (!amount) return res.status(400).json({ error: "Panier vide" });

  const txRef = `HS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  try {
    const r = await fetch("https://api.flutterwave.com/v3/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        tx_ref: txRef,
        amount,
        currency,
        redirect_url: `https://${req.headers.host}/paiement.html`,
        payment_options: "mobilemoneyfranco",
        customer: { email: b.email, phonenumber: b.phone, name: `Joueur ${b.player}` },
        customizations: { title: "HedgehogStore", description: "Recharge Free Fire" },
        meta: { player: b.player, items: parts.join(","), operator: String(b.operator || ""), country: b.country }
      })
    });
    const out = await r.json();
    if (out.status !== "success" || !out.data || !out.data.link) {
      console.error("Flutterwave", JSON.stringify(out));
      return res.status(502).json({ error: "Le paiement n'a pas pu être créé" });
    }
    return res.status(200).json({ link: out.data.link, ref: txRef });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Service de paiement injoignable" });
  }
};
