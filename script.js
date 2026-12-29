/**
 * A.V.R. Real Estate & Housing
 * 1. Light and dark mode, remembered on this device.
 * 2. Phone menu.
 * 3. Sections fade up once as they scroll into view.
 * 4. Current requirements (switched off for now).
 */

// ---- Settings -------------------------------------------------------------
// Set to true to show the Current Requirements section and its menu link.
const SHOW_REQUIREMENTS = false;
// Optional: the "Publish to web" CSV link of the requirements Google Sheet.
// Columns: List (Wanted or Available), Type, Area, Size, Show (Yes or No).
// Leave empty to use the rows written in index.html.
const SHEET_CSV_URL = "";
// ---------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // --- Light and dark mode ---
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    const label = () =>
      toggle.setAttribute("aria-label", root.classList.contains("dark") ? "Switch to light mode" : "Switch to dark mode");
    label();
    toggle.addEventListener("click", () => {
      const next = root.classList.contains("dark") ? "light" : "dark";
      root.classList.remove("light", "dark");
      root.classList.add(next);
      localStorage.setItem("theme", next);
      label();
    });
  }

  // --- Phone menu ---
  const menuBtn = document.getElementById("menu-btn");
  const nav = document.getElementById("nav");
  if (menuBtn && nav) {
    const close = () => {
      nav.classList.remove("open");
      menuBtn.setAttribute("aria-expanded", "false");
    };
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", close));
  }

  // --- Current requirements ---
  if (SHOW_REQUIREMENTS) {
    document.querySelectorAll("[data-req]").forEach((el) => (el.hidden = false));
    if (SHEET_CSV_URL) loadSheet(SHEET_CSV_URL);
  }

  // --- Fade up once on scroll (same idea as the old site) ---
  const items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add("in"));
  }
});

// Picks an icon from the words in the Type column.
function iconFor(type) {
  const t = type.toLowerCase();
  const icons = window.AVR_ICONS || {};
  if (t.includes("farm") || t.includes("agri")) return icons.farm;
  if (t.includes("warehouse") || t.includes("godown")) return icons.ware;
  if (t.includes("shed")) return icons.shed;
  if (t.includes("industrial") || t.includes("factory")) return icons.ind;
  if (t.includes("plot") || t.includes("land")) return icons.plots;
  return icons.deal;
}

// Reads a simple CSV (handles quoted cells).
function parseCSV(text) {
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

async function loadSheet(url) {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return;
    const [head, ...data] = parseCSV(await res.text());
    const col = (name) => head.findIndex((h) => h.trim().toLowerCase() === name);
    const L = col("list"), T = col("type"), A = col("area"), S = col("size"), V = col("show");
    if (L < 0 || T < 0) return;
    document.querySelectorAll(".rows[data-list]").forEach((box) => {
      const want = box.dataset.list.toLowerCase();
      const html = data
        .filter((r) => (r[L] || "").trim().toLowerCase() === want)
        .filter((r) => V < 0 || (r[V] || "").trim().toLowerCase() !== "no")
        .filter((r) => (r[T] || "").trim())
        .map((r) =>
          `<div class="row"><div class="ri">${iconFor(r[T])}</div><div><b>${esc(r[T].trim())}</b><span>${esc((r[A] || "").trim())}</span></div><div class="sz">${esc((r[S] || "").trim())}</div></div>`
        )
        .join("");
      if (html) box.innerHTML = html;
    });
  } catch (e) {
    // Keep the rows written in index.html if the sheet can't be read.
  }
}
