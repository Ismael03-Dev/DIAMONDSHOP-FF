const crypto = require("crypto");

const secret = () => process.env.ORDER_SECRET || "";
const mac = body => crypto.createHmac("sha256", secret()).update(body).digest("base64url");

function sign(data) {
  const body = Buffer.from(JSON.stringify({ ...data, exp: Date.now() + 864e5 })).toString("base64url");
  return `${body}.${mac(body)}`;
}

function read(token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig || !secret()) return null;
  const good = mac(body);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  const data = JSON.parse(Buffer.from(body, "base64url").toString());
  return data.exp > Date.now() ? data : null;
}

module.exports = { sign, read };
