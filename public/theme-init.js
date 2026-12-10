(function () {
  try {
    var saved = localStorage.getItem("image-compare-theme");
    var theme =
      saved === "light"
        ? "light"
        : saved === "system"
          ? window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
          : "dark";
    document.documentElement.dataset.theme = theme;
  } catch {
    document.documentElement.dataset.theme = "dark";
  }
})();
