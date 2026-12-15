// ============ Data used for display (same values as backend/dropwise.cpp) ============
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

// ============ Backend connection ============
const API = "http://localhost:8080"; // the C++ server (backend/server.cpp)

function setStatus(online) {
  const el = $("status");
  el.className = "status " + (online ? "on" : "off");
  el.textContent = online ? "● Connected to C++ backend" : "● Offline mode (calculated in browser)";
}

// Ask the C++ server. If it isn't running, fall back to the same maths in JavaScript.
async function compute(p) {
  const q = new URLSearchParams();
  Object.entries(p).forEach(([k, v]) => { if (v !== null) q.set(k, v); });
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 2000);
  try {
    const res = await fetch(`${API}/api/calc?${q}`, { signal: ctl.signal });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    setStatus(true);
    return data;
  } catch (err) {
    setStatus(false);
    return localCalc(p);
  } finally {
    clearTimeout(timer);
  }
}

// Fallback: same formulas as dropwise.cpp, same result shape as the server's JSON
function localCalc(p) {
  const toM2 = (v, u) => (u === "marla" ? v * MARLA_TO_M2 : u === "sqft" ? v * SQFT_TO_M2 : v);
  const lit = (a, mm) => a * mm * ROOF_COEFF[p.roof] * (1 - FIRST_FLUSH_LOSS);
  const areaM2 = p.area === null ? null : toM2(p.area, p.unit);
  const litres = areaM2 !== null && p.rain !== null ? lit(areaM2, p.rain) : null;
  const demand = p.people !== null && p.lpd !== null && p.days !== null ? p.people * p.lpd * p.days : null;
  const saved = litres !== null && p.price !== null ? (litres / 1000) * p.price : null;
  return {
    areaM2, litres,
    scenarios: litres === null ? null : [0.5, 1, 1.5].map((f) => lit(areaM2, p.rain * f)),
    demand,
    tank: demand === null ? null : Math.ceil(demand / 500) * 500,
    coverage: demand !== null && litres !== null ? Math.min(100, (litres / demand) * 100) : null,
    saved,
    monthPct: litres !== null && p.people !== null && p.lpd !== null ? (litres / (p.people * p.lpd * 30)) * 100 : null,
    payback: saved !== null && p.cost !== null && saved > 0 ? p.cost / saved : null,
    monthly: areaM2 === null ? null : CITY_RAIN[p.city].map((mm) => lit(areaM2, mm)),
    monthlySaved: areaM2 !== null && p.price !== null ? CITY_RAIN[p.city].map((mm) => (lit(areaM2, mm) / 1000) * p.price) : null,
  };
}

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

function getInputs() {
  return {
    area: read("area"), unit: $("unit").value, roof: parseInt($("roof").value, 10),
    rain: read("rain"), people: read("people"), lpd: read("lpd"), days: read("days"),
    price: read("price"), cost: read("cost"), city: parseInt($("city").value, 10),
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
function renderCollect(p, R) {
  if (R.areaM2 === null) return msg(needRoof);
  if (R.litres === null) return msg(needRain);
  return `<p class="big">${N(R.litres)} <small>litres (${N(R.litres / 1000, 2)} m³)</small></p>
    <dl>${row("Roof area", N(R.areaM2, 1) + " m²")}
    ${row("Rainfall", N(p.rain, 1) + " mm")}
    ${row("Runoff coefficient", ROOF_COEFF[p.roof].toFixed(2) + ` (after ${FIRST_FLUSH_LOSS * 100}% first-flush loss)`)}</dl>`;
}

// ============ Option 4: scenario comparison ============
function renderScen(p, R) {
  if (R.areaM2 === null) return msg(needRoof);
  if (R.scenarios === null) return msg(needRain);
  const labels = ["Low rainfall (50%)", "Normal rainfall (100%)", "Heavy rainfall (150%)"];
  return msg(`Base rainfall: ${N(p.rain)} mm`) +
    labels.map((t, i) => `<div class="scen"><span>${t}</span><b>${N(R.scenarios[i])} L</b>${bar(R.scenarios[i], R.scenarios[2], ["low", "mid", "high"][i])}</div>`).join("");
}

// ============ Option 5: tank size ============
function renderTank(p, R) {
  $("water").style.height = "0";
  $("pct").textContent = "";
  if (p.people === null) return msg("Enter a whole number of people (1 to 100).");
  if (p.lpd === null) return msg("Enter daily use per person (10 to 1,000 litres).");
  if (p.days === null) return msg("Enter dry days as a whole number (1 to 365).");
  let html = `<dl>${row(`Water needed for ${p.days} days`, N(R.demand) + " litres")}
    ${row("Recommended tank size", N(R.tank) + " litres")}</dl>`;
  if (R.litres !== null) {
    html += `<dl>${row(`Collected at ${N(p.rain)} mm rain`, N(R.litres) + " litres")}</dl>` +
      (R.litres >= R.demand
        ? `<p class="ok">Roof collection covers the full dry-day demand.</p>`
        : `<p class="note">Roof collection covers ${N(R.coverage)}% of demand.</p>`);
    $("pct").textContent = N(R.coverage) + "%";
    requestAnimationFrame(() => { $("water").style.height = R.coverage + "%"; });
  } else {
    html += msg("Tip: set roof area and rainfall to compare collection with demand.");
  }
  return html;
}

// ============ Option 6: savings & payback ============
function renderSave(p, R) {
  if (R.areaM2 === null) return { main: msg(needRoof), roi: "" };
  if (R.litres === null) return { main: msg(needRain), roi: "" };
  if (R.saved === null) return { main: msg(needPrice), roi: "" };
  let main = `<dl>${row("Water collected", N(R.litres) + " litres")}${row("Money saved", "PKR " + N(R.saved))}`;
  if (R.monthPct !== null) main += row("Covers about", `${N(R.monthPct)}% of 30-day demand for ${p.people} people`);
  main += "</dl>";

  let roi = "";
  if ($("cost").value !== "" && p.cost === null) roi = `<p class="error">Cost must be between PKR 1,000 and 10,000,000.</p>`;
  else if (R.payback !== null) roi = `<dl>${row("Estimated payback", N(R.payback, 1) + " similar rainfall periods to recover setup cost")}</dl>`;
  return { main, roi };
}

// ============ Option 7: city report ============
function renderCity(p, R) {
  if (R.monthly === null) return msg(needRoof);
  if (R.monthlySaved === null) return msg(needPrice);
  const c = p.city;
  const max = Math.max(...R.monthly);
  let totalL = 0, totalS = 0, body = "";
  R.monthly.forEach((l, m) => {
    totalL += l; totalS += R.monthlySaved[m];
    body += `<tr><td>${MONTHS[m]}</td><td>${CITY_RAIN[c][m]}</td><td>${N(l)}</td><td>${N(R.monthlySaved[m])}</td><td>${bar(l, max)}</td></tr>`;
  });
  const cols = R.monthly.map((l, m) =>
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
let last = { p: null, R: null }; // most recent inputs and results

function renderSummary() {
  if (!recorded) return msg("No recorded summary yet. Press Record summary first.");
  const r = recorded;
  return `<dl>${row("Roof area", `${N(r.areaM2, 1)} m² (${ROOF_NAMES[r.roof]})`)}
    ${row("Rainfall", N(r.rain, 1) + " mm")}
    ${row("Collected", N(r.litres) + " litres")}
    ${row("Saved", `PKR ${N(r.saved)} (at PKR ${N(r.price)} / 1000 L)`)}</dl>`;
}

$("record").addEventListener("click", () => {
  const { p, R } = last;
  if (!R || R.litres === null || R.saved === null) {
    $("o-sum").innerHTML = `<p class="error">Fill in a valid roof area, rainfall and tanker price first.</p>`;
    return;
  }
  recorded = { areaM2: R.areaM2, roof: p.roof, rain: p.rain, litres: R.litres, saved: R.saved, price: p.price };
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
    const pr = Math.min(1, (t - t0) / 600);
    el.textContent = fmt(from + (value - from) * pr);
    if (pr < 1) requestAnimationFrame(step);
  })(t0);
}

// ============ Draw everything ============
let seq = 0;

async function render() {
  const mine = ++seq;
  const p = getInputs();

  // Highlight invalid inputs right away
  const bad = ["area", "rain", "people", "lpd", "days", "price"].filter((id) => {
    const invalid = read(id) === null;
    $(id).classList.toggle("bad", invalid);
    return invalid;
  });
  $("hint").hidden = bad.length === 0;
  $("hint").textContent = "Some highlighted values are missing or out of range, so those results are hidden.";

  const R = await compute(p);          // numbers come from the C++ backend
  if (mine !== seq) return;            // a newer change arrived; skip this draw
  last = { p, R };

  kpi("k-litres", R.litres, (v) => N(v));
  kpi("k-m3", R.litres === null ? null : R.litres / 1000, (v) => N(v, 2));
  kpi("k-saved", R.saved, (v) => N(v));
  kpi("k-tank", R.tank, (v) => N(v));

  $("o-collect").innerHTML = renderCollect(p, R);
  $("o-scen").innerHTML = renderScen(p, R);
  $("o-tank").innerHTML = renderTank(p, R);
  const s = renderSave(p, R);
  $("o-save").innerHTML = s.main;
  $("o-roi").innerHTML = s.roi;
  $("o-city").innerHTML = renderCity(p, R);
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
