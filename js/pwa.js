(function () {
  let installPrompt = null;
  const installButton = document.getElementById("pwa-install-button");

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    if (installButton) installButton.classList.remove("hidden");
  });

  if (installButton) {
    installButton.addEventListener("click", async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      installButton.classList.add("hidden");
    });
  }

  window.addEventListener("appinstalled", () => {
    if (installButton) installButton.classList.add("hidden");
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(error => {
        console.error("Service Worker registration failed:", error);
      });
    });
  }
})();
