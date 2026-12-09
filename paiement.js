const $ = s => document.querySelector(s);
const box = $("#result");
const ref = new URLSearchParams(location.search).get("tx_ref") || "";
const money = n => n.toLocaleString("fr-FR") + " F CFA";

function waLink(d) {
  const lines = d.items.map(i => `• ${i.qty} x ${i.name}`);
  const text = ["*Paiement HedgehogStore*", ...lines, `Total : ${money(d.amount)}`, `ID Free Fire : ${d.player}`, `Référence : ${d.ref}`].join("\n");
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;
}

function show(d) {
  if (d.state === "paid") {
    try { localStorage.removeItem("cart"); } catch {}
    box.innerHTML = `<svg class="ico check big" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>
      <h1>Paiement confirmé</h1>
      <p>${d.items.map(i => `${i.qty} x ${i.name}`).join("<br>")}</p>
      <p><b>${money(d.amount)}</b><br>ID Free Fire : ${d.player}<br>Référence : ${d.ref}</p>
      <p>Vos diamants sont envoyés sur votre compte, en général sous 10 minutes. Une question ? Écrivez-nous avec votre référence.</p>
      <a class="btn main" href="${waLink(d)}" target="_blank" rel="noopener">Nous écrire sur WhatsApp</a>`;
  } else if (d.state === "pending") {
    box.innerHTML = `<h1>Paiement en attente</h1><p>Confirmez le paiement sur votre téléphone, puis revérifiez.</p><button class="btn main" data-retry>Revérifier</button>`;
  } else {
    box.innerHTML = `<h1>Paiement non abouti</h1><p>Aucun montant n'a été débité pour cette commande. Votre panier est conservé.</p><a class="btn main" href="index.html#diamants">Retour à la boutique</a>`;
  }
}

async function check() {
  box.innerHTML = "<p>Vérification du paiement…</p>";
  try {
    const r = await fetch(`/api/verify?tx_ref=${encodeURIComponent(ref)}`);
    show(await r.json());
  } catch {
    box.innerHTML = '<p>Vérification impossible pour le moment.</p><button class="btn main" data-retry>Réessayer</button>';
  }
}

document.addEventListener("click", e => { if (e.target.closest("[data-retry]")) check(); });
check();
