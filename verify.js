const { PRODUCTS } = require("./_catalog");
const { providers } = require("./_providers");
const { read } = require("./_order");

module.exports = async (req, res) => {
  const order = read(req.query.order);
  if (!order) return res.status(400).json({ error: "Commande invalide ou expirée" });
  try {
    const state = await providers[order.operator].status(order);
    const items = order.items.split(",").map(x => x.split(":")).filter(([id]) => PRODUCTS[id])
      .map(([id, qty]) => ({ name: PRODUCTS[id].name, qty: Number(qty) }));
    return res.status(200).json({ state, ref: order.ref, amount: order.amount, player: order.player, operator: order.operator, items });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ error: "Vérification impossible" });
  }
};
