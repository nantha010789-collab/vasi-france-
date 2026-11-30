(function () {
  "use strict";

  const segments = location.pathname.split("/").filter(Boolean);
  const lastSegment = (segments.at(-1) || "").toLowerCase();
  const nestedIndex = ["admin", "publicity"].includes(lastSegment);
  const page = lastSegment.includes(".")
    ? lastSegment
    : (lastSegment && !nestedIndex ? `${lastSegment}.html` : "index.html");
  const parent = nestedIndex
    ? lastSegment
    : (segments.at(-2) || "").toLowerCase();

  const rootPages = new Set([
    "index.html",
    "app.html",
    "404.html",
    "app-easy.html",
    "app-fixed.html",
    "partner-register.html",
    "partner-register-v2.html",
    "partner.html",
    "vasi-admin.html",
    "vasi-app.html",
    "vasi-clean-start.html",
    "vasi-flow.html",
    "driver-home.html",
    "vasi-new.html",
    "vasi-rich.html",
    "vasi-ui.html",
    "vasi.html",
  ]);

  // The customer home screens and invisible redirect shims must not show a back
  // control. A nested index (admin/publicity) is still a secondary screen.
  if (page === "admin-login.html" || (parent === "admin" && page === "index.html")) return;
  if (rootPages.has(page) && !["admin", "publicity"].includes(parent)) return;

  const fallbacks = {
    "account.html": "/app",
    "activity.html": "/app",
    "admin-discounts.html": "vasi-admin.html",
    "admin-login.html": "/app",
    "auth.html": "/app",
    "business-account.html": "account.html",
    "contact.html": "/app",
    "delete-account.html": "settings.html#privacy",
    "delivery-driver.html": "driver-home.html",
    "delivery.html": "/app",
    "driver.html": "driver-home.html",
    "food-checkout.html": "food.html",
    "food.html": "/app",
    "food-orders.html": "food.html",
    "group-order.html": "food.html",
    "help.html": "/app",
    "legal.html": "/app",
    "partner-admin.html": "vasi-admin.html",
    "partner-register-v2.html": "/app",
    "partners.html": "/app",
    "pricing-admin.html": "vasi-admin.html",
    "restaurant-admin.html": "vasi-admin.html",
    "restaurant-dashboard.html": "partner.html",
    "restaurant-orders.html": "restaurant-dashboard.html",
    "restaurant-register-form.html": "partner.html",
    "restaurant-register.html": "partner.html",
    "ride-chat.html": "ride-flow.html",
    "ride-flow.html": "/app",
    "ride-history.html": "account.html",
    "safety.html": "/app",
    "settings.html": "account.html",
    "share-ride.html": "/app",
    "support-admin.html": "vasi-admin.html",
    "support.html": "/app",
  };

  let fallback = fallbacks[page] || "/app";
  if (page === "auth.html") {
    const params = new URLSearchParams(location.search);
    const surface = params.get("surface");
    const role = params.get("role");
    if (surface === "driver" || ["ride", "courier"].includes(role)) fallback = "driver-home.html";
    if (surface === "partner" || role === "restaurant") fallback = "partner.html";
  }
  if (segments[0]?.toLowerCase() === "website") fallback = "/website";
  if (parent === "admin" || fallback === "vasi-admin.html") fallback = "/admin/";
  if (parent === "publicity") fallback = "../index.html";

  const labels = {
    fr: "Retour",
    en: "Back",
    ta: "பின்செல்",
    de: "Zurück",
    ar: "رجوع",
    hi: "वापस",
  };

  function currentLanguage() {
    const usesPageLanguage = document.body?.hasAttribute("data-fr-title") &&
      document.body?.hasAttribute("data-en-title");
    const stored = usesPageLanguage
      ? localStorage.getItem("vasiBusinessLanguage")
      : (localStorage.getItem("vasi_language") || localStorage.getItem("vasiBusinessLanguage"));
    return labels[stored] ? stored : (document.documentElement.lang || "fr").slice(0, 2).toLowerCase();
  }

  function updateLabel(control) {
    const label = labels[currentLanguage()] || labels.fr;
    control.setAttribute("aria-label", label);
    control.setAttribute("title", label);
    const text = control.querySelector(".vasi-return-text");
    if (text) text.textContent = label;
  }

  function returnSafely() {
    if (typeof window.vasiRideBack === "function" && window.vasiRideBack()) return;
    let previous = null;
    try { previous = document.referrer ? new URL(document.referrer) : null; } catch (_) {}
    if (previous && previous.origin === location.origin && history.length > 1) {
      history.back();
      return;
    }
    if (history.length <= 1 || !previous || previous.origin !== location.origin)
      location.replace(fallback);
  }

  function install() {
    const explicit = document.querySelector(
      "[data-vasi-return], .back-btn, header .back, .top .back, a[aria-label*='Return' i], button[onclick*='history.back']"
    );
    const host = document.querySelector("header .header-inner, header, .top") || document.body;
    const control = explicit || document.createElement("button");

    if (!explicit) {
      control.type = "button";
      host.prepend(control);
      if (host === document.body) control.classList.add("vasi-return-floating");
    }

    control.classList.add("vasi-return-button");
    control.dataset.vasiReturn = "true";
    control.removeAttribute("onclick");
    if (control.tagName === "A") control.setAttribute("href", fallback);
    control.innerHTML = '<span class="vasi-return-icon" aria-hidden="true">‹</span><span class="vasi-return-text"></span>';
    updateLabel(control);

    control.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
      returnSafely();
    }, true);

    window.addEventListener("vasi:languagechange", function () { updateLabel(control); });
    document.querySelectorAll("[data-lang]").forEach(function (button) {
      button.addEventListener("click", function () { setTimeout(function () { updateLabel(control); }, 0); });
    });
  }

  const style = document.createElement("style");
  style.textContent = `
    .vasi-return-button {
      flex: 0 0 auto !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 7px !important;
      width: auto !important;
      min-width: 44px !important;
      max-width: none !important;
      min-height: 44px !important;
      margin: 0 !important;
      padding: 0 13px 0 9px !important;
      border: 1px solid rgba(255,255,255,.18) !important;
      border-radius: 999px !important;
      background: #151515 !important;
      color: #fff !important;
      box-shadow: 0 7px 22px rgba(0,0,0,.16) !important;
      font: 800 14px/1 Inter, system-ui, sans-serif !important;
      text-decoration: none !important;
      cursor: pointer !important;
      touch-action: manipulation !important;
      -webkit-tap-highlight-color: transparent;
      z-index: 50;
    }
    .vasi-return-button:hover { background: #222 !important; }
    .vasi-return-button:focus-visible { outline: 3px solid #5b9cff !important; outline-offset: 2px !important; }
    .vasi-return-icon { font-size: 29px; font-weight: 500; line-height: 0; transform: translateY(-1px); }
    .vasi-return-floating {
      position: fixed !important;
      top: max(14px, env(safe-area-inset-top, 0px)) !important;
      left: max(14px, env(safe-area-inset-left, 0px)) !important;
    }
    @media (max-width: 390px) {
      .vasi-return-button { min-width: 44px !important; width: 44px !important; padding: 0 !important; }
      .vasi-return-text { position: absolute !important; width: 1px !important; height: 1px !important; padding: 0 !important; margin: -1px !important; overflow: hidden !important; clip: rect(0,0,0,0) !important; white-space: nowrap !important; border: 0 !important; }
    }
  `;
  document.head.appendChild(style);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", install, { once: true });
  else install();
})();
