/* Shared by the homepage and Wiz Labs: languages, currencies, yields, visitor counts. Bump ?v= in both pages after a change. */
const WZ = (() => {
  const RATES = {USD:1,EUR:.94,GBP:.78,MXN:20.1,BRL:5.7,RUB:83,CNY:6.7,INR:92.6,SAR:3.75,JPY:162,ILS:3.32}; // approximate, Dec 21 2026, display only
  const CURS = [["USD","US dollar"],["EUR","Euro"],["GBP","British pound"],["MXN","Mexican peso"],["BRL","Brazilian real"],["RUB","Russian ruble"],["CNY","Chinese yuan"],["INR","Indian rupee"],["SAR","Saudi riyal"],["JPY","Japanese yen"],["ILS","Israeli shekel"]];
  const LANGS = [["en","English","USD"],["es","Español","MXN"],["zh","中文","CNY"],["hi","हिन्दी","INR"],["ar","العربية","SAR"],["ar","العربية · ₪","ILS"],["he","עברית · ₪","ILS"],["fr","Français","EUR"],["pt","Português","BRL"],["ru","Русский","RUB"],["ja","日本語","JPY"],["de","Deutsch","EUR"]];
  // Update these together: trailing 12-month yields (stockanalysis.com) and the last day of the return data in labs/index.html
  const DATA_DATE = new Date(2026, 11, 22);
  const YIELDS = {SCHD:3.06,VYM:2.34,HDV:3.03,DGRO:2.00,JEPI:8.11,VOO:1.14,QQQ:.51,VTI:1.14,AAPL:.32,MSFT:.85,NVDA:.72,AMZN:0,GOOGL:.30,TSLA:0,KO:2.26,O:5.51,JNJ:2.09,COST:.56};
  const store = { get(){ try { return JSON.parse(localStorage.getItem("wz-lc")) } catch { return null } }, set(v){ try { localStorage.setItem("wz-lc", JSON.stringify(v)) } catch {} } };
  const guess = () => { const n = navigator.language || "en", l = n.slice(0,2).replace("iw", "he"); const m = (/^ar-(IL|PS)/i.test(n) && LANGS.find(x => x[0] === "ar" && x[2] === "ILS")) || LANGS.find(x => x[0] === l) || LANGS[0]; return { lang: m[0], cur: m[2] }; };
  const pref = store.get() || guess();
  if (!LANGS.some(x => x[0] === pref.lang)) pref.lang = "en";
  if (!RATES[pref.cur]) pref.cur = "USD";
  // fill and wire the two dropdowns; onChange runs after every pick. short: codes only, for tight spots
  const pickers = (lang, cur, onChange, short) => {
    lang.innerHTML = LANGS.map(([c, n, m]) => `<option value="${c}-${m}">${n}</option>`).join("");
    cur.innerHTML = CURS.map(([c, n]) => `<option value="${c}">${short ? c : c + " · " + n}</option>`).join("");
    const sync = () => {
      const L = LANGS.find(x => x[0] === pref.lang && x[2] === pref.cur) || LANGS.find(x => x[0] === pref.lang);
      lang.value = L[0] + "-" + L[2]; cur.value = pref.cur;
      document.documentElement.lang = pref.lang;
      document.documentElement.dir = ["ar", "he"].includes(pref.lang) ? "rtl" : "ltr";
    };
    lang.addEventListener("change", () => { [pref.lang, pref.cur] = lang.value.split("-"); store.set(pref); sync(); onChange(); WZ.track("language-" + lang.value, "Chose language: " + lang.value); });
    cur.addEventListener("change", () => { pref.cur = cur.value; store.set(pref); sync(); onChange(); WZ.track("currency-" + cur.value, "Chose currency: " + cur.value); });
    sync();
  };
  // Tap ripple: spreads from the finger, stays while pressed, then fades. The clip layer keeps it inside the button's shape.
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  const RIPPLE_HEAD_START = 230; // ms the ripple gets before a popup opens or the page changes
  const after = (e, fn) => still.matches || !e.detail ? fn() : setTimeout(fn, RIPPLE_HEAD_START); // detail 0 = keyboard
  const ripple = hosts => {
    const css = document.createElement("style");
    css.textContent = `:is(${hosts}){position:relative;touch-action:manipulation}
.rip{position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none}
.rip i{position:absolute;display:block;border-radius:50%;background:radial-gradient(closest-side,currentColor 65%,transparent);opacity:0;will-change:transform,opacity}`;
    document.head.append(css);
    document.addEventListener("pointerdown", e => {
      const b = e.target.closest(hosts);
      if (!b || e.button || still.matches) return;
      const box = b.getBoundingClientRect(), x = e.clientX - box.left, y = e.clientY - box.top;
      const reach = Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) * 1.45; // soft edge still covers the far corner
      const clip = document.createElement("span"), dot = document.createElement("i");
      clip.className = "rip";
      clip.setAttribute("aria-hidden", "true");
      dot.style.cssText = `width:${reach * 2}px;height:${reach * 2}px;left:${x - reach}px;top:${y - reach}px`;
      clip.append(dot);
      b.append(clip);
      const born = performance.now();
      dot.animate({ transform: ["scale(.08)", "scale(1)"] }, { duration: Math.min(900, 520 + reach * .7), easing: "cubic-bezier(.25,.4,.3,1)", fill: "forwards" });
      dot.animate({ opacity: [0, .17] }, { duration: 140, easing: "ease-out", fill: "forwards" });
      let done = false;
      const release = ev => {
        if (done || ev.pointerId !== e.pointerId) return;
        done = true;
        ["pointerup", "pointercancel"].forEach(t => removeEventListener(t, release));
        const scroll = ev.type === "pointercancel"; // the finger was scrolling, not tapping
        dot.animate({ opacity: 0 }, { duration: scroll ? 200 : 520, delay: scroll ? 0 : Math.max(0, 260 - (performance.now() - born)), easing: "ease-in-out", fill: "forwards" }).finished.then(() => clip.remove(), () => clip.remove());
      };
      ["pointerup", "pointercancel"].forEach(t => addEventListener(t, release));
    });
    // links: same short wait before leaving the page
    document.addEventListener("click", e => {
      const a = e.target.closest("a");
      if (!a || !a.matches(hosts) || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !e.detail || still.matches) return;
      e.preventDefault();
      after(e, () => location.href = a.href);
    });
  };
  return { ripple, after, RATES, CURS, LANGS, DATA_DATE, YIELDS, pref, pickers, track() {} };
})();
/* Visitor + click counts (GoatCounter, no cookies). Off until GC_CODE is set. Never sends the email address. */
(() => {
  const GC_CODE = "wizardzain";
  if (!GC_CODE || /[?&]ref=setup-test\b/.test(location.search)) return; // test visits are not counted
  // Work out which app the visitor came from: its in-app browser first, then the referring site.
  const source = () => {
    const ua = navigator.userAgent;
    const app = [["instagram", /Instagram/i], ["threads", /Barcelona/i], ["tiktok", /TikTok|musical_ly|BytedanceWebview|trill_/i],
      ["facebook", /FBAN|FBAV|FB_IAB/i], ["snapchat", /Snapchat/i], ["x", /Twitter/i], ["linkedin", /LinkedInApp/i], ["pinterest", /Pinterest\//i]].find(x => x[1].test(ua));
    if (app) return app[0];
    let host = "";
    try { host = new URL(document.referrer).hostname; } catch (e) {}
    const site = [["instagram", /(^|\.)instagram\.com$/], ["threads", /(^|\.)threads\.(net|com)$/], ["tiktok", /(^|\.)tiktok\.com$/],
      ["youtube", /(^|\.)(youtube\.com|youtu\.be)$/], ["facebook", /(^|\.)facebook\.com$/], ["x", /(^|\.)(t\.co|x\.com|twitter\.com)$/]].find(x => x[1].test(host));
    return site ? site[0] : document.referrer;
  };
  if (!/[?&](ref|utm_source)=/.test(location.search)) window.goatcounter = { referrer: source };
  const queue = [];
  const ready = () => window.goatcounter && window.goatcounter.count;
  const send = ([path, title]) => window.goatcounter.count({ path, title, event: true });
  const track = (path, title) => ready() ? send([path, title]) : queue.push([path, title]);
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = `https://${GC_CODE}.goatcounter.com/count`;
  s.onload = () => { if (ready()) queue.splice(0).forEach(send); };
  document.head.append(s);
  WZ.track = track;
})();
