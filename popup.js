const $ = (id) => document.getElementById(id);

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  let host = "";
  try { host = new URL(tab.url).hostname; } catch {}
  $("host").textContent = host || "(недоступно на этой странице)";
  $("site").disabled = !host;

  chrome.storage.sync.get({ enabled: true, followSystem: true, sites: {} }, (s) => {
    $("enabled").checked = s.enabled;
    $("followSystem").checked = s.followSystem;
    $("followSystem").onchange = () => chrome.storage.sync.set({ followSystem: $("followSystem").checked });
    $("site").value = s.sites[host] || "auto";

    $("enabled").onchange = () => chrome.storage.sync.set({ enabled: $("enabled").checked });
    $("site").onchange = () => {
      chrome.storage.sync.get({ sites: {} }, ({ sites }) => {
        const v = $("site").value;
        if (v === "auto") delete sites[host]; else sites[host] = v;
        chrome.storage.sync.set({ sites });
      });
    };
  });
});
