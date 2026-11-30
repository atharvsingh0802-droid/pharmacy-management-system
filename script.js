// MediCare Pharmacy Management System - JavaScript

var SESSION = "medicare_session";
var USERS = "medicare_users";

/* ---------- helpers ---------- */
function $(id) { return document.getElementById(id); }

function esc(s) {
  var d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}

function toast(msg, type) {
  var t = $("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.className = type || "";
  void t.offsetWidth;
  t.classList.add("show");
  clearTimeout(t.timer);
  t.timer = setTimeout(function () { t.classList.remove("show"); }, 2800);
}

function today() { return new Date().toLocaleDateString("en-CA"); }

function savedUsers() {
  try { return JSON.parse(localStorage.getItem(USERS)) || []; } catch (e) { return []; }
}

/* ---------- login / register ---------- */
function login() {
  var id = $("username").value.trim().toLowerCase();
  var pass = $("password").value;
  var name = null;

  if (id == "admin" && pass == "admin123") name = "Admin";
  savedUsers().forEach(function (u) {
    if ((u.email == id || u.name.toLowerCase() == id) && u.pass == pass) name = u.name;
  });

  if (!name) {
    toast("Wrong username or password", "error");
    return false;
  }
  sessionStorage.setItem(SESSION, name);
  window.location.href = "dashboard.html";
  return false;
}

function register() {
  var name = $("fullname").value.trim();
  var email = $("email").value.trim().toLowerCase();
  var role = $("role").value;
  var pass = $("regpass").value;

  if (!name || !email || !pass) { toast("Please fill all fields", "error"); return false; }
  if (pass.length < 6) { toast("Password must be at least 6 characters", "error"); return false; }

  var list = savedUsers();
  if (list.some(function (u) { return u.email == email; })) {
    toast("An account with this email already exists", "error");
    return false;
  }
  list.push({ name: name, email: email, role: role, pass: pass });
  localStorage.setItem(USERS, JSON.stringify(list));
  toast("Account created. Redirecting to login...");
  setTimeout(function () { window.location.href = "index.html"; }, 900);
  return false;
}

/* ---------- page guard: dashboard pages need a login ---------- */
if (!document.body.classList.contains("login-page")) {
  var who = sessionStorage.getItem(SESSION);
  if (!who) {
    window.location.replace("index.html");
  } else {
    var badge = $("userBadge");
    if (badge) badge.textContent = "👤 " + who;
    var out = document.querySelector(".logout");
    if (out) out.addEventListener("click", function () { sessionStorage.removeItem(SESSION); });
  }
}

/* ---------- data store: everything lives in localStorage ---------- */
var DB_KEY = "mc_db_v2";
var SEED = {
  meds: [
    { name: "Paracetamol 500mg", cat: "Tablet", price: 20, qty: 5, exp: "2027-05-10" },
    { name: "Amoxicillin 250mg", cat: "Capsule", price: 85, qty: 40, exp: "2026-12-01" },
    { name: "Cough Syrup", cat: "Syrup", price: 95, qty: 25, exp: "2026-12-10" },
    { name: "Cetirizine 10mg", cat: "Tablet", price: 30, qty: 8, exp: "2027-08-15" },
    { name: "Vitamin C", cat: "Tablet", price: 50, qty: 4, exp: "2027-03-20" }
  ],
  sups: [
    { name: "MediCare Distributors", phone: "9876543210", city: "Delhi" },
    { name: "HealthPlus Pharma", phone: "9123456780", city: "Mumbai" },
    { name: "LifeLine Suppliers", phone: "9988776655", city: "Jaipur" }
  ],
  pres: [
    { pat: "Rahul Sharma", doc: "Dr. Mehta", meds: "Paracetamol, Cetirizine", date: "2026-11-14" },
    { pat: "Neha Gupta", doc: "Dr. Singh", meds: "Amoxicillin", date: "2026-11-12" }
  ],
  sales: [
    { inv: "INV001", cust: "Rahul Sharma", date: "2026-11-13", med: "Paracetamol 500mg", qty: 6, total: 120 },
    { inv: "INV002", cust: "Priya Verma", date: "2026-11-13", med: "Cough Syrup", qty: 2, total: 190 },
    { inv: "INV003", cust: "Amit Kumar", date: "2026-11-14", med: "Cetirizine 10mg", qty: 4, total: 120 },
    { inv: "INV004", cust: "Sneha Patel", date: "2026-11-14", med: "Amoxicillin 250mg", qty: 3, total: 255 }
  ],
  purch: [
    { date: "2026-11-01", sup: "MediCare Distributors", med: "Paracetamol 500mg", qty: 200, amt: 3000 },
    { date: "2026-11-05", sup: "HealthPlus Pharma", med: "Cough Syrup", qty: 50, amt: 3500 }
  ]
};
var HISTORY = [ // earlier months (sample data) shown in the sales report
  { m: "August 2026", bills: 310, total: 62000 },
  { m: "September 2026", bills: 295, total: 58500 },
  { m: "October 2026", bills: 340, total: 71200 }
];

function db() {
  try { var d = JSON.parse(localStorage.getItem(DB_KEY)); if (d) return d; } catch (e) {}
  localStorage.setItem(DB_KEY, JSON.stringify(SEED));
  return JSON.parse(JSON.stringify(SEED));
}
function save(d) { localStorage.setItem(DB_KEY, JSON.stringify(d)); }

/* ---------- small display helpers ---------- */
function fill(id, head, rows, empty) {
  var t = $(id);
  if (!t) return;
  var h = "<tr>" + head.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr>";
  var b = rows.length
    ? rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }).join("")
    : '<tr><td colspan="' + head.length + '">' + empty + "</td></tr>";
  t.innerHTML = h + b;
}
function money(n) { return "Rs " + Number(n).toLocaleString("en-IN"); }
function daysLeft(exp) { return Math.ceil((new Date(exp) - new Date(today())) / 864e5); }
function stockBadge(q) { return q < 10 ? '<span class="badge low">' + q + " - Low</span>" : '<span class="badge ok">' + q + "</span>"; }
function expBadge(exp) {
  var d = daysLeft(exp);
  if (d < 0) return '<span class="badge low">Expired</span>';
  return d <= 30 ? '<span class="badge soon">Expiring soon</span>' : '<span class="badge ok">OK</span>';
}
function delBtn(key, i) { return '<button class="delete-btn" onclick="removeItem(\'' + key + "'," + i + ')">Delete</button>'; }
function options(list, label) {
  return list.map(function (x, i) { return '<option value="' + i + '">' + esc(label(x)) + "</option>"; }).join("");
}
function clear(ids) { ids.forEach(function (id) { $(id).value = ""; }); }

function removeItem(key, i) {
  if (!confirm("Are you sure you want to delete?")) return;
  var d = db();
  d[key].splice(i, 1);
  save(d);
  renderAll();
  toast("Deleted");
}

/* ---------- medicines (inventory, stock and expiry tracking) ---------- */
function renderMeds() {
  var q = $("search") ? $("search").value.toLowerCase() : "";
  var rows = [];
  db().meds.forEach(function (m, i) {
    if (m.name.toLowerCase().includes(q))
      rows.push([esc(m.name), esc(m.cat), money(m.price), stockBadge(m.qty), m.exp + " " + expBadge(m.exp), delBtn("meds", i)]);
  });
  fill("medTable", ["Name", "Category", "Price", "Stock", "Expiry Date", "Action"], rows, "No medicines found.");
}
var searchMedicine = renderMeds;

function addMedicine() {
  var name = $("medName").value.trim();
  var price = Number($("medPrice").value);
  var qty = Number($("medQty").value);
  var expiry = $("medExpiry").value;

  if (!name || $("medPrice").value == "" || $("medQty").value == "" || !expiry) {
    toast("Please fill all fields", "error");
    return;
  }
  if (price < 0 || qty < 0 || qty % 1 !== 0) {
    toast("Price and quantity must be positive numbers", "error");
    return;
  }
  var d = db();
  d.meds.push({ name: name, cat: $("medCategory").value, price: price, qty: qty, exp: expiry });
  save(d);
  renderAll();
  toast(qty < 10 ? "Added. Low stock for " + name : "Medicine added", qty < 10 ? "warn" : "");
  clear(["medName", "medPrice", "medQty", "medExpiry"]);
}

/* ---------- billing (sales management + invoice) ---------- */
function fillBillSelect() {
  var s = $("billMed");
  if (!s) return;
  s.innerHTML = options(db().meds, function (m) { return m.name + " - Rs " + m.price + " (stock " + m.qty + ")"; });
}

function generateBill() {
  var cust = $("custName").value.trim();
  var qty = Number($("billQty").value);
  var d = db();
  var m = d.meds[$("billMed").value];

  if (!cust || qty <= 0 || qty % 1 !== 0) { toast("Enter a customer name and a whole-number quantity", "error"); return; }
  if (!m) { toast("Add a medicine in the Medicines page first", "error"); return; }
  if (daysLeft(m.exp) < 0) { toast(m.name + " is expired and cannot be sold", "error"); return; }
  if (qty > m.qty) { toast("Only " + m.qty + " units of " + m.name + " in stock", "error"); return; }

  m.qty -= qty;
  var inv = "INV" + String(d.sales.length + 1).padStart(3, "0");
  d.sales.push({ inv: inv, cust: cust, date: today(), med: m.name, qty: qty, total: m.price * qty });
  save(d);

  $("invCust").textContent = cust + " (" + inv + ")";
  $("invDate").textContent = today();
  $("invMed").textContent = m.name;
  $("invPrice").textContent = m.price;
  $("invQty").textContent = qty;
  $("invTotal").textContent = m.price * qty;
  $("invoice").style.display = "block";
  $("noInvoice").style.display = "none";
  renderAll();
  toast(m.qty < 10 ? "Invoice created. " + m.name + " is now low on stock" : "Invoice created", m.qty < 10 ? "warn" : "");
}

function renderSales() {
  fill("salesTable", ["Invoice", "Customer", "Date", "Medicine", "Qty", "Total"],
    db().sales.slice().reverse().map(function (s) {
      return [s.inv, esc(s.cust), s.date, esc(s.med), s.qty, money(s.total)];
    }), "No sales yet.");
}

/* ---------- suppliers and purchase records ---------- */
function renderSups() {
  var d = db();
  fill("supTable", ["Supplier Name", "Phone", "City", "Action"],
    d.sups.map(function (s, i) { return [esc(s.name), esc(s.phone), esc(s.city), delBtn("sups", i)]; }), "No suppliers yet.");
  fill("purchTable", ["Date", "Supplier", "Medicine", "Quantity", "Amount"],
    d.purch.slice().reverse().map(function (p) { return [p.date, esc(p.sup), esc(p.med), p.qty, money(p.amt)]; }), "No purchases yet.");
  if ($("purSup")) $("purSup").innerHTML = options(d.sups, function (s) { return s.name; });
  if ($("purMed")) $("purMed").innerHTML = options(d.meds, function (m) { return m.name; });
}

function addSupplier() {
  var name = $("supName").value.trim();
  var phone = $("supPhone").value.trim();
  var city = $("supCity").value.trim();

  if (!name || !phone || !city) { toast("Please fill all fields", "error"); return; }
  if (!/^\d{10}$/.test(phone)) { toast("Phone must be exactly 10 digits", "error"); return; }

  var d = db();
  d.sups.push({ name: name, phone: phone, city: city });
  save(d);
  renderAll();
  toast("Supplier added");
  clear(["supName", "supPhone", "supCity"]);
}

// a purchase is recorded and the stock of that medicine goes up
function addPurchase() {
  var d = db();
  var sup = d.sups[$("purSup").value];
  var med = d.meds[$("purMed").value];
  var qty = Number($("purQty").value);
  var amt = Number($("purAmt").value);

  if (!sup || !med) { toast("Add a supplier and a medicine first", "error"); return; }
  if (qty <= 0 || qty % 1 !== 0 || amt <= 0) { toast("Enter a whole-number quantity and an amount", "error"); return; }

  med.qty += qty;
  d.purch.push({ date: today(), sup: sup.name, med: med.name, qty: qty, amt: amt });
  save(d);
  renderAll();
  toast("Purchase recorded. Stock updated");
  clear(["purQty", "purAmt"]);
}

/* ---------- prescriptions ---------- */
function renderPres() {
  fill("presTable", ["Patient", "Doctor", "Medicines", "Date", "Action"],
    db().pres.map(function (p, i) { return [esc(p.pat), esc(p.doc), esc(p.meds), p.date, delBtn("pres", i)]; }), "No prescriptions yet.");
}

function addPrescription() {
  var pat = $("patName").value.trim();
  var doc = $("docName").value.trim();
  var meds = $("presMeds").value.trim();

  if (!pat || !doc || !meds) { toast("Please fill all fields", "error"); return; }
  var d = db();
  d.pres.push({ pat: pat, doc: doc, meds: meds, date: today() });
  save(d);
  renderAll();
  toast("Prescription saved");
  clear(["patName", "docName", "presMeds"]);
}

/* ---------- dashboard: live numbers and notifications ---------- */
function renderDash() {
  if (!$("sMeds")) return;
  var d = db();
  var low = d.meds.filter(function (m) { return m.qty < 10; });
  var total = d.sales.reduce(function (a, s) { return a + s.total; }, 0);

  $("sMeds").textContent = d.meds.length;
  $("sSales").textContent = money(total);
  $("sSup").textContent = d.sups.length;
  $("sLow").textContent = low.length;

  var notes = "";
  d.meds.forEach(function (m) {
    if (m.qty < 10) notes += '<div class="alert">Low stock: ' + esc(m.name) + " - only " + m.qty + " left</div>";
  });
  d.meds.forEach(function (m) {
    var n = daysLeft(m.exp);
    if (n < 0) notes += '<div class="alert">Expired: ' + esc(m.name) + " - " + m.exp + "</div>";
    else if (n <= 30) notes += '<div class="warning">Expiring soon: ' + esc(m.name) + " - " + m.exp + " (" + n + " days)</div>";
  });
  $("notes").innerHTML = notes || '<div class="good">All stock levels and expiry dates look fine.</div>';

  fill("recentTable", ["Invoice", "Customer", "Date", "Amount"],
    d.sales.slice(-5).reverse().map(function (s) { return [s.inv, esc(s.cust), s.date, money(s.total)]; }), "No sales yet.");

  var h = $("hero");
  var hr = new Date().getHours();
  h.innerHTML = "<div><h2>" + (hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening") + ", " +
    esc(sessionStorage.getItem(SESSION) || "") + "</h2><p>" +
    (low.length ? low.length + " medicine(s) are running low." : "Stock levels look healthy.") + "</p></div>" +
    '<div class="pill">' + new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short", year: "numeric" }) + "</div>";
}

/* ---------- reports ---------- */
function renderReports() {
  if (!$("monthTable")) return;
  var d = db();

  var live = {};
  d.sales.forEach(function (s) {
    var k = s.date.slice(0, 7);
    live[k] = live[k] || { bills: 0, total: 0 };
    live[k].bills++;
    live[k].total += s.total;
  });
  var months = HISTORY.slice();
  Object.keys(live).sort().forEach(function (k) {
    months.push({ m: new Date(k + "-01").toLocaleString("en", { month: "long", year: "numeric" }), bills: live[k].bills, total: live[k].total });
  });
  var max = Math.max.apply(null, months.map(function (x) { return x.total; })) || 1;
  fill("monthTable", ["Month", "Total Bills", "Total Sales", "Trend"], months.map(function (x) {
    return [x.m, x.bills, money(x.total), '<div class="bar"><i style="width:' + Math.round(x.total / max * 100) + '%"></i></div>'];
  }), "No sales yet.");

  var units = {};
  d.sales.forEach(function (s) { units[s.med] = (units[s.med] || 0) + s.qty; });
  fill("topTable", ["Medicine", "Units Sold"], Object.keys(units)
    .sort(function (a, b) { return units[b] - units[a]; }).slice(0, 5)
    .map(function (k) { return [esc(k), units[k]]; }), "No sales yet.");

  fill("expTable", ["Medicine", "Expiry", "Status"], d.meds.slice()
    .sort(function (a, b) { return a.exp < b.exp ? -1 : 1; })
    .map(function (m) { return [esc(m.name), m.exp, expBadge(m.exp)]; }), "No medicines yet.");
}

function renderAll() {
  renderMeds(); renderSales(); renderSups(); renderPres();
  fillBillSelect(); renderDash(); renderReports();
}
renderAll();
