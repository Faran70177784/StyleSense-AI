(function () {
  try {
    var k = "stylesense-theme";
    var v = localStorage.getItem(k);
    var d =
      v === "dark" ||
      (v !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var r = document.documentElement;
    if (d) {
      r.classList.add("dark");
      r.setAttribute("data-theme", "dark");
      r.style.colorScheme = "dark";
    } else {
      r.classList.remove("dark");
      r.setAttribute("data-theme", "light");
      r.style.colorScheme = "light";
    }
  } catch (e) {}
})();
