const $ = s => document.querySelector(s);
const money = n => n.toLocaleString("fr-FR") + " F CFA";
const products = [...CONFIG.packs, ...CONFIG.subs];
const find = id => products.find(p => p.id === id);
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem("cart")) || {};
  for (const [id, q] of Object.entries(saved)) if (find(id) && Number.isInteger(q) && q > 0) cart[id] = q;
} catch {}

const total = () => Object.entries(cart).reduce((s, [id, q]) => s + find(id).price * q, 0);

function render() {
  $("#items").innerHTML = Object.entries(cart).map(([id, q]) =>
    `<div class="bar item"><span>${find(id).name}<br><b>${money(find(id).price * q)}</b></span>
    <span><button class="btn" data-id="${id}" data-step="-1" aria-label="Retirer">−</button> ${q}
    <button class="btn" data-id="${id}" data-step="1" aria-label="Ajouter">+</button></span></div>`
  ).join("") || "<p>Votre panier est vide. Choisissez un pack pour commencer.</p>";
  $("#count").textContent = Object.values(cart).reduce((a, b) => a + b, 0);
  $("#total").textContent = money(total());
  try { localStorage.setItem("cart", JSON.stringify(cart)); } catch {}
}

function change(id, step) {
  cart[id] = (cart[id] || 0) + step;
  if (cart[id] < 1) delete cart[id];
  $("#msg").textContent = "";
  render();
}

for (const [target, list, image] of [["#packs", CONFIG.packs, CONFIG.packImage], ["#subs", CONFIG.subs, CONFIG.subImage]]) {
  $(target).innerHTML = list.map(p =>
    `<article class="card">${p.badge ? `<em>${p.badge}</em>` : ""}<img src="${image}" alt="" loading="lazy">
    <h3>${p.name}</h3><p class="price">${money(p.price)}</p>
    <button class="btn main" data-add="${p.id}">Ajouter au panier</button></article>`
  ).join("");
}

document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.add) { change(b.dataset.add, 1); $("#cart").showModal(); }
  if (b.dataset.step) change(b.dataset.id, Number(b.dataset.step));
  if (b.id === "open") $("#cart").showModal();
  if (b.id === "close") $("#cart").close();
});

const ops = Object.entries(CONFIG.operators);
$("#ops").innerHTML = ops.map(([o, c]) => `<h3>${o}</h3><p>${c.join(", ")}</p>`).join("");
const countries = [...new Set(ops.flatMap(([, c]) => c))].sort((a, b) => a.localeCompare(b, "fr"));
const options = list => '<option value="">Choisir</option>' + list.map(x => `<option>${x}</option>`).join("");
$("#country").innerHTML = options(countries);
$("#operator").innerHTML = options([]);
$("#country").addEventListener("change", e => {
  $("#operator").innerHTML = options(ops.filter(([, c]) => c.includes(e.target.value)).map(([o]) => o));
});

$("#form").addEventListener("submit", e => {
  e.preventDefault();
  if (!total()) return void ($("#msg").textContent = "Ajoutez d'abord une offre au panier.");
  const d = Object.fromEntries(new FormData(e.target));
  const lines = Object.entries(cart).map(([id, q]) => `• ${q} x ${find(id).name} : ${money(find(id).price * q)}`);
  const text = ["🦔 *Commande HedgehogStore*", ...lines, `*Total : ${money(total())}*`, "",
    `ID Free Fire : ${d.player}`, `Pays : ${d.country}`, `Opérateur : ${d.operator}`, `Numéro : ${d.phone}`].join("\n");
  window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  $("#msg").textContent = "Envoyez le message dans WhatsApp pour finaliser votre commande.";
});

document.querySelectorAll(".wa").forEach(a => a.href = `https://wa.me/${CONFIG.whatsapp}`);
render();
