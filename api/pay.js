const { PRODUCTS, PAYABLE, DIAL } = require("./_catalog");
const { providers } = require("./_providers");
const { sign } = require("./_order");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  if (!process.env.ORDER_SECRET) return res.status(500).json({ error: "Paiement non configuré" });

  let b = req.body || {};
  if (typeof b === "string") {
    try { b = JSON.parse(b); } catch { b = {}; }
  }

  const provider = providers[b.operator];
  if (!provider || !(PAYABLE[b.operator] || []).includes(b.country)) return res.status(400).json({ error: "Opérateur ou pays non pris en charge" });
  if (!/^\d{6,14}$/.test(b.player || "")) return res.status(400).json({ error: "ID joueur invalide" });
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

  let msisdn = b.phone.replace(/\D/g, "");
  if (msisdn.length <= 9) msisdn = DIAL[b.country] + msisdn;

  const order = { operator: b.operator, amount, items: parts.join(","), player: b.player, msisdn };
  try {
    const started = await provider.start(order, `https://${req.headers.host}`);
    const { link, ...kept } = started;
    return res.status(200).json({ order: sign({ ...order, ...kept, country: b.country }), link: link || null, test: order.operator === "MTN Mobile Money" && (process.env.MOMO_TARGET_ENV || "sandbox") === "sandbox" });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Le paiement n'a pas pu être créé" });
  }
};
