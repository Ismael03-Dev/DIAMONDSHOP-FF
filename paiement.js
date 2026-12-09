const $ = s => document.querySelector(s);
const box = $("#result");
const money = n => n.toLocaleString("fr-FR") + " F CFA";
let tries = 0;
let order = "";
try { order = localStorage.getItem("order") || ""; } catch {}

function waLink(d) {
  const lines = d.items.map(i => `• ${i.qty} x ${i.name}`);
  const text = ["*Paiement HedgehogStore*", ...lines, `Total : ${money(d.amount)}`, `ID Free Fire : ${d.player}`, `Référence : ${d.ref}`].join("\n");
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
}

function failed(text) {
  box.innerHTML = `<h1>Paiement non abouti</h1><p>${text}</p><a class="btn main" href="index.html#diamants">Retour à la boutique</a>`;
}

function show(d) {
  if (d.state === "paid") {
    try { localStorage.removeItem("cart"); localStorage.removeItem("order"); } catch {}
    box.innerHTML = `<svg class="ico check big" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>
      <h1>Paiement confirmé</h1>
      <p>${d.items.map(i => `${i.qty} x ${i.name}`).join("<br>")}</p>
      <p><b>${money(d.amount)}</b><br>ID Free Fire : ${d.player}<br>Référence : ${d.ref}</p>
      <p>Vos diamants sont envoyés sur votre compte, en général sous 10 minutes. Une question ? Écrivez-nous avec votre référence.</p>
      <a class="btn main" href="${waLink(d)}" target="_blank" rel="noopener">Nous écrire sur WhatsApp</a>`;
  } else if (d.state === "pending") {
    const hint = d.operator === "MTN Mobile Money" ? "Validez la demande reçue sur votre téléphone avec votre code secret MoMo." : "Terminez le paiement Orange Money.";
    box.innerHTML = `<h1>Paiement en attente</h1><p>${hint}</p><button class="btn main" data-retry>Revérifier</button>`;
    if (++tries < 24) setTimeout(check, 5000);
  } else {
    failed("Aucun montant n'a été débité pour cette commande. Votre panier est conservé.");
  }
}

async function check() {
  try {
    const r = await fetch(`/api/verify?order=${encodeURIComponent(order)}`);
    const d = await r.json();
    if (!r.ok) return failed("Commande introuvable ou expirée.");
    show(d);
  } catch {
    box.innerHTML = '<p>Vérification impossible pour le moment.</p><button class="btn main" data-retry>Réessayer</button>';
  }
}

document.addEventListener("click", e => { if (e.target.closest("[data-retry]")) { tries = 0; check(); } });
if (!order) failed("Aucune commande en cours.");
else if (new URLSearchParams(location.search).get("cancel")) failed("Le paiement a été annulé.");
else { box.innerHTML = "<p>Vérification du paiement…</p>"; check(); }
