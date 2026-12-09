const { PRODUCTS } = require("./_catalog");

const readMeta = meta => {
  if (Array.isArray(meta)) return Object.fromEntries(meta.map(m => [m.metaname, m.metavalue]));
  return meta || {};
};

module.exports = async (req, res) => {
  const key = process.env.FLW_SECRET_KEY;
  if (!key) return res.status(500).json({ error: "Paiement non configuré" });
  const ref = String(req.query.tx_ref || "");
  if (!/^HS-[A-Za-z0-9-]{6,40}$/.test(ref)) return res.status(400).json({ error: "Référence invalide" });

  try {
    const r = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(ref)}`, {
      headers: { Authorization: `Bearer ${key}` }
    });
    const out = await r.json();
    if (out.status !== "success" || !out.data) return res.status(200).json({ state: "none", ref });

    const d = out.data;
    const meta = readMeta(d.meta);
    const items = String(meta.items || "").split(",").map(x => x.split(":")).filter(([id]) => PRODUCTS[id])
      .map(([id, qty]) => ({ name: PRODUCTS[id].name, qty: Number(qty), price: PRODUCTS[id].price }));
    const expected = items.reduce((s, i) => s + i.price * i.qty, 0);

    let state = "pending";
    if (d.status === "successful") state = expected > 0 && Number(d.amount) >= expected ? "paid" : "failed";
    else if (d.status === "failed" || d.status === "cancelled") state = "failed";

    return res.status(200).json({ state, ref, amount: expected, currency: d.currency, player: String(meta.player || ""), operator: String(meta.operator || ""), items });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Vérification impossible" });
  }
};
