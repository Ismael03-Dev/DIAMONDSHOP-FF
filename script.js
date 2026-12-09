const $ = s => document.querySelector(s);
const money = n => n.toLocaleString("fr-FR") + " F CFA";
const products = [...CONFIG.packs, ...CONFIG.subs];
const find = id => products.find(p => p.id === id);
let cart = {};
let pending = null;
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
  $("#pay").innerHTML = "";
  pending = null;
  render();
}

for (const [target, list, image] of [["#packs", CONFIG.packs, CONFIG.packImage], ["#subs", CONFIG.subs, CONFIG.subImage]]) {
  $(target).innerHTML = list.map(p =>
    `<article class="card">${p.badge ? `<em>${p.badge}</em>` : ""}<img src="${image}" alt="" loading="lazy">
    <h3>${p.name}</h3><p class="price">${money(p.price)}</p>
    <button class="btn main" data-add="${p.id}">Ajouter au panier</button></article>`
  ).join("");
}

let timer;
function added(button) {
  change(button.dataset.add, 1);
  const toast = $("#toast");
  toast.innerHTML = `<svg class="ico check" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>
    <span><b>Ajouté au panier</b><br>${find(button.dataset.add).name}</span><button class="btn" data-view>Voir</button>`;
  toast.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => toast.classList.remove("show"), 3500);
  button.textContent = "Ajouté";
  button.classList.add("done");
  clearTimeout(button.timer);
  button.timer = setTimeout(() => { button.textContent = "Ajouter au panier"; button.classList.remove("done"); }, 1200);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) $("#open").animate([{ transform: "scale(1)" }, { transform: "scale(1.18)" }, { transform: "scale(1)" }], 400);
}

document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.add) added(b);
  if (b.dataset.step) change(b.dataset.id, Number(b.dataset.step));
  if ("copy" in b.dataset) copyNumber(b);
  if ("sent" in b.dataset) sendProof();
  if (b.id === "open" || "view" in b.dataset) { $("#toast").classList.remove("show"); $("#cart").showModal(); }
  if (b.id === "close") $("#cart").close();
});

const ops = Object.entries(CONFIG.operators);
$("#ops").innerHTML = ops.map(([o, c]) => `<h3>${o}</h3><p>${c.join(", ")}</p>`).join("");
const options = list => '<option value="">Choisir</option>' + list.map(x => `<option>${x}</option>`).join("");
function fillCountries() {
  const op = $("#operator").value;
  const list = op ? CONFIG.operators[op] : [...new Set(ops.flatMap(([, c]) => c))];
  $("#country").innerHTML = options([...list].sort((a, b) => a.localeCompare(b, "fr")));
}
$("#operator").innerHTML = options(ops.map(([o]) => o));
$("#operator").addEventListener("change", fillCountries);
fillCountries();

function showManual(d) {
  const number = CONFIG.payNumbers[d.operator];
  const lines = Object.entries(cart).map(([id, q]) => `• ${q} x ${find(id).name} : ${money(find(id).price * q)}`);
  pending = { d, lines, amount: total(), number };
  $("#msg").textContent = "";
  $("#pay").innerHTML = `<p>1. Envoyez <b>${money(pending.amount)}</b> par ${d.operator} au :</p>
    <p class="num">${number} <button type="button" class="btn" data-copy>Copier</button></p>
    <p>2. Faites une capture d'écran du paiement.</p>
    <p>3. Cliquez ci-dessous, puis joignez la capture dans WhatsApp.</p>
    <button type="button" class="btn main" data-sent>J'ai payé, envoyer la preuve</button>`;
}

async function copyNumber(b) {
  try { await navigator.clipboard.writeText(pending.number); b.textContent = "Copié"; } catch { b.textContent = "Copie impossible"; }
}

function sendProof() {
  if (!pending) return;
  const { d, lines, amount, number } = pending;
  const text = ["*Commande HedgehogStore*", ...lines, `*Total : ${money(amount)}*`, "",
    `Paiement ${d.operator} envoyé au ${number}`, `Depuis le numéro : ${d.phone}`,
    `ID Free Fire : ${d.player}`, `Pays : ${d.country}`, "", "Capture d'écran du paiement ci-dessous."].join("\n");
  window.open(`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  cart = {};
  pending = null;
  render();
  $("#form").reset();
  fillCountries();
  $("#pay").innerHTML = "<p><b>Commande transmise.</b> Envoyez le message avec votre capture dans WhatsApp. Vos diamants arrivent après vérification du paiement, en général sous 10 minutes.</p>";
}

async function pay(d) {
  const items = Object.entries(cart).map(([id, qty]) => ({ id, qty }));
  const r = await fetch("/api/pay", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...d, items }) });
  const out = await r.json();
  if (!r.ok) throw new Error(out.error || "Paiement indisponible");
  try { localStorage.setItem("order", out.order); } catch {}
  location.href = out.link || "paiement.html";
}

$("#form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("#msg");
  if (!total()) return void (msg.textContent = "Ajoutez d'abord une offre au panier.");
  const d = Object.fromEntries(new FormData(e.target));
  if (!CONFIG.payNumbers[d.operator]) return void (msg.textContent = "Choisissez votre opérateur.");
  if (CONFIG.mode !== "api" || !(CONFIG.payments[d.operator] || []).includes(d.country)) return showManual(d);
  const button = e.target.querySelector("button.main");
  button.disabled = true;
  msg.textContent = "Création du paiement…";
  try { await pay(d); } catch (err) { msg.textContent = err.message; button.disabled = false; }
});

document.querySelectorAll(".wa").forEach(a => a.href = `https://wa.me/${CONFIG.whatsapp}`);
render();
