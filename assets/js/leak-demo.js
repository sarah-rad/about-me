/* Lists the facts a website receives about its visitor, on the at-risk groups page (at-risk.html).
   Step 1 reads only what the browser gives any page, with no permission prompts; nothing leaves the device.
   Facts the browser doesn't provide are left out.
   Step 2 runs only on a second click: it asks geojs.io what the visitor's IP address reveals.
   Nothing is stored: what the visitor did on the page is held in memory and gone when it closes. */
(function () {
  var open = document.getElementById("leak-open");
  var panel = document.getElementById("leak-panel");
  if (!open || !panel) return;

  var out = document.getElementById("leak-out");
  var total = document.getElementById("leak-total");
  var ipStep = document.getElementById("leak-ip-step");
  var ipButton = document.getElementById("leak-ip");
  var calm = matches("(prefers-reduced-motion: reduce)");
  var started = false;
  var count = 0;

  /* ---------- What the visitor does before clicking ---------- */
  var tabSwitches = 0;
  var mouse = null;
  var furthest = 0;
  var hovered = [];
  var opened = [];

  function noteScroll() {
    var page = document.documentElement;
    furthest = Math.max(furthest, Math.min(100, Math.round((window.scrollY + window.innerHeight) / page.scrollHeight * 100)));
  }
  function remember(list, name) { if (list.indexOf(name) < 0) list.push(name); }

  noteScroll();
  document.addEventListener("visibilitychange", function () { if (document.hidden) tabSwitches++; });
  window.addEventListener("scroll", noteScroll, { passive: true });
  window.addEventListener("mousemove", function (e) { mouse = e.clientX + ", " + e.clientY; }, { passive: true });
  document.querySelectorAll("[data-watch]").forEach(function (link) {
    var name = link.getAttribute("data-watch");
    link.addEventListener("mouseenter", function () { remember(hovered, name); });
    link.addEventListener("click", function () { remember(opened, name); });
  });

  /* ---------- Helpers ---------- */
  function matches(query) { return window.matchMedia(query).matches; }
  function yesNo(value) { return typeof value === "boolean" ? (value ? "yes" : "no") : ""; }
  function unit(value, name) { return value || value === 0 ? value + " " + name : ""; }

  /* Resolves to null if the browser refuses or hasn't answered in time. */
  function within(ms, ask) {
    var timeout = new Promise(function (ok) { setTimeout(ok, ms, null); });
    var answer;
    try { answer = Promise.resolve(ask()); } catch (e) { answer = null; }
    return Promise.race([answer, timeout]).catch(function () { return null; });
  }

  /* Shows groups of facts one line at a time. textContent keeps outside data from being treated as HTML. */
  function reveal(groups, done) {
    var steps = [];
    groups.forEach(function (group) {
      var facts = group[1].filter(function (f) { return f[1] !== "" && f[1] !== null && f[1] !== undefined; });
      if (!facts.length) return;
      var list = document.createElement("dl");
      steps.push(function () {
        var title = document.createElement("h3");
        title.textContent = group[0];
        out.appendChild(title);
        out.appendChild(list);
      });
      facts.forEach(function (fact) {
        steps.push(function () {
          var row = document.createElement("div");
          row.className = "leak-row";
          ["dt", "dd"].forEach(function (tag, i) {
            var el = document.createElement(tag);
            el.textContent = fact[i];
            row.appendChild(el);
          });
          list.appendChild(row);
          count++;
        });
      });
    });
    (function next() {
      if (!steps.length) {
        total.textContent = "That's " + count + " facts.";
        done();
        return;
      }
      steps.shift()();
      if (calm) next(); else setTimeout(next, 90);
    })();
  }

  /* ---------- Reading the facts ---------- */
  function graphics() {
    try {
      var gl = document.createElement("canvas").getContext("webgl");
      var info = gl.getExtension("WEBGL_debug_renderer_info");
      return gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    } catch (e) { return ""; }
  }

  /* A font is installed if text set in it has a different width from the fallback. */
  function installed(fonts) {
    var pen = document.createElement("canvas").getContext("2d");
    function width(family) { pen.font = "72px " + family; return pen.measureText("mmmwwwiiillQ@0").width; }
    return fonts.filter(function (font) {
      return ["monospace", "serif"].every(function (base) { return width('"' + font + '", ' + base) !== width(base); });
    });
  }

  /* Ad blockers hide elements with names like these. */
  function adBlocker() {
    var bait = document.createElement("div");
    bait.className = "adsbox ad-banner ad-placement";
    bait.style.cssText = "position:absolute;left:-999px;width:10px;height:10px";
    document.body.appendChild(bait);
    return new Promise(function (ok) {
      setTimeout(function () {
        var blocked = bait.offsetHeight === 0;
        bait.remove();
        ok(blocked);
      }, 150);
    });
  }

  /* One reading from the motion sensor. Only listens, never asks for permission. */
  function motion() {
    return new Promise(function (ok) {
      window.addEventListener("devicemotion", function read(e) {
        var g = e.accelerationIncludingGravity;
        if (!g || g.x === null || g.y === null || g.z === null) return;
        window.removeEventListener("devicemotion", read);
        ok([g.x, g.y, g.z].map(function (n) { return n.toFixed(1); }).join(", "));
      });
    });
  }

  function ask() {
    return Promise.all([
      within(800, function () {
        return navigator.userAgentData.getHighEntropyValues(["architecture", "bitness", "model", "platformVersion", "fullVersionList"]);
      }),
      within(800, function () { return navigator.getBattery(); }),
      within(800, function () { return navigator.keyboard.getLayoutMap(); }),
      within(800, function () { return navigator.storage.estimate(); }),
      within(800, motion),
      within(800, adBlocker)
    ]);
  }

  function facts(seconds, answers) {
    var exact = answers[0] || {}, battery = answers[1], keys = answers[2], storage = answers[3], sensor = answers[4], blocker = answers[5];
    var net = navigator.connection || {};
    var when = Intl.DateTimeFormat().resolvedOptions();
    var now = new Date();
    var root = document.documentElement;

    var versions = (exact.fullVersionList || [])
      .filter(function (b) { return !/not.*brand/i.test(b.brand); })
      .map(function (b) { return b.brand + " " + b.version; }).join(", ");
    var extensions = [
      blocker && "an ad blocker",
      (document.body.hasAttribute("data-gr-ext-installed") || document.body.hasAttribute("data-new-gr-c-s-check-loaded")) && "Grammarly",
      root.hasAttribute("data-darkreader-mode") && "Dark Reader"
    ].filter(Boolean).join(", ");
    var fonts = installed(["Arial", "Helvetica Neue", "Times New Roman", "Georgia", "Calibri", "Cambria", "Segoe UI", "Roboto", "Ubuntu", "Menlo", "Consolas",
      "Fira Code", "Source Code Pro", "Hack", "Inconsolata", "MesloLGS NF", "Latin Modern Roman", "CMU Serif", "Adobe Garamond Pro", "Myriad Pro"]);

    return [
      ["sent automatically with every page you open", [
        ["browser identification", navigator.userAgent],
        ["languages", (navigator.languages || [navigator.language]).join(", ")],
        ["page you came from", document.referrer || "not given"],
        ["asked not to be tracked", yesNo(Boolean(navigator.globalPrivacyControl || navigator.doNotTrack === "1"))]
      ]],
      ["your device", [
        ["operating system", exact.platformVersion ? exact.platform + " " + exact.platformVersion : navigator.platform],
        ["model", exact.model],
        ["processor type", exact.architecture ? exact.architecture + (exact.bitness ? ", " + exact.bitness + "-bit" : "") : ""],
        ["processor cores", navigator.hardwareConcurrency],
        ["memory", navigator.deviceMemory ? "about " + navigator.deviceMemory + " GB" : ""],
        ["graphics chip", graphics()],
        ["touch points supported", navigator.maxTouchPoints],
        ["battery level", battery ? Math.round(battery.level * 100) + "%" : ""],
        ["charging", battery ? yesNo(battery.charging) : ""],
        ["motion sensor (x, y, z)", sensor]
      ]],
      ["your browser", [
        ["exact version", versions],
        ["cookies allowed", yesNo(navigator.cookieEnabled)],
        ["opens PDFs itself", yesNo(navigator.pdfViewerEnabled)],
        ["controlled by software", yesNo(navigator.webdriver)],
        ["storage offered to this site", storage && storage.quota ? Math.round(storage.quota / 1e9) + " GB" : ""],
        ["extensions detected", extensions],
        ["fonts detected", fonts.join(", ")]
      ]],
      ["your screen", [
        ["screen size", screen.width + " × " + screen.height],
        ["space left by menus and docks", screen.availWidth + " × " + screen.availHeight],
        ["window size", window.innerWidth + " × " + window.innerHeight],
        ["window position", window.screenX + ", " + window.screenY],
        ["pixel density", Math.round(window.devicePixelRatio * 100) / 100 + "×"],
        ["color depth", unit(screen.colorDepth, "bits")],
        ["wide color range", yesNo(matches("(color-gamut: p3)"))],
        ["orientation", screen.orientation ? screen.orientation.type.split("-")[0] : ""],
        ["more than one screen", yesNo(screen.isExtended)]
      ]],
      ["your settings", [
        ["dark mode", yesNo(matches("(prefers-color-scheme: dark)"))],
        ["reduced motion", yesNo(calm)],
        ["increased contrast", yesNo(matches("(prefers-contrast: more)"))],
        ["inverted colors", yesNo(matches("(inverted-colors: inverted)"))],
        ["default text size", getComputedStyle(root).fontSize],
        ["uses a mouse or trackpad", yesNo(matches("(any-pointer: fine)"))],
        ["top row of your keyboard", keys ? ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY"].map(function (k) { return keys.get(k) || ""; }).join("") : ""]
      ]],
      ["your time and place", [
        ["time zone", when.timeZone],
        ["local time", now.toLocaleString()],
        ["regional format", when.locale],
        ["calendar", when.calendar]
      ]],
      ["your connection", [
        ["speed category", net.effectiveType],
        ["estimated download speed", unit(net.downlink, "Mbps")],
        ["estimated delay", unit(net.rtt, "ms")],
        ["data saver on", yesNo(net.saveData)]
      ]],
      ["what you just did", [
        ["time before you clicked", seconds + (seconds === 1 ? " second" : " seconds")],
        ["times you left this tab", tabSwitches],
        ["how far down you got", furthest + "% of the page"],
        ["last mouse position", mouse],
        ["papers you hovered over", hovered.join(", ")],
        ["papers you opened", opened.join(", ")],
        ["pages visited in this tab", window.history.length]
      ]]
    ];
  }

  function lookUpIp() {
    ipButton.disabled = true;
    ipButton.textContent = "looking it up…";
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 8000);
    fetch("https://get.geojs.io/v1/ip/geo.json", { signal: stop.signal, referrerPolicy: "no-referrer", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        ipStep.hidden = true;
        reveal([["your ip address, and what it reveals", [
          ["ip address", d.ip],
          ["approximate city", d.city],
          ["region", d.region],
          ["country", d.country],
          ["approximate coordinates", d.latitude && d.longitude ? d.latitude + ", " + d.longitude : ""],
          ["time zone of that place", d.timezone],
          ["network owner", d.organization_name],
          ["network number", d.asn ? "AS" + d.asn : ""]
        ]]], function () {});
      })
      .catch(function () {
        ipButton.disabled = false;
        ipButton.textContent = "lookup blocked or failed. try again?";
      })
      .then(function () { clearTimeout(timer); });
  }

  open.addEventListener("click", function () {
    var show = panel.hidden;
    var seconds = Math.max(1, Math.round(performance.now() / 1000));
    panel.hidden = !show;
    open.setAttribute("aria-expanded", String(show));
    if (!show || started) return;
    started = true;
    ask().then(function (answers) {
      reveal(facts(seconds, answers), function () { ipStep.hidden = false; });
    });
  });
  ipButton.addEventListener("click", lookUpIp);
  open.hidden = false;
})();
