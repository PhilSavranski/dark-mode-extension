// Dark Mode Everywhere — content script
(() => {
  const STYLE_ID = "dme-dark-style";
  // Media elements get inverted back so they keep original colours.
  const MEDIA = 'img,video,picture,canvas,iframe,embed,object,svg image,[data-dme-bg]';
  const CSS = `
html{filter:invert(1) hue-rotate(180deg)!important;background:#fff!important;}
:is(${MEDIA}){filter:invert(1) hue-rotate(180deg)!important;}
/* nested media inside already restored media must not be flipped again */
:is(${MEDIA}) :is(${MEDIA}){filter:none!important;}
`;
  // Pages inside iframes are already restored by the parent's iframe rule.
  if (window !== window.top) return;

  // Mark elements whose CSS background is an image (avatars, inline pics in Gmail etc.)
  function markBg(root) {
    if (!root || root.nodeType !== 1) return;
    const els = [root, ...root.querySelectorAll("*")];
    for (const el of els) {
      if (el.hasAttribute("data-dme-bg")) continue;
      const bg = getComputedStyle(el).backgroundImage;
      if (bg && bg.includes("url(") && !/\.svg|data:image\/svg/i.test(bg)) {
        el.setAttribute("data-dme-bg", "");
      }
    }
  }
  let pending = new Set(), timer = 0;
  const observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "attributes") pending.add(m.target);
      else m.addedNodes.forEach((n) => n.nodeType === 1 && pending.add(n));
    }
    if (!timer) timer = setTimeout(() => {
      const list = pending; pending = new Set(); timer = 0;
      list.forEach(markBg);
    }, 200);
  });
  function startBgWatch() {
    markBg(document.body);
    observer.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["style", "class"],
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startBgWatch, { once: true });
  } else startBgWatch();

  const host = location.hostname;
  let settings = { enabled: true, followSystem: true, sites: {} };
  const darkMQ = window.matchMedia("(prefers-color-scheme: dark)");

  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement("style");
    s.id = STYLE_ID;
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }
  function removeStyle() {
    document.getElementById(STYLE_ID)?.remove();
  }

  // Background colour luminance of the page (without our filter)
  function pageIsLight() {
    const had = !!document.getElementById(STYLE_ID);
    removeStyle();
    let light = true;
    for (const el of [document.body, document.documentElement]) {
      if (!el) continue;
      const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (!m) continue;
      const [r, g, b, a = 1] = m.map(Number);
      if (a < 0.1) continue; // transparent -> look further
      light = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
      break;
    }
    // also respect sites that declare native dark scheme
    const cs = getComputedStyle(document.documentElement).colorScheme || "";
    if (cs.trim() === "dark") light = false;
    if (had) addStyle();
    return light;
  }

  // mode: "auto" (default — darken only light sites), "on" (always), "off" (never)
  function mode() {
    return settings.sites[host] || "auto";
  }

  function apply(checkLight) {
    const m = mode();
    if (!settings.enabled || m === "off") return removeStyle();
    if (settings.followSystem && !darkMQ.matches) return removeStyle(); // macOS in light mode
    if (m === "on") return addStyle();
    if (!checkLight) return addStyle(); // optimistic early apply to avoid white flash
    pageIsLight() ? addStyle() : removeStyle();
  }

  chrome.storage.sync.get({ enabled: true, followSystem: true, sites: {} }, (s) => {
    settings = s;
    apply(false);
    const check = () => apply(true);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", check, { once: true });
    } else check();
    window.addEventListener("load", check, { once: true });
  });

  // react instantly when macOS switches light/dark
  darkMQ.addEventListener("change", () => apply(document.readyState !== "loading"));

  chrome.storage.onChanged.addListener((changes) => {
    if (changes.enabled) settings.enabled = changes.enabled.newValue;
    if (changes.followSystem) settings.followSystem = changes.followSystem.newValue;
    if (changes.sites) settings.sites = changes.sites.newValue || {};
    apply(document.readyState !== "loading");
  });
})();
