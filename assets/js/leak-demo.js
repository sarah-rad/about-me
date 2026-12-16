/* "What does this visit give away?" demo for the at-risk groups research card.
   Step 1 reads only what the browser hands to any page; nothing leaves the device.
   Step 2 runs only on a second click: it asks geojs.io what the visitor's IP address reveals.
   Nothing is stored. */
(function () {
  var open = document.getElementById("leak-open");
  var panel = document.getElementById("leak-panel");
  if (!open || !panel) return;

  var out = document.getElementById("leak-out");
  var ipButton = document.getElementById("leak-ip");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var started = false;

  /* Adds one finding. textContent keeps outside data from being treated as HTML. */
  function line(label, value, aside) {
    var row = document.createElement("div");
    row.className = "leak-row";
    [["dt", label, ""], ["dd", value, ""], ["dd", aside, "leak-aside"]].forEach(function (part) {
      if (!part[1]) return;
      var el = document.createElement(part[0]);
      el.textContent = part[1];
      if (part[2]) el.className = part[2];
      row.appendChild(el);
    });
    out.appendChild(row);
  }

  /* Shows findings one at a time, for drama. */
  function reveal(findings, done) {
    var i = 0;
    (function next() {
      if (i >= findings.length) { if (done) done(); return; }
      line.apply(null, findings[i++]);
      if (calm) next(); else setTimeout(next, 450);
    })();
  }

  function device() {
    var ua = navigator.userAgent;
    var os = /iPhone/.test(ua) ? "an iPhone"
      : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? "an iPad"
      : /Android/.test(ua) ? "an Android device"
      : /CrOS/.test(ua) ? "a Chromebook"
      : /Macintosh/.test(ua) ? "a Mac"
      : /Windows/.test(ua) ? "a Windows PC"
      : /Linux/.test(ua) ? "a Linux machine" : "a device I don't recognize";
    var browser = /Edg/.test(ua) ? "Edge"
      : /Firefox|FxiOS/.test(ua) ? "Firefox"
      : /Chrome|CriOS/.test(ua) ? "Chrome"
      : /Safari/.test(ua) ? "Safari" : "";
    return os + (browser ? ", using " + browser : "");
  }

  function graphics() {
    try {
      var gl = document.createElement("canvas").getContext("webgl");
      var info = gl.getExtension("WEBGL_debug_renderer_info");
      var name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      var chip = /Apple M\d+( (Pro|Max|Ultra))?|(GeForce|Radeon|Iris|Adreno|Mali)[^,()\/]*/.exec(name);
      return chip ? chip[0].trim() : "";
    } catch (e) { return ""; }
  }

  function language() {
    var codes = (navigator.languages || [navigator.language]).map(function (l) { return l.split("-")[0]; });
    codes = codes.filter(function (c, i) { return c && codes.indexOf(c) === i; });
    try {
      var names = new Intl.DisplayNames(["en"], { type: "language" });
      return codes.map(function (c) { return names.of(c); }).join(", ");
    } catch (e) { return codes.join(", "); }
  }

  function battery() {
    if (!navigator.getBattery) return Promise.resolve(null);
    var timeout = new Promise(function (ok) { setTimeout(ok, 800, null); });
    return Promise.race([navigator.getBattery(), timeout]).catch(function () { return null; });
  }

  function localFindings(power) {
    var found = [];
    var now = new Date();
    var hour = now.getHours();
    var zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";

    found.push(["your device", device()]);

    var specs = [];
    if (graphics()) specs.push(graphics() + " graphics");
    if (navigator.hardwareConcurrency) specs.push(navigator.hardwareConcurrency + " processor cores");
    if (navigator.deviceMemory) specs.push("at least about " + navigator.deviceMemory + " GB of memory");
    if (specs.length) found.push(["inside it", specs.join(", "), "Enough of these details together can single out your device."]);

    if (power && !(power.level === 1 && power.charging)) {
      found.push(["your battery", Math.round(power.level * 100) + "%, " + (power.charging ? "charging" : "not charging"),
        !power.charging && power.level <= 0.3 ? "You might want to find an outlet." : ""]);
    }

    found.push(["your clock", now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + (zone ? ", " + zone.replace(/_/g, " ") : ""),
      hour < 5 ? "Shouldn't you be asleep?" : ""]);

    if (language()) found.push(["you read", language()]);

    if (document.referrer) {
      try {
        var from = new URL(document.referrer).hostname;
        if (from !== location.hostname) found.push(["you came from", from]);
      } catch (e) { /* unreadable referrer: skip */ }
    }

    if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") {
      found.push(["your settings", "you've asked not to be tracked", "Ironically, that helps you stand out too."]);
    }
    return found;
  }

  function networkGuess(org) {
    if (/universit|college|institute of tech|school/i.test(org)) return "So you probably study or work there, or you're visiting.";
    if (/hosting|cloud|datacamp|m247|digitalocean|amazon|google|vpn|akamai|ovh/i.test(org)) return "That looks like a VPN or a data center. Nice try, or nice work.";
    if (/t-mobile|wireless|cellular|mobile/i.test(org)) return "That could be your phone's data plan.";
    if (/comcast|charter|cox|verizon|at&t|att-|spectrum|frontier|centurylink/i.test(org)) return "That looks like a home internet provider. They know which account this is.";
    return "";
  }

  function lookUpIp() {
    ipButton.disabled = true;
    ipButton.textContent = "looking you up…";
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 8000);
    fetch("https://get.geojs.io/v1/ip/geo.json", { signal: stop.signal, referrerPolicy: "no-referrer", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        var place = [d.city, d.region, d.country].filter(Boolean).join(", ");
        var org = (d.organization_name || "").replace(/^[A-Z0-9-]+ - /, "");
        var found = [["your ip address", d.ip]];
        if (place) found.push(["you're near", place, "A guess from your IP address, so it can be off by a city or more."]);
        if (org) found.push(["your network", org, networkGuess(org)]);
        found.push(["so what?", "Every site you visit can see this. Your internet provider can also see which sites those are. For someone at a protest or seeking reproductive care, that can be dangerous."]);
        ipButton.hidden = true;
        reveal(found);
      })
      .catch(function () {
        ipButton.disabled = false;
        ipButton.textContent = "lookup blocked or failed. try again?";
      })
      .then(function () { clearTimeout(timer); });
  }

  open.addEventListener("click", function () {
    var show = panel.hidden;
    panel.hidden = !show;
    open.setAttribute("aria-expanded", String(show));
    if (!show) return;
    panel.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    if (started) return;
    started = true;
    battery().then(function (power) {
      reveal(localFindings(power), function () { ipButton.hidden = false; });
    });
  });
  ipButton.addEventListener("click", lookUpIp);
  open.hidden = false;
})();
