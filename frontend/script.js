// ============ Data and constants (copied from backend/dropwise.cpp) ============
const FIRST_FLUSH_LOSS = 0.10;
const SQFT_TO_M2 = 0.092903;
const MARLA_TO_M2 = 25.2929;

const ROOF_NAMES = ["Concrete (RCC)", "Clay / concrete tiles", "Metal sheet"];
const ROOF_COEFF = [0.85, 0.80, 0.90];

const CITY_NAMES = ["Islamabad", "Lahore", "Karachi", "Peshawar", "Quetta"];
const CITY_RAIN = [
  [60, 70, 80, 55, 35, 70, 300, 320, 120, 25, 15, 30],
  [25, 30, 35, 20, 20, 55, 200, 190, 80, 10, 5, 10],
  [6, 9, 8, 3, 1, 8, 85, 50, 15, 2, 1, 4],
  [35, 45, 60, 40, 20, 25, 120, 110, 45, 15, 10, 20],
  [50, 45, 40, 15, 5, 2, 12, 10, 2, 3, 8, 25],
];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const CHECK_QUESTIONS = [
  "Roof is free from toxic/rusty paint",
  "Gutters and downpipes are properly connected",
  "First-flush drain cap is installed",
  "Storage tank has a tight, opaque lid",
  "Overflow pipe leads safely to drain/garden",
];

// Allowed ranges, same as readInt / readDouble in the C++ code: [min, max, wholeNumberOnly]
const RANGE = {
  area: [0.1, 100000], rain: [0.1, 5000],
  people: [1, 100, true], lpd: [10, 1000], days: [1, 365, true],
  price: [1, 100000], cost: [1000, 10000000],
};

// ============ Calculation functions ============
const toM2 = (v, unit) => (unit === "marla" ? v * MARLA_TO_M2 : unit === "sqft" ? v * SQFT_TO_M2 : v);
const litresCollected = (areaM2, rainMm, roof) => areaM2 * rainMm * ROOF_COEFF[roof] * (1 - FIRST_FLUSH_LOSS);
const savingsPKR = (litres, pricePer1000L) => (litres / 1000) * pricePer1000L;

// ============ Small helpers ============
const $ = (id) => document.getElementById(id);
const N = (n, d = 0) => n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const msg = (t) => `<p class="note">${t}</p>`;
const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
const bar = (v, max, cls = "") => `<div class="track"><i class="${cls}" style="width:${max > 0 ? Math.round((v / max) * 100) : 0}%"></i></div>`;

// Returns the number if valid, otherwise null (like the C++ "Invalid input" loop)
function read(id) {
  const [lo, hi, whole] = RANGE[id];
  const v = parseFloat($(id).value);
  if (isNaN(v) || v < lo || v > hi || (whole && !Number.isInteger(v))) return null;
  return v;
}

function getHousehold() {
  const area = read("area");
  return {
    areaM2: area === null ? null : toM2(area, $("unit").value),
    roof: parseInt($("roof").value, 10),
    rain: read("rain"),
    people: read("people"),
    lpd: read("lpd"),
    days: read("days"),
    price: read("price"),
  };
}

const needRoof = "Enter a valid roof area first (0.1 to 100,000).";
const needRain = "Enter valid rainfall in mm (0.1 to 5,000).";
const needPrice = "Enter a valid tanker price (PKR 1 to 100,000 per 1,000 L).";

// ============ Fill dropdowns and checklist ============
ROOF_NAMES.forEach((n, i) => $("roof").add(new Option(`${n} (${Math.round(ROOF_COEFF[i] * 100)}% runoff)`, i)));
CITY_NAMES.forEach((n, i) => $("city").add(new Option(n, i)));
$("checks").innerHTML = CHECK_QUESTIONS.map(
  (q, i) => `<label class="check"><input type="checkbox" id="chk${i}"> ${q}</label>`
).join("");

// ============ Option 3: collected water ============
function renderCollect(h) {
  if (h.areaM2 === null) return msg(needRoof);
  if (h.rain === null) return msg(needRain);
  const l = litresCollected(h.areaM2, h.rain, h.roof);
  return `<p class="big">${N(l)} <small>litres (${N(l / 1000, 2)} m³)</small></p>
    <dl>${row("Roof area", N(h.areaM2, 1) + " m²")}
    ${row("Rainfall", N(h.rain, 1) + " mm")}
    ${row("Runoff coefficient", ROOF_COEFF[h.roof].toFixed(2) + ` (after ${FIRST_FLUSH_LOSS * 100}% first-flush loss)`)}</dl>`;
}

// ============ Option 4: scenario comparison ============
function renderScen(h) {
  if (h.areaM2 === null) return msg(needRoof);
  if (h.rain === null) return msg(needRain);
  const labels = ["Low rainfall (50%)", "Normal rainfall (100%)", "Heavy rainfall (150%)"];
  const factors = [0.5, 1, 1.5];
  const l = factors.map((f) => litresCollected(h.areaM2, h.rain * f, h.roof));
  return msg(`Base rainfall: ${N(h.rain)} mm`) +
    labels.map((t, i) => `<div class="scen"><span>${t}</span><b>${N(l[i])} L</b>${bar(l[i], l[2], ["low", "mid", "high"][i])}</div>`).join("");
}

// ============ Option 5: tank size ============
function renderTank(h) {
  $("water").style.height = "0";
  $("pct").textContent = "";
  if (h.people === null) return msg("Enter a whole number of people (1 to 100).");
  if (h.lpd === null) return msg("Enter daily use per person (10 to 1,000 litres).");
  if (h.days === null) return msg("Enter dry days as a whole number (1 to 365).");
  const demand = h.people * h.lpd * h.days;
  const tank = Math.ceil(demand / 500) * 500;
  let html = `<dl>${row(`Water needed for ${h.days} days`, N(demand) + " litres")}
    ${row("Recommended tank size", N(tank) + " litres")}</dl>`;
  if (h.areaM2 !== null && h.rain !== null) {
    const c = litresCollected(h.areaM2, h.rain, h.roof);
    const pct = Math.min(100, (c / demand) * 100);
    html += `<dl>${row(`Collected at ${N(h.rain)} mm rain`, N(c) + " litres")}</dl>` +
      (c >= demand
        ? `<p class="ok">Roof collection covers the full dry-day demand.</p>`
        : `<p class="note">Roof collection covers ${N(pct)}% of demand.</p>`);
    $("pct").textContent = N(pct) + "%";
    requestAnimationFrame(() => { $("water").style.height = pct + "%"; });
  } else {
    html += msg("Tip: set roof area and rainfall to compare collection with demand.");
  }
  return html;
}

// ============ Option 6: savings & payback ============
function renderSave(h) {
  if (h.areaM2 === null) return { main: msg(needRoof), roi: "" };
  if (h.rain === null) return { main: msg(needRain), roi: "" };
  if (h.price === null) return { main: msg(needPrice), roi: "" };
  const l = litresCollected(h.areaM2, h.rain, h.roof);
  const saved = savingsPKR(l, h.price);
  let main = `<dl>${row("Water collected", N(l) + " litres")}${row("Money saved", "PKR " + N(saved))}`;
  if (h.people !== null && h.lpd !== null) {
    main += row("Covers about", `${N((l / (h.people * h.lpd * 30)) * 100)}% of 30-day demand for ${h.people} people`);
  }
  main += "</dl>";

  let roi = "";
  const cost = read("cost");
  if ($("cost").value !== "" && cost === null) roi = `<p class="error">Cost must be between PKR 1,000 and 10,000,000.</p>`;
  else if (cost !== null && saved > 0) {
    roi = `<dl>${row("Estimated payback", N(cost / saved, 1) + " similar rainfall periods to recover setup cost")}</dl>`;
  }
  return { main, roi };
}

// ============ Option 7: city report ============
function renderCity(h) {
  if (h.areaM2 === null) return msg(needRoof);
  if (h.price === null) return msg(needPrice);
  const c = parseInt($("city").value, 10);
  const litres = CITY_RAIN[c].map((mm) => litresCollected(h.areaM2, mm, h.roof));
  const max = Math.max(...litres);
  let totalL = 0, totalS = 0, body = "";
  litres.forEach((l, m) => {
    const s = savingsPKR(l, h.price);
    totalL += l; totalS += s;
    body += `<tr><td>${MONTHS[m]}</td><td>${CITY_RAIN[c][m]}</td><td>${N(l)}</td><td>${N(s)}</td><td>${bar(l, max)}</td></tr>`;
  });
  const cols = litres.map((l, m) =>
    `<div class="col${l === max && max > 0 ? " peak" : ""}"><b>${N(l / 1000, 1)}</b><i style="height:${max > 0 ? Math.round((l / max) * 78) : 0}%"></i><span>${MONTHS[m]}</span></div>`
  ).join("");
  return `<p class="note">Monthly collection in m³ (green = best month)</p><div class="cols">${cols}</div><div class="scroll"><table>
    <thead><tr><th>Month</th><th>Rain (mm)</th><th>Litres</th><th>Saved (PKR)</th><th>Chart</th></tr></thead>
    <tbody>${body}</tbody>
    <tfoot><tr><td>Total</td><td></td><td>${N(totalL)}</td><td>${N(totalS)}</td><td></td></tr></tfoot>
  </table></div>`;
}

// ============ Option 8: site readiness ============
function renderSite() {
  let score = 0;
  CHECK_QUESTIONS.forEach((_, i) => { if ($("chk" + i).checked) score++; });
  return `<p class="big">${score} / 5 <small>Readiness score: ${score * 20}%</small></p>` + bar(score, 5);
}

// ============ Options 9 & 10: record and view summary ============
let recorded = null;

function renderSummary() {
  if (!recorded) return msg("No recorded summary yet. Press Record summary first.");
  const r = recorded;
  return `<dl>${row("Roof area", `${N(r.areaM2, 1)} m² (${ROOF_NAMES[r.roof]})`)}
    ${row("Rainfall", N(r.rain, 1) + " mm")}
    ${row("Collected", N(r.litres) + " litres")}
    ${row("Saved", `PKR ${N(r.saved)} (at PKR ${N(r.price)} / 1000 L)`)}</dl>`;
}

$("record").addEventListener("click", () => {
  const h = getHousehold();
  if (h.areaM2 === null || h.rain === null || h.price === null) {
    $("o-sum").innerHTML = `<p class="error">Fill in a valid roof area, rainfall and tanker price first.</p>`;
    return;
  }
  const litres = litresCollected(h.areaM2, h.rain, h.roof);
  recorded = { ...h, litres, saved: savingsPKR(litres, h.price) };
  $("o-sum").innerHTML = `<p class="ok">Summary recorded.</p>` + renderSummary();
});

// ============ Hero numbers (count up smoothly) ============
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function kpi(id, value, fmt) {
  const el = $(id);
  if (value === null) { el.textContent = "—"; el._v = 0; return; }
  const from = el._v || 0;
  el._v = value;
  if (reduceMotion) { el.textContent = fmt(value); return; }
  const t0 = performance.now();
  (function step(t) {
    const p = Math.min(1, (t - t0) / 600);
    el.textContent = fmt(from + (value - from) * p);
    if (p < 1) requestAnimationFrame(step);
  })(t0);
}

// ============ Draw everything ============
function render() {
  const h = getHousehold();

  // Hero numbers
  const L = h.areaM2 !== null && h.rain !== null ? litresCollected(h.areaM2, h.rain, h.roof) : null;
  kpi("k-litres", L, (v) => N(v));
  kpi("k-m3", L === null ? null : L / 1000, (v) => N(v, 2));
  kpi("k-saved", L !== null && h.price !== null ? savingsPKR(L, h.price) : null, (v) => N(v));
  kpi("k-tank", h.people !== null && h.lpd !== null && h.days !== null
    ? Math.ceil((h.people * h.lpd * h.days) / 500) * 500 : null, (v) => N(v));

  // Highlight invalid inputs
  const bad = [];
  ["area", "rain", "people", "lpd", "days", "price"].forEach((id) => {
    const invalid = read(id) === null;
    $(id).classList.toggle("bad", invalid);
    if (invalid) bad.push(id);
  });
  $("hint").hidden = bad.length === 0;
  $("hint").textContent = "Some highlighted values are missing or out of range, so those results are hidden.";

  $("o-collect").innerHTML = renderCollect(h);
  $("o-scen").innerHTML = renderScen(h);
  $("o-tank").innerHTML = renderTank(h);
  const s = renderSave(h);
  $("o-save").innerHTML = s.main;
  $("o-roi").innerHTML = s.roi;
  $("o-city").innerHTML = renderCity(h);
  $("o-site").innerHTML = renderSite();
  if (!$("o-sum").innerHTML) $("o-sum").innerHTML = renderSummary();
}

document.addEventListener("input", render);

// ============ Tabs ============
$("tabs").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  document.querySelectorAll(".tab").forEach((t) => (t.hidden = t.id !== btn.dataset.tab));
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b === btn));
  if (btn.dataset.tab === "t-tank") render(); // replay the tank fill animation
});

render();
