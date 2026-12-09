const PRODUCTS = {
  d1: { name: "100 + 10 diamants", price: 700 },
  d2: { name: "210 + 31 diamants", price: 1350 },
  d3: { name: "530 + 83 diamants", price: 3300 },
  d4: { name: "1060 + 108 diamants", price: 6300 },
  d5: { name: "2200 + 220 diamants", price: 12700 },
  w: { name: "Abonnement hebdomadaire (7 jours)", price: 1500 },
  m: { name: "Abonnement mensuel (30 jours)", price: 6500 }
};

const PAYABLE = {
  "MTN Mobile Money": ["Cameroun"],
  "Orange Money": ["Cameroun"]
};

const DIAL = { "Cameroun": "237" };

module.exports = { PRODUCTS, PAYABLE, DIAL };
