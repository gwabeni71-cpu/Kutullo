/* civic.js: "Civic Pulse" tab, powered by Mothelo Collective.
   Self-contained: its own settings, mock backend, storage keys and lead queue.
   Plain ES2015 so it also runs in older in-app browsers. */
(function () {
  "use strict";
  var UI = window.BoloUI;
  var h = UI.h;

  /* =====================  SETTINGS YOU MAY EDIT  ===================== */
  var CONFIG = {
    SAMPLE_DATA: true,   // shows the "sample data" strip. Set to false once real news/events are connected.
    LEAD_ENDPOINT: "",   // paste a form/webhook URL to send leads for real. Empty = preview mode (saved on this device only).
    WHATSAPP: "",        // Mothelo's WhatsApp number in international format, e.g. "27821234567". Empty = button hidden.
    EMAIL: "",           // Mothelo's email address. Empty = button hidden.
    LIVE_NEWS_QUERY: "politics"  // Blogger search used for the live "From our newsroom" list
  };

  /* =====================  MOCK BACKEND (replace with real API later)  ===================== */
  var st = UI.store("mothelo.civic.");
  var now = Date.now();
  function mins(n) { return now - n * 60000; }

  var SEED_NEWS = [
    { id: "n1", region: "Cape Town", category: "Ward councillor", ts: mins(180), source: "Sample notice",
      title: "Ward meeting: have your say on next year's local projects",
      summary: "Residents are invited to an open meeting about local priorities such as street lights, parks and road repairs.",
      body: ["This is a sample notice that shows how ward news will look in the app.", "Bring your questions. Meetings like this are free to attend and everyone in the ward is welcome."] },
    { id: "n2", region: "Cape Town", category: "City services", ts: mins(420), source: "Sample notice",
      title: "Planned water maintenance in Mitchells Plain this weekend",
      summary: "Some streets may have low pressure or no water for a few hours. Store a little water in advance.",
      body: ["This is a sample notice. Real service notices will show the streets affected, the times and who to call.", "Keep a container of water for drinking and cooking, especially if you care for someone who is elderly or unwell."] },
    { id: "n3", region: "Cape Town", category: "City services", ts: mins(1500), source: "Sample notice",
      title: "Public notice: Sea Point Promenade lighting upgrade",
      summary: "Residents can read the plan and send comments before the notice period closes.",
      body: ["This is a sample notice to show how public notices will look.", "Comments are usually sent in writing to the municipality. A real notice will list the closing date and where to send them."] },
    { id: "n4", region: "Gauteng", category: "Ward councillor", ts: mins(240), source: "Sample notice",
      title: "Soweto ward councillor holds an open-door surgery",
      summary: "Bring your questions about housing, electricity and local services to the community hall.",
      body: ["This is a sample notice that shows how ward news will look in the app.", "Take any letters or reference numbers with you so the councillor's office can follow up on your case."] },
    { id: "n5", region: "Gauteng", category: "Community", ts: mins(1300), source: "Sample notice",
      title: "Protea Gardens residents meet about refuse collection days",
      summary: "Neighbours are comparing notes on missed collections and planning to raise them together.",
      body: ["This is a sample notice. A real item would show the date, the venue and who is organising.", "Meeting together, with dates and photos of missed collections, usually gets a faster response."] },
    { id: "n6", region: "All", category: "Civic tip", ts: mins(2800), source: "Independent Electoral Commission", link: "https://www.elections.org.za", linkLabel: "Open elections.org.za",
      title: "Check that you are registered to vote",
      summary: "You can check your registration details on the IEC website or at your local IEC office.",
      body: ["Before an election it is a good idea to check that your name and voting station are correct.", "The Independent Electoral Commission's website, elections.org.za, explains how to check your details and where to register."] },
    { id: "n7", region: "All", category: "Coming soon", ts: mins(3000), source: "Layout preview", placeholder: true,
      title: "Updates on public figures (layout preview)",
      summary: "When a live news source is connected, headlines about public figures such as Helen Zille will appear here, each linked to the original source.",
      body: ["This card only shows where public-figure updates will go.", "Nothing here is a real statement or headline."] }
  ];

  function dayAt(offset, hour) {
    var d = new Date();
    d.setDate(d.getDate() + offset);
    d.setHours(hour, 0, 0, 0);
    return d;
  }

  var SEED_EVENTS = [
    { id: "e1", region: "Cape Town", title: "Promenade Sunset Market and Live Music", suburb: "Sea Point", venue: "The Promenade, open lawn", day: 6, from: 15, to: 18, price: "Free entry",
      talent: "Local makers' stalls and a youth marimba band",
      about: ["Browse stalls from local makers and food sellers while a youth marimba band plays by the sea.", "A relaxed afternoon for the whole family. Seating is limited, so bring a folding chair if you like."], bring: "A hat, water and a little cash for the stalls." },
    { id: "e2", region: "Cape Town", title: "Neighbourhood Talent Showcase", suburb: "Mitchells Plain", venue: "Community hall", day: 10, from: 13, to: 17, price: "Free entry",
      talent: "Gospel choirs, poets and young dancers from the area",
      about: ["An afternoon of music, poetry and dance by people who live in the neighbourhood.", "Come and cheer on local talent. Light refreshments are sold by local traders."], bring: "A cushion for the hall seats and some cash for refreshments." },
    { id: "e3", region: "Cape Town", title: "Seniors' Craft and Tea Morning", suburb: "Claremont", venue: "Community hall", day: 13, from: 9, to: 12, price: "Free entry",
      talent: "Local crafters and a community storyteller",
      about: ["A friendly morning of tea, crafts and stories. Learn something new or simply meet your neighbours.", "Everyone is welcome. Please bring a friend."], bring: "Reading glasses if you use them, and any craft you are working on." },
    { id: "e4", region: "Gauteng", title: "Local Traders Market Day", suburb: "Soweto", venue: "Community centre grounds", day: 5, from: 9, to: 15, price: "Free entry",
      talent: "Soweto traders, food stalls and a local DJ",
      about: ["Shop from local traders, enjoy street food and listen to a local DJ. Money spent here stays in the community.", "Many stalls offer samples and information you can use on the day."], bring: "Reusable shopping bags and some cash." },
    { id: "e5", region: "Gauteng", title: "Family Fun Day in the Park", suburb: "Protea Gardens", venue: "Park next to the community hall", day: 12, from: 10, to: 16, price: "Free entry",
      talent: "Local DJs, a kids' dance crew and games",
      about: ["Games for the children, music from local DJs and a dance crew from the area.", "Bring the whole family and meet your neighbours."], bring: "Sunscreen, water and a picnic blanket." },
    { id: "e6", region: "Gauteng", title: "Young Voices Open-Mic Afternoon", suburb: "Soweto", venue: "Community hall", day: 19, from: 14, to: 18, price: "R20 at the door",
      talent: "Young poets, singers and comedians",
      about: ["Young people from the area take the stage with poems, songs and stand-up.", "Come and support the next generation of local talent."], bring: "Cash for the entry fee." }
  ];

  var SEED_POLLS = [
    { id: "p1", question: "Do you feel safe walking in your neighbourhood at night?", options: [
      { id: "yes", label: "Yes, I feel safe", votes: 312 }, { id: "some", label: "Only in some places", votes: 540 }, { id: "no", label: "No, I do not feel safe", votes: 868 }] },
    { id: "p2", question: "Which local service should your ward focus on first?", options: [
      { id: "lights", label: "Street lights", votes: 421 }, { id: "refuse", label: "Refuse collection", votes: 268 },
      { id: "roads", label: "Roads and potholes", votes: 355 }, { id: "water", label: "Water and sanitation", votes: 297 }] },
    { id: "p3", question: "Would you come to a free community event in your area once a month?", options: [
      { id: "yes", label: "Yes, definitely", votes: 603 }, { id: "maybe", label: "Maybe, depending on the day", votes: 344 }, { id: "no", label: "No, not really", votes: 97 }] }
  ];

  function later(v) { return new Promise(function (resolve) { setTimeout(function () { resolve(v); }, 250); }); }

  var API = {
    listNews: function (region) {
      return later(SEED_NEWS.filter(function (n) { return n.region === region || n.region === "All"; }).sort(function (a, b) { return b.ts - a.ts; }));
    },
    listEvents: function (region) {
      return later(SEED_EVENTS.filter(function (e) { return e.region === region; }).map(function (e) {
        var o = {}; Object.keys(e).forEach(function (k) { o[k] = e[k]; });
        o.start = dayAt(e.day, e.from); o.end = dayAt(e.day, e.to);
        return o;
      }).sort(function (a, b) { return a.start - b.start; }));
    },
    listPolls: function () {
      var votes = st.get("votes", {});
      return later(SEED_POLLS.map(function (p) {
        var mine = votes[p.id] || null;
        return { id: p.id, question: p.question, mine: mine, options: p.options.map(function (o) {
          return { id: o.id, label: o.label, votes: o.votes + (mine === o.id ? 1 : 0) };
        }) };
      }));
    },
    vote: function (pollId, optionId) {
      var votes = st.get("votes", {});
      if (!votes[pollId]) { votes[pollId] = optionId; st.set("votes", votes); }
      return API.listPolls();
    },
    submitLead: function (data) { return UI.sendLead("mothelo", CONFIG.LEAD_ENDPOINT, data); }
  };

  /* =====================  UI  ===================== */
  var REGIONS = [{ value: "Cape Town", label: "Cape Town" }, { value: "Gauteng", label: "Gauteng" }];
  var root = null;
  var body = null;
  var regionWrap = null;
  var segCtl = null;
  var regionSeg = null;
  var state = { seg: st.get("seg", "news"), region: st.get("region", "Cape Town") };
  var live = { at: 0, posts: [] };
  var token = 0;

  function icon(name) { return h("span", { class: "n-ico", html: UI.ICONS[name] }); }
  function metaItem(name, text) { return h("span", { class: "n-meta" }, [icon(name), text]); }
  function longDate(d) { return d.toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long" }); }
  function hhmm(d) { return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); }
  function when(e) { return longDate(e.start) + ", " + hhmm(e.start) + " to " + hhmm(e.end); }

  /* ---------- the call-to-action card (shown under every segment) ---------- */
  function ctaCard() {
    return h("section", { class: "m-cta" }, [
      h("h2", { text: "For malls, centres and venues" }),
      h("p", { text: "Bring local talent and community life to your site with a Mothelo Collective activation." }),
      h("button", { class: "btn btn-orange", type: "button", onclick: openActivationForm, text: "Host a Community Activation at Your Mall or Venue" })
    ]);
  }

  /* ---------- NEWS ---------- */
  function newsCard(n) {
    var kids = [
      h("div", { class: "n-row" }, [UI.badge(n.category, n.placeholder ? "info" : "warn"), h("span", { class: "n-meta", text: n.placeholder ? "" : UI.ago(n.ts) })]),
      h("h3", { text: n.title }),
      h("p", { class: "n-text", text: n.summary }),
      h("p", { class: "n-meta", text: "Source: " + n.source }),
      h("button", { class: "btn btn-dark", type: "button", text: n.placeholder ? "See what this will look like" : "Read more", onclick: function () { openNews(n); } })
    ];
    return h("article", { class: "n-card" + (n.placeholder ? " ph" : "") }, kids);
  }

  function openNews(n) {
    var s = UI.sheet({ title: n.title, brand: "mothelo" });
    s.body.appendChild(h("p", { class: "n-meta", text: n.source + (n.placeholder ? "" : " · " + UI.ago(n.ts)) }));
    n.body.forEach(function (p) { s.body.appendChild(h("p", { class: "n-text", text: p })); });
    if (n.link) s.body.appendChild(h("a", { class: "btn btn-dark", href: n.link, target: "_blank", rel: "noopener", text: n.linkLabel || "Open the source" }));
    s.body.appendChild(h("button", { class: "btn btn-ghost", type: "button", text: "Back to news", onclick: function () { s.close(); } }));
  }

  function liveBlock() {
    var box = h("section", { class: "cp-live", hidden: "hidden" });
    function paint(posts) {
      box.innerHTML = "";
      if (!posts.length) { box.hidden = true; return; }
      box.hidden = false;
      box.appendChild(h("h2", { text: "From our newsroom" }));
      box.appendChild(h("p", { class: "panel-sub", text: "The latest political stories from Bolo TV." }));
      posts.forEach(function (p) {
        box.appendChild(h("button", { class: "n-card n-link", type: "button", onclick: function () { if (window.BoloCore) window.BoloCore.openPost(p); } }, [
          h("strong", { class: "n-link-title", text: p.title }),
          h("span", { class: "n-meta", text: UI.ago(new Date(p.date).getTime()) }),
          h("span", { class: "n-link-go", text: "Read the story" })
        ]));
      });
    }
    if (live.posts.length && Date.now() - live.at < 300000) paint(live.posts);
    else if (window.BoloCore) {
      window.BoloCore.fetchPosts(CONFIG.LIVE_NEWS_QUERY, 4).then(function (posts) { live.posts = posts; live.at = Date.now(); paint(posts); }, function () {});
    }
    return box;
  }

  function renderNews(list, mine) {
    body.innerHTML = "";
    body.appendChild(liveBlock());
    body.appendChild(h("h2", { class: "cp-h2", text: "Community notices" }));
    list.forEach(function (n) { body.appendChild(newsCard(n)); });
    body.appendChild(ctaCard());
  }

  /* ---------- EVENTS ---------- */
  function eventCard(e) {
    return h("article", { class: "n-card ev" }, [
      h("div", { class: "ev-top" }, [
        h("div", { class: "ev-date" }, [h("b", { text: String(e.start.getDate()) }), h("span", { text: e.start.toLocaleDateString("en-ZA", { month: "short" }) })]),
        h("div", { class: "ev-main" }, [
          h("h3", { text: e.title }),
          h("div", { class: "n-line" }, [metaItem("pin", e.suburb + " · " + e.venue)]),
          h("div", { class: "n-line" }, [metaItem("clock", e.start.toLocaleDateString("en-ZA", { weekday: "long" }) + ", " + hhmm(e.start) + " to " + hhmm(e.end))])
        ])
      ]),
      h("div", { class: "n-line" }, [UI.badge(e.price, "ok")]),
      h("p", { class: "ev-talent", text: "Local talent: " + e.talent }),
      h("button", { class: "btn btn-dark", type: "button", text: "View Details", onclick: function () { openEvent(e); } })
    ]);
  }

  function icsEscape(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n"); }
  function icsDate(d) {
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "T" + p(d.getHours()) + p(d.getMinutes()) + "00";
  }
  function addToCalendar(e) {
    var ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kutullo Pulse//Civic Pulse//EN", "BEGIN:VEVENT",
      "UID:" + e.id + "-" + icsDate(e.start) + "@bolotv", "DTSTAMP:" + icsDate(new Date()),
      "DTSTART:" + icsDate(e.start), "DTEND:" + icsDate(e.end),
      "SUMMARY:" + icsEscape(e.title), "LOCATION:" + icsEscape(e.venue + ", " + e.suburb),
      "DESCRIPTION:" + icsEscape(e.about.join(" ")), "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    try {
      var url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
      var a = h("a", { href: url, download: "event.ics" });
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      UI.toast("Opening your calendar");
    } catch (err) { UI.toast("Sorry, your browser could not add this to a calendar."); }
  }

  function shareEvent(e) {
    var text = e.title + " · " + when(e) + " · " + e.suburb;
    if (navigator.share) { navigator.share({ title: e.title, text: text, url: location.href.split("?")[0] }).catch(function () {}); return; }
    try { navigator.clipboard.writeText(text + " " + location.href.split("?")[0]).then(function () { UI.toast("Event details copied"); }); } catch (err) { UI.toast(text); }
  }

  function detailRow(label, value) {
    return h("div", { class: "kit-row" }, [h("div", { class: "kit-row-label", text: label }), h("div", { class: "kit-row-value", text: value })]);
  }

  function openEvent(e) {
    var s = UI.sheet({ title: e.title, brand: "mothelo" });
    s.body.appendChild(detailRow("When", when(e)));
    s.body.appendChild(detailRow("Where", e.venue + ", " + e.suburb));
    s.body.appendChild(detailRow("Cost", e.price));
    s.body.appendChild(detailRow("Featuring local talent", e.talent));
    s.body.appendChild(detailRow("What to bring", e.bring));
    e.about.forEach(function (p) { s.body.appendChild(h("p", { class: "n-text", text: p })); });
    if (CONFIG.SAMPLE_DATA) s.body.appendChild(h("div", { class: "kit-note", text: "Sample event shown for preview. Real events will list the venue's full address and the organiser's contact details." }));
    s.body.appendChild(h("button", { class: "btn btn-dark", type: "button", onclick: function () { addToCalendar(e); } }, [h("span", { class: "n-ico", html: UI.ICONS.calendar }), "Add to my calendar"]));
    s.body.appendChild(h("button", { class: "btn btn-ghost", type: "button", text: "Share this event", onclick: function () { shareEvent(e); } }));
  }

  function renderEvents(list) {
    body.innerHTML = "";
    body.appendChild(h("h2", { class: "cp-h2", text: "Coming up in " + state.region }));
    if (!list.length) body.appendChild(h("p", { class: "n-empty", text: "No events listed here yet. Please check back soon." }));
    list.forEach(function (e) { body.appendChild(eventCard(e)); });
    body.appendChild(ctaCard());
  }

  /* ---------- POLLS ---------- */
  function pollCard(p) {
    var total = p.options.reduce(function (a, o) { return a + o.votes; }, 0);
    var card = h("article", { class: "n-card poll" }, [h("h3", { text: p.question })]);
    if (!p.mine) {
      card.appendChild(h("p", { class: "n-meta", text: "Tap an answer to vote." }));
      p.options.forEach(function (o) {
        card.appendChild(h("button", { class: "poll-opt", type: "button", text: o.label, onclick: function () {
          API.vote(p.id, o.id).then(function () { UI.toast("Thank you for voting"); renderPolls(null, true); });
        } }));
      });
    } else {
      p.options.forEach(function (o) {
        var pct = total ? Math.round(o.votes * 100 / total) : 0;
        var isMine = p.mine === o.id;
        card.appendChild(h("div", { class: "poll-res" + (isMine ? " mine" : "") }, [
          h("div", { class: "poll-bar", style: "width:" + pct + "%" }),
          h("div", { class: "poll-row" }, [h("span", { text: (isMine ? "✔ " : "") + o.label }), h("span", { text: pct + "%" })])
        ]));
      });
      card.appendChild(h("p", { class: "n-meta", text: "Thank you for voting. " + total.toLocaleString("en-ZA") + " votes so far." }));
    }
    return card;
  }

  function renderPolls(list, reload) {
    function paint(polls) {
      body.innerHTML = "";
      body.appendChild(h("h2", { class: "cp-h2", text: "Have your say" }));
      polls.forEach(function (p) { body.appendChild(pollCard(p)); });
      body.appendChild(ctaCard());
    }
    if (list && !reload) paint(list);
    else API.listPolls().then(paint);
  }

  /* ---------- Activation lead form ---------- */
  function openActivationForm() {
    var intro = h("div", { class: "m-intro" }, [
      h("h3", { text: "Micro Activation pilot" }),
      h("p", { text: "One day, one site, in the daytime and with no alcohol. Local crew, local talent and proof of what happened." }),
      h("ul", {}, ["A team leader and 2 promoters for 8 hours", "Gazebo, table, chairs and a small PA system", "Stand dressing and 500 flyers", "30 edited photos within 48 hours", "A Proof report, so you can see exactly what was delivered"].map(function (t) { return h("li", { text: t }); })),
      h("p", { text: "Our first 5 founding clients (until 30 June 2027) get 10% off in return for a written testimonial and permission to share photos. Prices start from R11,500 excluding VAT. We begin in Gauteng, and Cape Town venues are by arrangement." })
    ]);
    var biz = UI.field({ label: "Business or company name", name: "business", required: true, maxlength: 80, autocomplete: "organization" });
    var venue = UI.field({ label: "Mall or venue name and area", name: "venue", required: true, maxlength: 100, placeholder: "e.g. name of the centre, suburb" });
    var contact = UI.field({ label: "Contact person", name: "contact", required: true, maxlength: 60, autocomplete: "name" });
    var phone = UI.field({ label: "Phone number", name: "phone", required: true, type: "tel", inputmode: "tel", autocomplete: "tel", placeholder: "e.g. 082 123 4567", maxlength: 20 });
    var email = UI.field({ label: "Email address", name: "email", type: "email", inputmode: "email", autocomplete: "email", maxlength: 80 });
    var region = UI.choice({ label: "Region", required: true, options: REGIONS, value: state.region === "Cape Town" ? "Cape Town" : "Gauteng" });
    var date = UI.field({ label: "When would you like it?", name: "when", maxlength: 60, placeholder: "e.g. a Saturday in March 2027" });
    var ok = UI.checkbox({ name: "consent", label: "I agree that Mothelo Collective may contact me about this request." });
    var submit = h("button", { class: "btn btn-dark btn-xl", type: "submit" }, ["Send my request"]);
    var form = h("form", { novalidate: "novalidate" }, [intro, biz.node, venue.node, contact.node, phone.node, email.node, region.node, date.node, ok.node, submit]);
    var s = UI.sheet({ title: "Host a Community Activation", brand: "mothelo" });
    s.body.appendChild(form);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = false;
      if (biz.value().length < 2) { biz.error("Please enter the business name."); bad = true; } else biz.error("");
      if (venue.value().length < 2) { venue.error("Please tell us the mall or venue."); bad = true; } else venue.error("");
      if (contact.value().length < 2) { contact.error("Please enter a contact person."); bad = true; } else contact.error("");
      if (!UI.validPhone(phone.value())) { phone.error("Please enter a South African number, for example 082 123 4567."); bad = true; } else phone.error("");
      if (email.value() && !UI.validEmail(email.value())) { email.error("That email address does not look right."); bad = true; } else email.error("");
      if (!ok.checked()) { ok.error("Please tick the box so we may contact you."); bad = true; } else ok.error("");
      if (bad) { var first = form.querySelector(".has-error, .kit-error:not(:empty)"); if (first && first.scrollIntoView) first.scrollIntoView({ block: "center" }); return; }
      UI.busy(submit, true, "Sending…");
      API.submitLead({ business: biz.value(), venue: venue.value(), contact: contact.value(), phone: UI.normalisePhone(phone.value()), email: email.value(), region: region.value(), preferredTime: date.value(), offer: "Micro Activation pilot", source: "kutullo-pulse-app/civic-pulse" })
        .then(function (res) { showThanks(s, contact.value(), UI.normalisePhone(phone.value()), res); })
        .catch(function () {
          UI.busy(submit, false);
          var box = form.querySelector(".send-fail");
          if (!box) { box = h("div", { class: "kit-error send-fail", role: "alert" }); form.appendChild(box); }
          box.textContent = "We could not send your request. Please check your connection and try again.";
        });
    });
  }

  function showThanks(s, fullName, phone, res) {
    var first = fullName.split(" ")[0];
    var kids = [
      h("div", { class: "thanks-mark", html: UI.ICONS.check }),
      h("h3", { class: "thanks-title", text: "Thank you, " + first + "." }),
      h("p", { text: "Your request (reference " + res.ref + ") has been received. A Mothelo Collective team member will contact you on " + phone + " to talk about your venue." })
    ];
    if (res.simulated) kids.push(h("div", { class: "kit-note", text: "Preview mode: this request was saved on this device only and was not sent to Mothelo Collective yet." }));
    if (CONFIG.WHATSAPP) kids.push(h("a", { class: "btn btn-dark", href: "https://wa.me/" + CONFIG.WHATSAPP + "?text=" + encodeURIComponent("Hello Mothelo Collective, I sent an activation request. Reference " + res.ref), target: "_blank", rel: "noopener", text: "Message us on WhatsApp" }));
    if (CONFIG.EMAIL) kids.push(h("a", { class: "btn btn-ghost", href: "mailto:" + CONFIG.EMAIL + "?subject=" + encodeURIComponent("Activation request " + res.ref), text: "Send us an email" }));
    kids.push(h("button", { class: "btn btn-ghost", type: "button", onclick: function () { s.close(); }, text: "Done" }));
    s.body.innerHTML = "";
    kids.forEach(function (k) { s.body.appendChild(k); });
    s.card.scrollTop = 0;
  }

  /* ---------- build + lifecycle ---------- */
  function refresh() {
    var mine = ++token;
    regionWrap.hidden = state.seg === "polls";
    body.innerHTML = "";
    body.appendChild(h("p", { class: "n-loading", text: "Loading…" }));
    if (state.seg === "news") API.listNews(state.region).then(function (l) { if (mine === token) renderNews(l); });
    else if (state.seg === "events") API.listEvents(state.region).then(function (l) { if (mine === token) renderEvents(l); });
    else API.listPolls().then(function (l) { if (mine === token) renderPolls(l); });
  }

  function build() {
    root.className = "panel mothelo";
    root.setAttribute("data-built", "1");

    segCtl = UI.segmented({ label: "Civic Pulse sections", value: state.seg, options: [
      { value: "news", label: "News" }, { value: "events", label: "Events" }, { value: "polls", label: "Polls" }
    ], onChange: function (v) { state.seg = v; st.set("seg", v); refresh(); window.scrollTo(0, 0); } });
    regionSeg = UI.segmented({ label: "Region", value: state.region, options: REGIONS, onChange: function (v) { state.region = v; st.set("region", v); refresh(); } });
    regionSeg.node.className += " kit-seg-small";
    regionWrap = h("div", { class: "cp-region" }, [h("div", { class: "kit-label", text: "Showing" }), regionSeg.node]);
    body = h("div", { class: "cp-body", "aria-live": "polite" });

    root.appendChild(h("h1", { class: "panel-title", text: "Civic Pulse" }));
    root.appendChild(h("p", { class: "panel-sub", text: "News, events and your say, close to home." }));
    if (CONFIG.SAMPLE_DATA) root.appendChild(h("div", { class: "sample-strip", text: "SAMPLE DATA: these notices, events and poll results are examples for preview." }));
    root.appendChild(segCtl.node);
    root.appendChild(regionWrap);
    root.appendChild(body);
    root.appendChild(h("div", { class: "panel-foot" }, [h("p", { class: "powered", text: "Powered by Mothelo Collective. Brand moments, built by people." })]));
  }

  window.BoloCivic = {
    show: function (panel) {
      root = panel;
      if (!root.getAttribute("data-built")) build();
      refresh();
    },
    hide: function () {}
  };
})();
