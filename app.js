"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
(() => {
    "use strict";
    window.__boloReady = true;
    /* ---------- Config ---------- */
    const PAGE = 12;
    const SOURCES = {
        afrikabelo: { name: "Afrikabelo", host: "https://afrikabelo.blogspot.com", cls: "" },
        pulse: { name: "Bolo TV Pulse", host: "https://bolotvpulse.blogspot.com", cls: "pulse" },
    };
    // Category chips per tab. `map` = blog label to request for each source (null = skip that source).
    const CHIPS = {
        home: [
            { id: "all", text: "All" },
            { id: "news", text: "News", map: { afrikabelo: "Breaking News", pulse: "News" } },
            { id: "sport", text: "Sport", map: { afrikabelo: "Sports", pulse: "Sports" } },
            { id: "ent", text: "Entertainment", map: { afrikabelo: "Gossip", pulse: "Entertainment" } },
            { id: "life", text: "Lifestyle", map: { afrikabelo: "Lifestyle", pulse: null } },
        ],
        afrikabelo: [
            { id: "all", text: "All" },
            ...["Breaking News", "Sports", "Gossip", "Lifestyle", "Music Hub", "TV Hub", "Bolo Culture"].map((t) => ({ id: t, text: t, map: { afrikabelo: t } })),
        ],
        pulse: [
            { id: "all", text: "All" },
            ...["News", "Sports", "Entertainment"].map((t) => ({ id: t, text: t, map: { pulse: t } })),
        ],
        saved: [],
        watch: [],
        civic: [],
    };
    /* ---------- State ---------- */
    const $ = (s) => document.querySelector(s);
    const store = {
        get(k, d) { var _a; try {
            return (_a = JSON.parse(localStorage.getItem(k))) !== null && _a !== void 0 ? _a : d;
        }
        catch (_b) {
            return d;
        } },
        set(k, v) { try {
            localStorage.setItem(k, JSON.stringify(v));
        }
        catch (_a) { } },
    };
    let tab = "home";
    let chip = "all";
    let query = "";
    let feed = { posts: [], pos: {}, done: {}, loading: false };
    let saved = store.get("bolo.saved", []);
    let current = null;
    let deferredInstall = null;
    let lastLoad = 0;
    /* ---------- Helpers ---------- */
    const esc = (s) => String(s !== null && s !== void 0 ? s : "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const toast = (m) => { const t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2200); };
    const ago = (iso) => {
        const d = new Date(iso);
        const s = (Date.now() - d) / 1000;
        if (s < 3600)
            return Math.max(1, Math.round(s / 60)) + " min ago";
        if (s < 86400)
            return Math.round(s / 3600) + " h ago";
        if (s < 86400 * 7)
            return Math.round(s / 86400) + " d ago";
        return d.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
    };
    const bigImg = (u, w = 640, h = 440) => u ? u.replace(/\/s\d+(-c)?\//, `/w${w}-h${h}-c/`).replace(/=s\d+(-c)?$/, `=w${w}-h${h}-c`) : "";
    /* ---------- Blogger feed access ---------- */
    function jsonp(url) {
        return new Promise((resolve, reject) => {
            const cb = "__bl" + Math.random().toString(36).slice(2);
            const s = document.createElement("script");
            const clean = () => { delete window[cb]; s.remove(); };
            window[cb] = (d) => { clean(); resolve(d); };
            s.onerror = () => { clean(); reject(new Error("jsonp")); };
            s.src = url + "&alt=json-in-script&_=" + Date.now() + "&callback=" + cb;
            document.head.appendChild(s);
        });
    }
    function getJSON(url) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const r = yield fetch(url + "&alt=json&_=" + Date.now(), { cache: "no-store" });
                if (!r.ok)
                    throw new Error(r.status);
                return yield r.json();
            }
            catch (_a) {
                return jsonp(url);
            }
        });
    }
    function normalise(entry, key) {
        const link = (entry.link || []).find((l) => l.rel === "alternate");
        const html = entry.content ? entry.content.$t : (entry.summary ? entry.summary.$t : "");
        let img = entry["media$thumbnail"] ? entry["media$thumbnail"].url : "";
        if (!img) {
            const m = html.match(/<img[^>]+src=["']([^"']+)/i);
            if (m)
                img = m[1];
        }
        const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
        return {
            id: entry.id.$t, src: key, title: entry.title.$t, date: entry.published.$t,
            url: link ? link.href : SOURCES[key].host, img, html, excerpt: text.slice(0, 140),
            cats: (entry.category || []).map((c) => c.term),
        };
    }
    function fetchSource(key_1, _a) {
        return __awaiter(this, arguments, void 0, function* (key, { label, q, start }) {
            let url = SOURCES[key].host + "/feeds/posts/default";
            if (label)
                url += "/-/" + encodeURIComponent(label);
            url += `?max-results=${PAGE}&start-index=${start}`;
            if (q)
                url += "&q=" + encodeURIComponent(q);
            const data = yield getJSON(url);
            const f = data.feed || {};
            const entries = (f.entry || []).map((e) => normalise(e, key));
            const total = parseInt((f["openSearch$totalResults"] || {}).$t || "0", 10);
            return { entries, total };
        });
    }
    /* ---------- Loading + rendering ---------- */
    function activeSources() {
        const c = CHIPS[tab].find((x) => x.id === chip) || CHIPS[tab][0];
        const keys = tab === "home" ? ["afrikabelo", "pulse"] : [tab];
        return keys.map((k) => ({ key: k, label: c && c.map ? c.map[k] : undefined, skip: c && c.map && c.map[k] === null }))
            .filter((s) => !s.skip);
    }
    const cacheKey = () => `bolo.cache.${tab}.${chip}.${query}`;
    function load(reset) {
        return __awaiter(this, void 0, void 0, function* () {
            if (feed.loading)
                return;
            if (tab === "saved")
                return renderSaved();
            if (reset) {
                feed = { posts: [], pos: {}, done: {}, loading: false };
                $("#list").innerHTML = skeletons(5);
                $("#hero").innerHTML = "";
            }
            feed.loading = true;
            setStatus("");
            const srcs = activeSources();
            try {
                const results = yield Promise.all(srcs.map((s) => (() => __awaiter(this, void 0, void 0, function* () {
                    if (feed.done[s.key])
                        return [];
                    const start = feed.pos[s.key] || 1;
                    const { entries, total } = yield fetchSource(s.key, { label: s.label, q: query, start });
                    feed.pos[s.key] = start + entries.length;
                    if (!entries.length || feed.pos[s.key] > total)
                        feed.done[s.key] = true;
                    return entries;
                }))().then((v) => ({ status: "fulfilled", value: v }), (e) => ({ status: "rejected", reason: e }))));
                const ok = results.filter((r) => r.status === "fulfilled");
                if (!ok.length)
                    throw new Error("offline");
                const seen = new Set(feed.posts.map((p) => p.id));
                ok.reduce((a, r) => a.concat(r.value), []).forEach((p) => { if (!seen.has(p.id))
                    feed.posts.push(p); });
                feed.posts.sort((a, b) => new Date(b.date) - new Date(a.date));
                if (reset)
                    store.set(cacheKey(), feed.posts.slice(0, PAGE).map((_a) => {
                        var { html } = _a, rest = __rest(_a, ["html"]);
                        return (Object.assign(Object.assign({}, rest), { html: "" }));
                    }));
                lastLoad = Date.now();
                render(false);
            }
            catch (e) {
                const cached = reset ? store.get(cacheKey(), []) : [];
                if (cached.length) {
                    feed.posts = cached;
                    render(true);
                    toast("Offline – showing saved headlines");
                }
                else {
                    $("#list").innerHTML = "";
                    setStatus("Couldn't load stories. Check your connection and <b>pull to retry</b>.", true);
                }
            }
            feed.loading = false;
        });
    }
    function skeletons(n) { return Array.from({ length: n }, () => '<div class="skeleton"></div>').join(""); }
    function setStatus(html, retry) {
        const el = $("#status");
        el.innerHTML = html;
        if (retry) {
            const b = document.createElement("button");
            b.className = "more-btn";
            b.textContent = "Try again";
            b.onclick = () => load(true);
            el.appendChild(document.createElement("br"));
            el.appendChild(b);
        }
    }
    function render(offline) {
        const posts = feed.posts;
        const showHero = !query && posts.length && tab !== "saved";
        $("#hero").innerHTML = showHero ? heroHTML(posts[0]) : "";
        const rest = showHero ? posts.slice(1) : posts;
        $("#list").innerHTML = rest.map(cardHTML).join("");
        const more = !offline && activeSources().some((s) => !feed.done[s.key]);
        $("#moreBtn").hidden = !more;
        setStatus(!posts.length ? "No stories found." : (!more && !offline ? "You’re all caught up." : ""));
    }
    function heroHTML(p) {
        const s = SOURCES[p.src];
        return `<div class="hero" data-id="${esc(p.id)}">${p.img ? `<img src="${esc(bigImg(p.img, 900, 620))}" alt="" loading="eager">` : ""}
      <div class="hero-text"><span class="tag ${s.cls}">${esc(s.name)}</span><h2>${esc(p.title)}</h2><div class="hero-meta">${ago(p.date)}</div></div></div>`;
    }
    function cardHTML(p) {
        const s = SOURCES[p.src];
        const on = saved.some((x) => x.id === p.id);
        const thumb = p.img ? `<div class="thumb" style="background-image:url('${esc(bigImg(p.img, 240, 210))}')"></div>` : `<div class="thumb empty">B</div>`;
        return `<div class="card" data-id="${esc(p.id)}" role="button" tabindex="0">${thumb}
      <div class="card-body"><div><span class="dot ${s.cls}"></span><span class="card-meta" style="display:inline">${esc(s.name)}</span><h3>${esc(p.title)}</h3></div>
      <div class="card-meta"><span>${ago(p.date)}</span><button class="bm ${on ? "on" : ""}" data-bm="${esc(p.id)}" aria-label="Save"><svg viewBox="0 0 24 24"><path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z"/></svg></button></div></div></div>`;
    }
    function renderSaved() {
        $("#hero").innerHTML = "";
        $("#moreBtn").hidden = true;
        feed.posts = saved.slice();
        $("#list").innerHTML = saved.map(cardHTML).join("");
        setStatus(saved.length ? "" : "Nothing saved yet. Tap the bookmark on any story to read it later, even offline.");
    }
    /* ---------- Chips / tabs ---------- */
    function renderChips() {
        const list = CHIPS[tab];
        $("#chips").hidden = !list.length;
        $("#chips").innerHTML = list.map((c) => `<button class="chip ${c.id === chip ? "active" : ""}" data-chip="${esc(c.id)}" role="tab">${esc(c.text)}</button>`).join("");
    }
    const PANEL_TABS = ["watch", "civic"];
    function setTab(t) {
        tab = t;
        chip = "all";
        query = "";
        $("#searchInput").value = "";
        const isPanel = PANEL_TABS.indexOf(t) >= 0;
        const isFeed = t === "home" || t === "afrikabelo" || t === "pulse";
        document.querySelectorAll(".tabbar button").forEach((b) => {
            const on = b.dataset.tab === t || (b.dataset.tab === "home" && isFeed);
            b.classList.toggle("active", on);
            b.setAttribute("aria-current", on ? "page" : "false");
        });
        document.querySelectorAll("#sources button").forEach((b) => b.classList.toggle("active", b.dataset.tab === t));
        $("#sources").hidden = !isFeed;
        $("#main").hidden = isPanel;
        $("#panelWatch").hidden = t !== "watch";
        $("#panelCivic").hidden = t !== "civic";
        if (window.BoloWatch) {
            if (t === "watch")
                window.BoloWatch.show($("#panelWatch"));
            else
                window.BoloWatch.hide();
        }
        if (window.BoloCivic) {
            if (t === "civic")
                window.BoloCivic.show($("#panelCivic"));
            else
                window.BoloCivic.hide();
        }
        document.body.setAttribute("data-tab", t);
        $("#brandstrip").hidden = !isFeed;
        renderChips();
        if (!isPanel)
            load(true);
        window.scrollTo({ top: 0 });
    }
    /* ---------- Reader ---------- */
    function sanitize(html) {
        const doc = new DOMParser().parseFromString(html, "text/html");
        doc.querySelectorAll("script,style,link,form,object,embed,noscript").forEach((n) => n.remove());
        doc.querySelectorAll("iframe").forEach((f) => {
            if (!/^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com|player\.vimeo\.com)\//i.test(f.getAttribute("src") || ""))
                f.remove();
            else {
                f.removeAttribute("width");
                f.removeAttribute("height");
                f.style.width = "100%";
                f.style.aspectRatio = "16/9";
                f.setAttribute("loading", "lazy");
                f.setAttribute("allowfullscreen", "");
            }
        });
        doc.querySelectorAll("*").forEach((el) => {
            [...el.attributes].forEach((a) => {
                if (/^on/i.test(a.name) || (["href", "src"].includes(a.name) && /^\s*javascript:/i.test(a.value)))
                    el.removeAttribute(a.name);
            });
            el.removeAttribute("style");
            if (el.tagName === "A") {
                el.target = "_blank";
                el.rel = "noopener noreferrer";
            }
            if (el.tagName === "IMG") {
                el.loading = "lazy";
                el.removeAttribute("width");
                el.removeAttribute("height");
                const s = el.getAttribute("src");
                if (s)
                    el.src = s.replace(/\/s\d+(-c)?\//, "/s1000/").replace(/\/w\d+-h\d+(-c)?\//, "/s1000/");
            }
        });
        return doc.body.innerHTML;
    }
    function openPost(id, push = true) {
        const p = (id && typeof id === "object") ? id : (feed.posts.find((x) => x.id === id) || saved.find((x) => x.id === id));
        if (!p)
            return;
        current = p;
        const s = SOURCES[p.src];
        const body = p.html ? sanitize(p.html) : `<p>${esc(p.excerpt)}…</p>`;
        const hasImg = /<img/i.test(body);
        $("#readerSrc").textContent = s.name;
        $("#readerBody").innerHTML = `<span class="tag ${s.cls}">${esc(s.name)}</span><h1>${esc(p.title)}</h1>
      <div class="reader-meta">${new Date(p.date).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
      ${!hasImg && p.img ? `<img class="reader-cover" src="${esc(bigImg(p.img, 900, 600))}" alt="">` : ""}
      <div class="reader-content">${body}</div>
      <a class="reader-cta" href="${esc(p.url)}" target="_blank" rel="noopener">Open on ${esc(s.name)} website</a>`;
        updateSaveBtn();
        $("#reader").hidden = false;
        $("#reader").scrollTop = 0;
        document.body.style.overflow = "hidden";
        if (push)
            history.pushState({ reader: 1 }, "");
    }
    function closeReader(fromPop) {
        if ($("#reader").hidden)
            return;
        $("#reader").hidden = true;
        document.body.style.overflow = "";
        current = null;
        if (!fromPop && history.state && history.state.reader)
            history.back();
    }
    function updateSaveBtn() { $("#readerSave").classList.toggle("on", !!current && saved.some((x) => x.id === current.id)); }
    function toggleSave(id) {
        const p = feed.posts.find((x) => x.id === id) || saved.find((x) => x.id === id) || current;
        if (!p)
            return;
        const i = saved.findIndex((x) => x.id === id);
        if (i >= 0) {
            saved.splice(i, 1);
            toast("Removed from Saved");
        }
        else {
            saved.unshift(p);
            saved = saved.slice(0, 60);
            toast("Saved for later");
        }
        store.set("bolo.saved", saved);
        document.querySelectorAll('[data-bm="' + String(id).replace(/(["\\])/g, "\\$1") + '"]').forEach((b) => b.classList.toggle("on", saved.some((x) => x.id === id)));
        updateSaveBtn();
        if (tab === "saved")
            renderSaved();
    }
    function share() {
        return __awaiter(this, void 0, void 0, function* () {
            if (!current)
                return;
            const data = { title: current.title, text: current.title + " – Kutullo Pulse", url: current.url };
            try {
                if (navigator.share)
                    yield navigator.share(data);
                else {
                    yield navigator.clipboard.writeText(current.url);
                    toast("Link copied");
                }
            }
            catch (_a) { }
        });
    }
    /* ---------- Events ---------- */
    document.addEventListener("click", (e) => {
        const bm = e.target.closest("[data-bm]");
        if (bm) {
            e.stopPropagation();
            return toggleSave(bm.dataset.bm);
        }
        const card = e.target.closest("[data-id]");
        if (card)
            return openPost(card.dataset.id);
        const c = e.target.closest("[data-chip]");
        if (c) {
            chip = c.dataset.chip;
            renderChips();
            load(true);
            return;
        }
        const t = e.target.closest(".tabbar button, #sources button");
        if (t)
            return setTab(t.dataset.tab);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("card"))
        openPost(e.target.dataset.id); });
    $("#moreBtn").onclick = () => load(false);
    $("#readerBack").onclick = () => closeReader(false);
    $("#readerSave").onclick = () => current && toggleSave(current.id);
    $("#readerShare").onclick = share;
    window.addEventListener("popstate", () => closeReader(true));
    $("#infoBtn").onclick = () => ($("#sheet").hidden = false);
    $("#sheetClose").onclick = () => ($("#sheet").hidden = true);
    $("#sheet").onclick = (e) => { if (e.target.id === "sheet")
        $("#sheet").hidden = true; };
    $("#searchBtn").onclick = () => { $("#searchbar").hidden = false; $("#searchInput").focus(); };
    $("#searchClose").onclick = () => { $("#searchbar").hidden = true; if (query) {
        query = "";
        $("#searchInput").value = "";
        load(true);
    } };
    let st;
    $("#searchInput").addEventListener("input", (e) => {
        clearTimeout(st);
        st = setTimeout(() => { query = e.target.value.trim(); if (tab === "saved" || PANEL_TABS.indexOf(tab) >= 0)
            setTab("home"); load(true); }, 450);
    });
    const applyTheme = (t) => {
        document.documentElement.dataset.theme = t;
        document.querySelector('meta[name="theme-color"]').content = t === "light" ? "#F5F6FB" : "#0B1020";
    };
    applyTheme(store.get("bolo.theme", "light"));
    $("#themeBtn").onclick = () => {
        const t = document.documentElement.dataset.theme === "light" ? "dark" : "light";
        applyTheme(t);
        store.set("bolo.theme", t);
    };
    /* ---------- Install prompt ---------- */
    const standalone = matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true;
    const ua = navigator.userAgent;
    const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /android/i.test(ua);
    const inAppBrowser = /FBAN|FBAV|Instagram|Line\/|Twitter|MicroMessenger|; wv\)/i.test(ua);
    const LATER_MS = 24 * 3600 * 1000; // ask again after one day
    function manualSteps() {
        if (isIOS)
            return ["Tap the <b>Share</b> button at the bottom of Safari", "Scroll down and tap <b>Add to Home Screen</b>", "Tap <b>Add</b>"];
        if (inAppBrowser)
            return ["Tap the <b>⋮</b> or <b>…</b> menu", "Choose <b>Open in Chrome</b>", "Then tap <b>Install app</b> in Chrome’s menu"];
        return ["Tap the <b>⋮</b> menu in the top corner of Chrome", "Tap <b>Install app</b> (or <b>Add to Home screen</b>)", "Tap <b>Install</b>"];
    }
    function floatVisible(on) { $("#installFloat").hidden = !on; }
    function showInstall() {
        if (standalone)
            return;
        const steps = $("#installSteps");
        if (deferredInstall) {
            steps.classList.remove("show");
            $("#installNow").textContent = "Install app";
        }
        else {
            steps.innerHTML = manualSteps().map((t) => "<li>" + t + "</li>").join("");
            steps.classList.add("show");
            $("#installNow").textContent = "Got it";
        }
        $("#install").hidden = false;
    }
    function hideInstall(snooze) {
        $("#install").hidden = true;
        if (snooze)
            store.set("bolo.installLater", Date.now());
    }
    function doInstall() {
        return __awaiter(this, void 0, void 0, function* () {
            if (deferredInstall) {
                deferredInstall.prompt();
                const choice = yield deferredInstall.userChoice.catch(() => ({}));
                deferredInstall = null;
                hideInstall(choice.outcome !== "accepted");
                if (choice.outcome === "accepted")
                    floatVisible(false);
            }
            else
                hideInstall(true);
        });
    }
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredInstall = e;
        if (!$("#install").hidden)
            showInstall(); // refresh popup if already open
    });
    window.addEventListener("appinstalled", () => { deferredInstall = null; hideInstall(false); floatVisible(false); store.set("bolo.installed", true); toast("Kutullo Pulse installed"); });
    $("#installNow").onclick = doInstall;
    $("#installLater").onclick = () => hideInstall(true);
    $("#install").onclick = (e) => { if (e.target.id === "install")
        hideInstall(true); };
    $("#installFab").onclick = showInstall;
    $("#installFloatClose").onclick = () => { floatVisible(false); store.set("bolo.floatHidden", Date.now()); };
    if (!standalone) {
        // Floating "Install app" pill above the tab bar (hidden for a day once dismissed).
        if (Date.now() - store.get("bolo.floatHidden", 0) > LATER_MS)
            floatVisible(true);
        if (!inAppBrowser && Date.now() - store.get("bolo.installLater", 0) > LATER_MS) {
            // The pop-up only interrupts on the news feed: never over Community Watch, Civic Pulse, an open form or a story.
            setTimeout(() => { if (PANEL_TABS.indexOf(tab) < 0 && !document.querySelector(".kit-sheet-wrap") && $("#reader").hidden)
                showInstall(); }, 2500);
        }
    }
    /* ---------- Text size (remembered on this phone) ---------- */
    const FS = [{ v: "s", label: "Small", k: 0.8 }, { v: "m", label: "Standard", k: 0.9 }, { v: "l", label: "Large", k: 1.05 }, { v: "xl", label: "Extra large", k: 1.2 }];
    function fsFind(v) { return FS.filter((x) => x.v === v)[0] || FS[1]; }
    function applyFs(v) { const l = fsFind(v); document.documentElement.style.setProperty("--fs", l.k); store.set("bolo.fs", l.v); }
    function openTextSize() {
        const UI = window.BoloUI;
        const h = UI.h;
        const s = UI.sheet({ title: "Text size", brand: "" });
        const pick = UI.choice({ label: "Choose what is comfortable to read", options: FS.map((x) => ({ value: x.v, label: x.label })), value: fsFind(store.get("bolo.fs", "m")).v, onChange: (v) => applyFs(v) });
        s.body.appendChild(pick.node);
        s.body.appendChild(h("div", { class: "fs-sample" }, [h("strong", { text: "Sample headline" }), h("p", { text: "This is how stories and reports will look. You can change the size at any time with the Aa button at the top." })]));
        s.body.appendChild(h("button", { class: "btn btn-navy", type: "button", text: "Done", onclick: () => s.close() }));
    }
    $("#sizeBtn").onclick = openTextSize;
    /* ---------- Keep stories fresh ---------- */
    function refreshIfStale(force) {
        if (tab === "saved" || PANEL_TABS.indexOf(tab) >= 0 || !$("#reader").hidden || feed.loading)
            return;
        if (force || Date.now() - lastLoad > 60000) {
            const y = window.scrollY;
            load(true).then(() => { if (!force)
                window.scrollTo(0, y); if (force)
                toast("Stories updated"); });
        }
    }
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible")
        refreshIfStale(false); });
    window.addEventListener("focus", () => refreshIfStale(false));
    window.addEventListener("online", () => refreshIfStale(true));
    setInterval(() => { if (document.visibilityState === "visible" && !query)
        refreshIfStale(false); }, 120000);
    let pullY = null;
    document.addEventListener("touchstart", (e) => { pullY = (window.scrollY <= 0 && $("#reader").hidden && $("#install").hidden && $("#sheet").hidden && PANEL_TABS.indexOf(tab) < 0) ? e.touches[0].clientY : null; }, { passive: true });
    document.addEventListener("touchend", (e) => {
        if (pullY !== null && e.changedTouches[0].clientY - pullY > 110 && window.scrollY <= 0) {
            toast("Refreshing…");
            refreshIfStale(true);
        }
        pullY = null;
    }, { passive: true });
    /* ---------- Hooks for other modules ---------- */
    window.BoloCore = {
        fetchPosts(q, limit) {
            return Promise.all(Object.keys(SOURCES).map((k) => fetchSource(k, { q, start: 1 }).then((r) => r.entries, () => [])))
                .then((lists) => lists.reduce((a, l) => a.concat(l), []).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit || 5));
        },
        openPost(p) { openPost(p); },
    };
    /* ---------- Boot ---------- */
    if ("serviceWorker" in navigator)
        navigator.serviceWorker.register("sw.js").catch(() => { });
    const params = new URLSearchParams(location.search);
    const startTab = ["home", "afrikabelo", "pulse", "saved", "watch", "civic"].includes(params.get("tab")) ? params.get("tab") : "home";
    setTab(startTab);
})();
