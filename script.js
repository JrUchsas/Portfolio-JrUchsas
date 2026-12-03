/* ============================================================
   Uchsas — portfolio interactions
   ============================================================ */

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Year ─────────────────────────────────────────────────────── */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ── Scroll progress & sticky nav ────────────────────────────── */
const bar = document.getElementById("progressBar");
const nav = document.getElementById("nav");
const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

let scrollRange = 0;
let ticking = false;
let isStuck = false;

function measureLayout() {
  scrollRange = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function setActiveNav(id) {
  navLinks.forEach((link) => {
    link.classList.toggle("is-active", Boolean(id) && link.getAttribute("href") === `#${id}`);
  });
}

function updateScroll() {
  const scrolled = window.scrollY;
  if (scrollRange <= 0) measureLayout();

  if (bar) {
    const progress = scrollRange > 0 ? Math.min(1, Math.max(0, scrolled / scrollRange)) : 0;
    bar.style.transform = `scaleX(${progress.toFixed(4)})`;
  }

  const stuck = scrolled > 24;
  if (nav && stuck !== isStuck) {
    isStuck = stuck;
    nav.classList.toggle("is-stuck", stuck);
  }

  if (scrolled < 120) {
    setActiveNav(null);
  } else if (scrollRange > 0 && scrolled >= scrollRange - 4 && sections.length) {
    setActiveNav(sections[sections.length - 1].id);
  }

  ticking = false;
}

window.addEventListener("scroll", () => {
  if (!ticking) {
    window.requestAnimationFrame(updateScroll);
    ticking = true;
  }
}, { passive: true });

window.addEventListener("resize", () => {
  measureLayout();
  updateScroll();
}, { passive: true });

if ("ResizeObserver" in window) {
  new ResizeObserver(() => {
    measureLayout();
    updateScroll();
  }).observe(document.documentElement);
}

measureLayout();
updateScroll();

/* ── Pause off-screen hero animations ────────────────────────── */
const hero = document.getElementById("top");
if (hero && "IntersectionObserver" in window && !prefersReduced) {
  const heroObserver = new IntersectionObserver((entries) => {
    hero.classList.toggle("is-offscreen", !entries[0].isIntersecting);
  }, { threshold: 0 });
  heroObserver.observe(hero);
}

/* ── Reveal on scroll ────────────────────────────────────────── */
const revealables = Array.from(document.querySelectorAll("[data-reveal]"));

function markRevealed(el, observer) {
  el.classList.add("is-in");
  if (observer) observer.unobserve(el);
  if (el.style.getPropertyValue("--delay")) {
    window.setTimeout(() => el.style.removeProperty("--delay"), 850);
  }
}

if (prefersReduced || !("IntersectionObserver" in window)) {
  revealables.forEach((el) => el.classList.add("is-in"));
} else {
  const groups = new Map();
  revealables.forEach((el) => {
    const parent = el.parentElement;
    const i = groups.get(parent) || 0;
    if (i > 0) el.style.setProperty("--delay", `${Math.min(i * 0.06, 0.3)}s`);
    groups.set(parent, i + 1);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) markRevealed(entry.target, io);
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });

  revealables.forEach((el) => io.observe(el));

  const revealAboveFold = () => {
    const vh = window.innerHeight;
    revealables.forEach((el) => {
      if (el.classList.contains("is-in")) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.95 && rect.bottom > 0) {
        markRevealed(el, io);
      }
    });
  };

  window.setTimeout(revealAboveFold, 60);
  window.addEventListener("load", revealAboveFold, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) revealAboveFold();
  });
}

/* ── Active nav link spy ─────────────────────────────────────── */
if ("IntersectionObserver" in window && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    if (window.scrollY < 120) return;
    entries.forEach((entry) => {
      if (entry.isIntersecting) setActiveNav(entry.target.id);
    });
  }, { rootMargin: "-40% 0px -50% 0px" });

  sections.forEach((s) => spy.observe(s));
}

/* ── Pointer spotlight & gentle 3D tilt on project cards ─────── */
if (!prefersReduced && window.matchMedia("(hover: hover)").matches) {
  document.querySelectorAll(".project").forEach((card) => {
    const hasTilt = card.hasAttribute("data-tilt");
    let raf = null;
    let lastX = 0;
    let lastY = 0;

    card.addEventListener("pointerenter", () => {
      if (hasTilt) card.classList.add("is-tilting");
    });

    card.addEventListener("pointermove", (e) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const r = card.getBoundingClientRect();
        const x = lastX - r.left;
        const y = lastY - r.top;
        card.style.setProperty("--mx", `${x.toFixed(1)}px`);
        card.style.setProperty("--my", `${y.toFixed(1)}px`);

        if (hasTilt && r.width > 0 && r.height > 0) {
          const px = x / r.width - 0.5;
          const py = y / r.height - 0.5;
          card.style.transform = `perspective(900px) rotateX(${(-py * 2.4).toFixed(2)}deg) rotateY(${(px * 2.4).toFixed(2)}deg) translateY(-3px)`;
        }
        raf = null;
      });
    }, { passive: true });

    card.addEventListener("pointerleave", () => {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = null;
      }
      if (hasTilt) {
        card.classList.remove("is-tilting");
        card.style.transform = "";
      }
    });
  });
}

/* ── Smooth anchor offset for the fixed header ───────────────── */
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const id = link.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - (id === "#top" ? 0 : 72);
    window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
    history.replaceState(null, "", id);
  });
});
