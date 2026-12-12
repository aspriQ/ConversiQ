(function () {
  if (typeof window === "undefined" || window.__conversiqLoaded) return;
  window.__conversiqLoaded = true;

  var settings = window.ConversiQSettings || {};
  var wsId = settings.workspaceId || "";
  var scriptEl = document.currentScript;
  var baseUrl = scriptEl && scriptEl.src ? new URL(scriptEl.src).origin : "";

  fetch(baseUrl + "/api/widget?workspaceId=" + encodeURIComponent(wsId))
    .then(function (r) {
      return r.json();
    })
    .then(function (data) {
      var cfg = data.widget || {};
      var color = settings.primaryColor || cfg.primaryColor || "#4F46E5";
      var pos = settings.position || cfg.position || "bottom-right";
      var name = settings.chatbotName || cfg.chatbotName || "ConversiQ Support";

      var btn = document.createElement("button");
      btn.setAttribute("aria-label", "Open " + name);
      btn.style.position = "fixed";
      btn.style.bottom = "20px";
      btn.style[pos === "bottom-left" ? "left" : "right"] = "20px";
      btn.style.width = "54px";
      btn.style.height = "54px";
      btn.style.borderRadius = "9999px";
      btn.style.border = "none";
      btn.style.background = color;
      btn.style.color = "#fff";
      btn.style.cursor = "pointer";
      btn.style.boxShadow = "0 12px 30px rgba(15,23,42,0.22)";
      btn.style.zIndex = "99999";
      btn.innerHTML = "💬";

      var box = document.createElement("div");
      box.style.display = "none";
      box.style.position = "fixed";
      box.style.bottom = "86px";
      box.style[pos === "bottom-left" ? "left" : "right"] = "20px";
      box.style.width = "340px";
      box.style.borderRadius = "20px";
      box.style.background = "#fff";
      box.style.boxShadow = "0 20px 50px rgba(15,23,42,0.2)";
      box.style.overflow = "hidden";
      box.style.zIndex = "99999";
      box.style.fontFamily = "Inter, system-ui, sans-serif";
      box.innerHTML =
        '<div style="background:' +
        color +
        ';color:#fff;padding:14px 16px;font-weight:600;font-size:14px;">' +
        name +
        '<div style="font-size:11px;font-weight:400;opacity:0.85;">' +
        (cfg.greeting || "Powered by ConversiQ") +
        "</div></div>" +
        '<div style="padding:14px;font-size:12px;color:#181a1f;background:#fafafa;">' +
        (cfg.welcomeMessage || "Hi! How can we help?") +
        "</div>";

      btn.addEventListener("click", function () {
        box.style.display = box.style.display === "none" ? "block" : "none";
      });

      document.body.appendChild(box);
      document.body.appendChild(btn);
    })
    .catch(function () {});
})();
