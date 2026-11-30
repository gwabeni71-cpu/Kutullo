/* watch.js: "Community Watch" tab, powered by RCOS.
   Self-contained: its own settings, mock backend, storage keys and lead queue.
   Plain ES2015 so it also runs in older in-app browsers. */
(function () {
  "use strict";
  var UI = window.BoloUI;
  var h = UI.h;

  /* =====================  SETTINGS YOU MAY EDIT  ===================== */
  var CONFIG = {
    SAMPLE_DATA: true,   // shows the "sample data" strip. Set to false once real reports are connected.
    LEAD_ENDPOINT: "",   // paste a form/webhook URL to send leads for real. Empty = preview mode (saved on this device only).
    WHATSAPP: "27747348910",
    EMAIL: "info@lephikaholdings.co.za",
    WEBSITE: "https://lephikarcos.netlify.app"
  };

  /* =====================  MOCK BACKEND (replace with real API later)  ===================== */
  var st = UI.store("rcos.watch.");
  var now = Date.now();
  function mins(n) { return now - n * 60000; }

  var SEED_REPORTS = [
    { id: "r1", region: "Cape Town", name: "Naledi M.", location: "Sea Point Promenade", ts: mins(12), category: "Suspicious activity", status: "community",
      text: "Two people were watching joggers near the lighthouse end and followed a lady for a few blocks. She went into a café and they left. Please walk in groups after sunset." },
    { id: "r2", region: "Cape Town", name: "Fatima A.", location: "Tafelsig, Mitchells Plain", ts: mins(45), category: "Theft or robbery", status: "verified", confirmedBy: "a police case number is on file",
      text: "Copper cable was stolen again near the station road, and the street lights are out on two blocks. Please be careful after dark." },
    { id: "r3", region: "Cape Town", name: "Pieter v. W.", location: "Cavendish area, Claremont", ts: mins(130), category: "Break-in", status: "community",
      text: "A car window was smashed in the parking area while the owner was shopping. A bag was left on the seat. Please take your valuables with you." },
    { id: "r4", region: "Cape Town", name: "Thandi K.", location: "Beach Road, Sea Point", ts: mins(300), category: "Theft or robbery", status: "verified", confirmedBy: "the local neighbourhood watch",
      text: "A phone was snatched from a woman walking at dusk. Please keep phones out of sight when you walk." },
    { id: "r5", region: "Cape Town", name: "Sandra P.", location: "Library footbridge, Mitchells Plain", ts: mins(1560), category: "Unsafe area (lights, roads)", status: "community",
      text: "The lights on the footbridge near the library have been off for three days. It is very dark in the evenings." },
    { id: "r6", region: "Gauteng", name: "Mpho S.", location: "Protea Gardens park entrance", ts: mins(25), category: "Suspicious activity", status: "community",
      text: "A car has been parked outside the park entrance for hours with nobody inside. We have told the neighbourhood watch." },
    { id: "r7", region: "Gauteng", name: "Lindiwe N.", location: "Community hall, Orlando East, Soweto", ts: mins(70), category: "Break-in", status: "verified", confirmedBy: "the hall committee",
      text: "The hall gate was found forced open this morning. Nothing seems to be missing and the committee has been told." },
    { id: "r8", region: "Gauteng", name: "Sipho M.", location: "Main road to the taxi rank, Meadowlands, Soweto", ts: mins(200), category: "Unsafe area (lights, roads)", status: "community",
      text: "The street lights are not working. It is very dark by 6pm. We have logged it with the municipality." },
    { id: "r9", region: "Gauteng", name: "Thabo R.", location: "Dobsonville, Soweto", ts: mins(360), category: "Theft or robbery", status: "verified", confirmedBy: "two neighbours who saw it",
      text: "Someone tried to steal a car. The alarm scared them off and the neighbours came out to check. Please lock up and use your alarms." },
    { id: "r10", region: "Gauteng", name: "Grace T.", location: "Near the shops, Protea Gardens", ts: mins(1680), category: "Theft or robbery", status: "community",
      text: "Washing and garden tools were taken from a yard at night. Please lock gates and sheds." }
  ];

  var SEED_GOOD = [
    { id: "g1", region: "Cape Town", title: "Local jogger stops mugging", name: "Brandon J.", location: "Sea Point Promenade", ts: mins(90), thanks: 48,
      text: "A jogger shouted and ran towards a man who was grabbing a woman's bag. The man dropped it and ran off. She was shaken but safe. Thank you, Brandon!" },
    { id: "g2", region: "Cape Town", title: "Shop owner helps a lost gogo get home", name: "Aaliyah S.", location: "Mitchells Plain", ts: mins(600), thanks: 73,
      text: "The owner of a corner shop gave a confused elderly lady a chair and a cold drink, phoned her family and waited until they arrived." },
    { id: "g3", region: "Gauteng", title: "Taxi driver returns a lost bag", name: "Zodwa K.", location: "Soweto", ts: mins(150), thanks: 91,
      text: "A taxi driver found a bag with a wallet and ID, drove to the owner's street and handed it back with nothing missing." },
    { id: "g4", region: "Gauteng", title: "Neighbours light up the park path", name: "Nomvula D.", location: "Protea Gardens", ts: mins(900), thanks: 55,
      text: "Neighbours chipped in, fixed the broken lights on the park path and now walk it together in the evenings." }
  ];

  function later(v) { return new Promise(function (resolve) { setTimeout(function () { resolve(v); }, 250); }); }

  var API = {
    listReports: function (region, verifiedOnly) {
      var all = st.get("mine", []).concat(SEED_REPORTS).filter(function (r) {
        return r.region === region && (!verifiedOnly || r.status === "verified");
      }).sort(function (a, b) { return b.ts - a.ts; });
      return later(all);
    },
    listGoodNews: function (region) {
      var th = st.get("thanks", {});
      return later(SEED_GOOD.filter(function (g) { return g.region === region; }).map(function (g) {
        return { id: g.id, region: g.region, title: g.title, name: g.name, location: g.location, ts: g.ts, text: g.text,
          thanks: g.thanks + (th[g.id] ? 1 : 0), thanked: !!th[g.id] };
      }));
    },
    createReport: function (r) {
      var rep = { id: "u" + Date.now(), ts: Date.now(), status: "community", mine: true,
        region: r.region, name: r.name || "Anonymous", location: r.location, category: r.category, text: r.text };
      var mine = st.get("mine", []);
      mine.unshift(rep);
      st.set("mine", mine.slice(0, 30));
      return later(rep);
    },
    toggleThanks: function (id) {
      var th = st.get("thanks", {});
      if (th[id]) delete th[id]; else th[id] = 1;
      st.set("thanks", th);
      return later(!!th[id]);
    },
    submitLead: function (data) { return UI.sendLead("rcos", CONFIG.LEAD_ENDPOINT, data); }
  };

  /* =====================  UI  ===================== */
  var CATEGORIES = ["Theft or robbery", "Break-in", "Suspicious activity", "Unsafe area (lights, roads)", "Other"].map(function (c) { return { value: c, label: c }; });
  var REGIONS = [{ value: "Cape Town", label: "Cape Town" }, { value: "Gauteng", label: "Gauteng" }];

  var root = null;
  var sticky = null;
  var regionSeg = null;
  var goodBox = null;
  var feedBox = null;
  var state = { region: st.get("region", "Cape Town"), verifiedOnly: false, highlight: null };
  var token = 0;

  function icon(name) { return h("span", { class: "n-ico", html: UI.ICONS[name] }); }
  function metaItem(name, text) { return h("span", { class: "n-meta" }, [icon(name), text]); }
  function emergencyNote() {
    return h("div", { class: "kit-note" }, [
      "In an emergency call ", h("a", { href: "tel:10111", text: "10111" }), " (police) or ",
      h("a", { href: "tel:112", text: "112" }), " from a cellphone first."
    ]);
  }

  function reportCard(r) {
    var kids = [
      h("div", { class: "n-row" }, [
        h("strong", { class: "n-name", text: r.name }),
        r.status === "verified" ? UI.badge("Verified", "ok", "check") : UI.badge("Community", "warn")
      ]),
      h("div", { class: "n-line" }, [metaItem("pin", r.location)]),
      h("div", { class: "n-line" }, [metaItem("clock", UI.ago(r.ts)), h("span", { class: "n-tag", text: r.category })]),
      h("p", { class: "n-text", text: r.text })
    ];
    if (r.status === "verified" && r.confirmedBy) kids.push(h("p", { class: "n-confirm", text: "Confirmed by " + r.confirmedBy + "." }));
    if (r.mine) kids.push(h("p", { class: "n-confirm", text: "This is your report. It stays marked Community until a source confirms it." }));
    return h("article", { class: "n-card" + (r.id === state.highlight ? " just" : "") }, kids);
  }

  function goodCard(g) {
    var btn = h("button", { type: "button", class: "btn-thanks" + (g.thanked ? " on" : ""), "aria-pressed": g.thanked ? "true" : "false" },
      [icon("heart"), g.thanked ? "Thanked · " + g.thanks : "Say thank you · " + g.thanks]);
    btn.addEventListener("click", function () {
      API.toggleThanks(g.id).then(function (on) {
        g.thanked = on;
        g.thanks += on ? 1 : -1;
        btn.className = "btn-thanks" + (on ? " on" : "");
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.lastChild.nodeValue = on ? "Thanked · " + g.thanks : "Say thank you · " + g.thanks;
        if (on) UI.toast("Thank you sent");
      });
    });
    return h("article", { class: "n-card good" }, [
      h("h3", { text: g.title }),
      h("div", { class: "n-line" }, [metaItem("pin", g.location), metaItem("clock", UI.ago(g.ts))]),
      h("p", { class: "n-text", text: g.text }),
      h("p", { class: "n-meta", text: "Shared by " + g.name }),
      btn
    ]);
  }

  function renderGood(list) {
    goodBox.innerHTML = "";
    goodBox.hidden = !list.length;
    if (!list.length) return;
    goodBox.appendChild(h("div", { class: "wc-good-head" }, [icon("star"), h("h2", { text: "Good Samaritan" })]));
    goodBox.appendChild(h("p", { class: "wc-good-sub", text: "Neighbours doing good. Say thank you to our community heroes." }));
    list.forEach(function (g) { goodBox.appendChild(goodCard(g)); });
  }

  function renderFeed(list) {
    feedBox.innerHTML = "";
    feedBox.appendChild(h("h2", { class: "wc-feed-title", text: (state.verifiedOnly ? "Verified reports in " : "Recent reports in ") + state.region }));
    if (!list.length) {
      feedBox.appendChild(h("p", { class: "n-empty", text: "No reports to show here yet. If something happened near you, please tap Report Incident." }));
      return;
    }
    list.forEach(function (r) { feedBox.appendChild(reportCard(r)); });
  }

  function refresh() {
    var mine = ++token;
    feedBox.innerHTML = "";
    feedBox.appendChild(h("p", { class: "n-loading", text: "Loading reports…" }));
    Promise.all([API.listGoodNews(state.region), API.listReports(state.region, state.verifiedOnly)]).then(function (res) {
      if (mine !== token) return;
      renderGood(res[0]);
      renderFeed(res[1]);
    });
  }

  /* ---------- Report Incident form ---------- */
  function openReportForm() {
    var name = UI.field({ label: "Your name", name: "name", placeholder: "Leave blank to post as Anonymous", autocomplete: "name", maxlength: 40 });
    var cat = UI.choice({ label: "What happened?", required: true, options: CATEGORIES });
    var where = UI.field({ label: "Where did it happen?", name: "location", required: true, placeholder: "e.g. Sea Point Promenade", help: "A street, suburb or landmark.", maxlength: 80 });
    var region = UI.choice({ label: "Region", required: true, options: REGIONS, value: state.region });
    var desc = UI.field({ label: "What did you see?", name: "desc", required: true, multiline: true, rows: 5, maxlength: 400,
      placeholder: "Describe what happened in a few sentences.", help: "Please do not name or accuse anyone. Just describe what you saw." });
    var ok = UI.checkbox({ name: "truth", label: "I confirm this is true to the best of my knowledge." });
    var submit = h("button", { class: "btn btn-alert btn-xl", type: "submit" }, ["Post report"]);
    var form = h("form", { novalidate: "novalidate" }, [emergencyNote(), name.node, cat.node, where.node, region.node, desc.node, ok.node, submit]);
    var s = UI.sheet({ title: "Report an incident", brand: "rcos" });
    s.body.appendChild(form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = false;
      if (!cat.value()) { cat.error("Please choose what happened."); bad = true; }
      if (!where.value()) { where.error("Please tell us where it happened."); bad = true; } else where.error("");
      if (desc.value().length < 15) { desc.error("Please write a few words about what you saw (at least 15 letters)."); bad = true; } else desc.error("");
      if (!ok.checked()) { ok.error("Please tick the box to confirm."); bad = true; } else ok.error("");
      if (bad) { var first = form.querySelector(".has-error, .kit-error:not(:empty)"); if (first && first.scrollIntoView) first.scrollIntoView({ block: "center" }); return; }
      UI.busy(submit, true, "Posting…");
      API.createReport({ name: name.value(), category: cat.value(), location: where.value(), region: region.value(), text: desc.value() }).then(function (rep) {
        state.region = rep.region;
        st.set("region", state.region);
        regionSeg.set(state.region);
        state.highlight = rep.id;
        s.close();
        refresh();
        UI.toast("Thank you. Your report is posted as Community.");
        window.scrollTo(0, 0);
      });
    });
  }

  /* ---------- Free 72-hour Snapshot lead form ---------- */
  function openLeadForm() {
    var name = UI.field({ label: "Your name", name: "name", required: true, autocomplete: "name", maxlength: 60 });
    var prop = UI.field({ label: "Property or business name", name: "property", required: true, maxlength: 80 });
    var region = UI.choice({ label: "Region", required: true, options: REGIONS, value: state.region });
    var phone = UI.field({ label: "Phone number", name: "phone", required: true, type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "e.g. 082 123 4567", maxlength: 20 });
    var vendor = UI.field({ label: "Current security company", name: "vendor", maxlength: 80, help: "If you have one. It helps us prepare your Snapshot." });
    var ok = UI.checkbox({ name: "consent", label: "I agree that RCOS may contact me about this request." });
    var submit = h("button", { class: "btn btn-navy btn-xl", type: "submit" }, ["Request my free Snapshot"]);
    var intro = h("div", { class: "kit-note rcos-note" }, [
      h("strong", { text: "Free. No commitment." }),
      " In 72 hours you receive a two-page independent brief on your current security company: its PSIRA registration status, camera coverage, billing compared with who was on site, service-level indicators and basic cyber exposure."
    ]);
    var form = h("form", { novalidate: "novalidate" }, [intro, name.node, prop.node, region.node, phone.node, vendor.node, ok.node, submit]);
    var s = UI.sheet({ title: "Free 72-hour Security Snapshot", brand: "rcos" });
    s.body.appendChild(form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = false;
      if (name.value().length < 2) { name.error("Please enter your name."); bad = true; } else name.error("");
      if (prop.value().length < 2) { prop.error("Please enter the property or business name."); bad = true; } else prop.error("");
      if (!UI.validPhone(phone.value())) { phone.error("Please enter a South African number, for example 082 123 4567."); bad = true; } else phone.error("");
      if (!ok.checked()) { ok.error("Please tick the box so we may contact you."); bad = true; } else ok.error("");
      if (bad) { var first = form.querySelector(".has-error, .kit-error:not(:empty)"); if (first && first.scrollIntoView) first.scrollIntoView({ block: "center" }); return; }
      UI.busy(submit, true, "Sending…");
      API.submitLead({ name: name.value(), property: prop.value(), region: region.value(), phone: UI.normalisePhone(phone.value()), currentVendor: vendor.value(), offer: "72-hour Security Snapshot", source: "kutullo-pulse-app/community-watch" })
        .then(function (res) { showLeadThanks(s, name.value(), UI.normalisePhone(phone.value()), res); })
        .catch(function () {
          UI.busy(submit, false);
          var box = form.querySelector(".send-fail");
          if (!box) { box = h("div", { class: "kit-error send-fail", role: "alert" }); form.appendChild(box); }
          box.textContent = "We could not send your request. Please check your connection and try again, or WhatsApp us on +27 74 734 8910.";
        });
    });
  }

  function showLeadThanks(s, fullName, phone, res) {
    var first = fullName.split(" ")[0];
    var kids = [
      h("div", { class: "thanks-mark", html: UI.ICONS.check }),
      h("h3", { class: "thanks-title", text: "Thank you, " + first + "." }),
      h("p", { text: "Your request (reference " + res.ref + ") has been received. The RCOS team will contact you on " + phone + " to arrange your free Snapshot." })
    ];
    if (res.simulated) kids.push(h("div", { class: "kit-note", text: "Preview mode: this request was saved on this device only and was not sent to the RCOS team yet." }));
    kids.push(h("a", { class: "btn btn-navy", href: "https://wa.me/" + CONFIG.WHATSAPP + "?text=" + encodeURIComponent("Hello RCOS, I requested a free 72-hour Security Snapshot. Reference " + res.ref), target: "_blank", rel: "noopener", text: "Message RCOS on WhatsApp" }));
    kids.push(h("button", { class: "btn btn-ghost", type: "button", onclick: function () { s.close(); }, text: "Done" }));
    s.body.innerHTML = "";
    kids.forEach(function (k) { s.body.appendChild(k); });
    s.card.scrollTop = 0;
  }

  /* ---------- build + lifecycle ---------- */
  function build() {
    root.className = "panel rcos";
    root.setAttribute("data-built", "1");

    regionSeg = UI.segmented({ label: "Region", options: REGIONS, value: state.region, onChange: function (v) {
      state.region = v; st.set("region", v); state.highlight = null; refresh();
    } });
    var filterSeg = UI.segmented({ label: "Show", options: [{ value: "all", label: "All reports" }, { value: "verified", label: "Verified only" }], value: "all", onChange: function (v) {
      state.verifiedOnly = v === "verified"; refresh();
    } });
    filterSeg.node.className += " kit-seg-small";

    goodBox = h("section", { class: "wc-good", "aria-label": "Good Samaritan" });
    feedBox = h("section", { class: "wc-feed", "aria-live": "polite" });

    root.appendChild(h("h1", { class: "panel-title", text: "Community Watch" }));
    root.appendChild(h("p", { class: "panel-sub", text: "Safety reports and good news from your neighbours." }));
    if (CONFIG.SAMPLE_DATA) root.appendChild(h("div", { class: "sample-strip", text: "SAMPLE DATA: these reports are examples for preview. They are not real incidents." }));
    root.appendChild(regionSeg.node);
    root.appendChild(h("button", { class: "btn btn-alert btn-xl wc-report", type: "button", onclick: openReportForm }, [h("span", { class: "n-ico", html: UI.ICONS.warn }), "Report Incident"]));
    root.appendChild(goodBox);
    root.appendChild(h("div", { class: "wc-filter" }, [filterSeg.node]));
    root.appendChild(feedBox);
    root.appendChild(h("div", { class: "panel-foot" }, [
      h("p", { text: "Reports come from community members. Verified means the source named on the card confirmed it. Please never name or accuse anyone." }),
      emergencyNote(),
      h("p", { class: "powered", text: "Powered by RCOS, independent security auditing." })
    ]));

    sticky = h("aside", { class: "rcos-sticky", "aria-label": "Free security snapshot offer" }, [
      h("div", { class: "rs-text" }, [h("strong", { text: "Own a business or manage a property?" }), "Get a FREE 72-hour RCOS Security Snapshot."]),
      h("button", { class: "btn btn-gold", type: "button", onclick: openLeadForm, text: "Get my free Snapshot" })
    ]);
    sticky.hidden = true;
    document.body.appendChild(sticky);
  }

  window.BoloWatch = {
    show: function (panel) {
      root = panel;
      if (!root.getAttribute("data-built")) build();
      sticky.hidden = false;
      refresh();
    },
    hide: function () { if (sticky) sticky.hidden = true; }
  };
})();
