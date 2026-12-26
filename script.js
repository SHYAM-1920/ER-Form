const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const form = $("#form"), steps = $$(".step");
const stepFields = [["name","email","phone"], ["year","college"], ["workshop"], ["terms"]];
const labels = { name:"Name", email:"Email", phone:"Phone", year:"Year", college:"College", workshop:"Workshop" };
let current = 0;

const value = f => f === "terms" ? form.elements.terms.checked : form.elements[f].value.trim();

// Returns an error message, or "" when valid
function check(f) {
  const v = value(f);
  if (f === "terms") return v ? "" : "Accept the terms and conditions.";
  if (f === "workshop") return v ? "" : "Select a workshop.";
  if (!v) return f === "year" ? "Select your year of study." : `Enter your ${f === "college" ? "college name" : f === "name" ? "full name" : f}.`;
  if (f === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email, like name@example.com.";
  if (f === "phone" && !/^\d{10}$/.test(v)) return "Use exactly 10 digits.";
  return "";
}

function showError(f, message) {
  $(`#${f}-error`).textContent = message;
  $$(`[name="${f}"]`).forEach(el => el.setAttribute("aria-invalid", String(!!message)));
}

// Show all errors on one step; returns true when the step is valid
function validateStep(i) {
  const bad = stepFields[i].filter(f => { const m = check(f); showError(f, m); return m; });
  if (bad.length) {
    $("#status").textContent = `${bad.length} field(s) need attention.`;
    $(`[name="${bad[0]}"]`).focus();
  }
  return !bad.length;
}

function fillList(list, rows) {
  list.textContent = "";
  rows.forEach(([k, v]) => {
    const row = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k; dd.textContent = v;
    row.append(dt, dd); list.append(row);
  });
}
const details = () => Object.keys(labels).map(f => [labels[f], value(f)]);

function goTo(i, focus = true) {
  current = i;
  steps.forEach((s, n) => s.hidden = n !== i);
  $("#bar").value = i + 1;
  $("#stepText").textContent = `Step ${i + 1} of 4`;
  $("#prev").hidden = i === 0;
  $("#next").textContent = i === 3 ? "Register" : "Next";
  if (i === 3) fillList($("#summary"), details());
  $("#status").textContent = `Step ${i + 1} of 4`;
  if (focus) steps[i].querySelector("legend").focus();
}

["input", "change"].forEach(type => form.addEventListener(type, e => {
  const f = e.target.name;
  if ($(`#${f}-error`).textContent) showError(f, check(f));
}));

form.addEventListener("submit", e => {
  e.preventDefault();
  if (!validateStep(current)) return;
  if (current < 3) return goTo(current + 1);
  // Recheck earlier steps (a field may have changed)
  const wrong = stepFields.findIndex(list => list.some(check));
  if (wrong >= 0) { goTo(wrong); validateStep(wrong); return; }
  showTicket();
});
$("#prev").onclick = () => goTo(current - 1);

function showTicket() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0];
  const id = "EVT30-" + n.toString(36).toUpperCase();
  fillList($("#ticketData"), [...details().filter(r => r[0] !== "Phone" && r[0] !== "Year"), ["Status", "✓ Registered (demo)"], ["ID", id]]);
  const qr = $("#qr");
  qr.textContent = "";
  for (let i = 0; i < 121; i++) {
    const cell = document.createElement("i");
    if (Math.random() > .5) cell.className = "on";
    qr.append(cell);
  }
  form.hidden = true;
  $("#done").hidden = false;
  $("#status").textContent = "Registration successful.";
  $("#doneTitle").focus();
}

$("#print").onclick = () => window.print();
$("#again").onclick = () => {
  form.reset();
  stepFields.flat().forEach(f => showError(f, ""));
  $("#done").hidden = true;
  form.hidden = false;
  goTo(0);
};

// Workshop cards update the form
$$(".pick").forEach(button => button.onclick = () => {
  form.elements.workshop.value = button.dataset.w;
  showError("workshop", "");
  if (!$("#done").hidden) $("#again").click();
  else if (current === 3) fillList($("#summary"), details());
  $("#register").scrollIntoView();
  $("#status").textContent = button.dataset.w + " selected.";
});

// Mobile menu
const menu = $("#menu"), links = $("#links");
function setMenu(open) { links.classList.toggle("open", open); menu.setAttribute("aria-expanded", String(open)); }
menu.onclick = () => setMenu(!links.classList.contains("open"));
links.onclick = e => { if (e.target.closest("a")) setMenu(false); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && links.classList.contains("open")) { setMenu(false); menu.focus(); } });

// Animations: skipped if GSAP fails to load or motion is reduced
if (window.gsap && window.ScrollTrigger && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.from(".hero h1", { y: 60, opacity: 0, duration: 1, delay: 1.1 });
  $$(".reveal").forEach(s => gsap.from(s.children, { y: 40, opacity: 0, stagger: .1, scrollTrigger: { trigger: s, start: "top 80%" } }));
  gsap.to(".scene", { y: 120, scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  // Magnetic buttons on mouse devices
  if (matchMedia("(pointer: fine)").matches) $$(".btn").forEach(b => {
    b.onpointermove = e => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .15, y: (e.clientY - r.top - r.height / 2) * .25 }); };
    b.onpointerleave = () => gsap.to(b, { x: 0, y: 0 });
  });
}
