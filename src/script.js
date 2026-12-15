(function () {
  var btn = document.querySelector("[data-nav-toggle]");
  var nav = document.querySelector("[data-nav]");

  function closeNav() {
    if (!btn || !nav) return;
    btn.setAttribute("aria-expanded", "false");
    nav.classList.remove("is-open");
    btn.textContent = "Menu";
  }

  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", open ? "false" : "true");
      nav.classList.toggle("is-open", !open);
      btn.textContent = open ? "Menu" : "Close";
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  var select = document.querySelector('select[name="package"]');
  var params = new URLSearchParams(window.location.search);
  if (select) {
    var wanted = params.get("package");
    var map = { starter: "Starter", pro: "Pro", premium: "Premium" };
    if (wanted && map[wanted]) select.value = map[wanted];
  }
  if (params.get("care") === "1") {
    var careBox = document.querySelector('input[name="care-plan"]');
    if (careBox) careBox.checked = true;
  }

  var started = false;
  function startTracking() {
    if (started) return;
    started = true;

    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = gtag;
    gtag("js", new Date());
    gtag("config", "G-LGBZE8QP5E");
    var ga = document.createElement("script");
    ga.src = "https://www.googletagmanager.com/gtag/js?id=G-LGBZE8QP5E";
    ga.async = true;
    document.head.appendChild(ga);

    if (!window.fbq) {
      var n = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      window.fbq = n;
      window._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = "2.0";
      n.queue = [];
      var pixel = document.createElement("script");
      pixel.async = true;
      pixel.src = "https://connect.facebook.net/en_US/fbevents.js";
      document.head.appendChild(pixel);
    }
    window.fbq("init", "973776965424046");
    window.fbq("track", "PageView");
  }

  ["pointerdown", "keydown", "scroll"].forEach(function (name) {
    window.addEventListener(name, startTracking, { once: true, passive: true });
  });
})();
