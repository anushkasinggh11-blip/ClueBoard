export function route() {
  try {
    const [page = "library", id = "", tab = "", item = ""] =
      (location.hash.slice(1) || "library").split("/").map(decodeURIComponent);
    return { page, id, tab, item };
  } catch {
    return { page: "library", id: "", tab: "", item: "" };
  }
}

export function go(page, ...parts) {
  location.hash = [page, ...parts].map(encodeURIComponent).join("/");
}
