const CONFIG = {
  whatsapp: "237692426260",
  mode: "api",
  confirmNumber: "+237682671829",
  apiOperators: ["MTN Mobile Money"],
  payNumbers: { "MTN Mobile Money": "+237682671829", "Orange Money": "+237692426260" },
  payments: { "MTN Mobile Money": ["Cameroun"], "Orange Money": ["Cameroun"] },
  packImage: "https://i.ibb.co/JWK7Bfw4/e13a41e2d42b.jpg",
  subImage: "https://i.ibb.co/B2W0qXCQ/799c595e1ba2.jpg",
  packs: [
    { id: "d1", name: "100 + 10 diamants", price: 700 },
    { id: "d2", name: "210 + 31 diamants", price: 1350 },
    { id: "d3", name: "530 + 83 diamants", price: 3300 },
    { id: "d4", name: "1060 + 108 diamants", price: 6300, badge: "Populaire" },
    { id: "d5", name: "2200 + 220 diamants", price: 12700 }
  ],
  subs: [
    { id: "w", name: "Abonnement hebdomadaire (7 jours)", price: 1500 },
    { id: "m", name: "Abonnement mensuel (30 jours)", price: 6500 }
  ],
  operators: {
    "Orange Money": ["Côte d'Ivoire","Sénégal","Mali","Burkina Faso","Cameroun","Guinée","Niger","RD Congo","Madagascar","Sierra Leone","Liberia","Centrafrique","Botswana","Maurice"],
    "MTN Mobile Money": ["Cameroun","Côte d'Ivoire","Bénin","Congo-Brazzaville","Ghana","Guinée","Nigeria","Ouganda","Rwanda","Zambie","Liberia","Eswatini","Afrique du Sud"]
  }
};
