// Apply the saved appearance before the first paint, without an inline script.
try {
  const preference = localStorage.getItem("nala-theme");
  const theme = preference === "light" || preference === "dark" ? preference : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
} catch { /* Use the stylesheet's default appearance. */ }
