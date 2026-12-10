const $ = s => document.querySelector(s);
const money = n => n.toLocaleString("fr-FR") + " F CFA";
const products = [...CONFIG.packs, ...CONFIG.subs];
const params = new URLSearchParams(location.search);
const overlay = $("#overlay");
const form = $("#payform");
let items = [];
let timer = 0;
let tries = 0;

const storedOrder = () => { try { return localStorage.getItem("order") || ""; } catch { return ""; } };

const mark = good => `<svg class="mark ${good ? "ok" : "no"}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><path d="${good ? "M30 52l14 14 27-30" : "M34 34l32 32M66 34L34 66"}"/></svg>`;

function panel(html) {
  overlay.innerHTML = `<div class="panel">${html}</div>`;
  overlay.hidden = false;
}

function waiting(operator, long) {
  const hint = operator === "MTN Mobile Money" ? "Saisissez votre code PIN MoMo sur votre téléphone pour valider le paiement." : "Terminez le paiement sur Orange Money avec votre code PIN.";
  if (long) panel(`<h2>Toujours en attente</h2><p>La confirmation n'est pas encore arrivée.</p><button class="btn main" data-recheck>Revérifier</button> <button class="btn" data-close>Fermer</button>`);
  else panel(`<div class="spin" aria-hidden="true"></div><h2>Paiement en cours</h2><p>${hint}</p>`);
}

function fail(text) {
  const back = $("#sale").hidden ? '<a class="btn main" href="index.html#diamants">Retour à la boutique</a>' : '<button class="btn main" data-close>Réessayer</button>';
  panel(`${mark(false)}<h2>Échec du paiement</h2><p>${text}</p>${back}`);
}

function success(d) {
  try { localStorage.removeItem("cart"); localStorage.removeItem("order"); } catch {}
  const lines = d.items.map(i => `• ${i.qty} x ${i.name}`);
  const text = ["*Paiement HedgehogStore*", ...lines, `Total : ${money(d.amount)}`, `ID Free Fire : ${d.player}`, `Référence : ${d.ref}`].join("\n");
  panel(`${mark(true)}<h2>Paiement effectué</h2>
    <p><b>${money(d.amount)}</b><br>ID Free Fire : ${d.player}</p>
    <p>Vos diamants arrivent sur votre compte, en général sous 10 minutes.</p>
    <a class="btn main" href="https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Nous écrire sur WhatsApp</a>
    <a class="btn" href="index.html">Retour à la boutique</a>`);
}

async function check() {
  clearTimeout(timer);
  try {
    const r = await fetch(`/api/verify?order=${encodeURIComponent(storedOrder())}`);
    const d = await r.json();
    if (!r.ok) return fail("Commande introuvable ou expirée.");
    if (d.state === "paid") return success(d);
    if (d.state === "failed") return fail("Le paiement a été refusé ou annulé. Aucun montant n'a été débité.");
    if (++tries >= 40) return waiting(d.operator, true);
    waiting(d.operator, false);
    timer = setTimeout(check, 4000);
  } catch {
    timer = setTimeout(check, 4000);
  }
}

function updateHint() {
  const op = (form.querySelector("[name=operator]:checked") || {}).value;
  $("#hint").textContent = op === "MTN Mobile Money" ? "Une demande apparaît sur votre téléphone : saisissez votre code PIN pour valider."
    : op === "Orange Money" ? "Vous serez redirigé vers Orange Money pour saisir votre code PIN." : "";
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  const country = (CONFIG.payments[d.operator] || [])[0];
  if (!country) return fail("Opérateur indisponible.");
  panel('<div class="spin" aria-hidden="true"></div><h2>Création du paiement</h2>');
  try {
    const r = await fetch("/api/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...d, country, items: items.map(i => ({ id: i.id, qty: i.qty })) })
    });
    const out = await r.json();
    if (!r.ok) return fail(out.error || "Paiement indisponible pour le moment.");
    try { localStorage.setItem("order", out.order); } catch {}
    if (out.link) return void (location.href = out.link);
    tries = 0;
    check();
  } catch {
    fail("Service injoignable. Vérifiez votre connexion.");
  }
});

overlay.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if ("close" in b.dataset) { clearTimeout(timer); overlay.hidden = true; }
  if ("recheck" in b.dataset) { tries = 0; check(); }
});

document.querySelectorAll("[name=operator]").forEach(input => {
  if (!CONFIG.apiOperators.includes(input.value)) {
    input.disabled = true;
    input.nextElementSibling.textContent += " (bientôt)";
  }
  input.addEventListener("change", updateHint);
  if (input.value === params.get("op") && !input.disabled) input.checked = true;
});

items = (params.get("c") || "").split(",").map(x => x.split(":"))
  .map(([id, q]) => ({ ...products.find(p => p.id === id), qty: Number(q) }))
  .filter(i => i.name && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 20);

if (params.get("cancel")) {
  fail("Le paiement a été annulé.");
} else if (items.length) {
  $("#lines").innerHTML = items.map(i => `<li class="bar"><span>${i.qty} x ${i.name}</span><b>${money(i.price * i.qty)}</b></li>`).join("");
  $("#sum").textContent = money(items.reduce((s, i) => s + i.price * i.qty, 0));
  if (/^\d{6,14}$/.test(params.get("id") || "")) form.elements.player.value = params.get("id");
  $("#sale").hidden = false;
  updateHint();
} else if (storedOrder()) {
  check();
} else {
  $("#empty").hidden = false;
}
