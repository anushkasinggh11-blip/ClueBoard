import { action, area, blank, el, field, input, navLink, onSubmit, select, trimmed } from "./utilities.js";

export const categories = ["Art", "Travel", "Technology", "People", "Other"];
export const difficulties = ["Easy", "Medium", "Hard"];
const options = values => values.map(label => [label, label]);

function libraryRow(ctx, record, refresh) {
  return el("li", {},
    el("strong", {}, navLink(record.title, "editor", [record.id])),
    el("p", { class: "muted small" }, record.category + " · " + record.difficulty +
      (record.archived ? " · Archived" : "")),
    el("div", { class: "row" },
      navLink("Edit case", "editor", [record.id], "button"),
      action(ctx, "Duplicate", async () => {
        const now = Date.now();
        const copy = { ...structuredClone(record), id: crypto.randomUUID(), title: record.title.slice(0, 93) + " (copy)",
          archived: false, createdAt: now, updatedAt: now };
        await ctx.save(copy);
        refresh();
        ctx.notify("Case duplicated.");
      }),
      action(ctx, record.archived ? "Restore" : "Archive", async () => {
        await ctx.save({ ...record, archived: !record.archived, updatedAt: Date.now() });
        refresh();
      }),
      action(ctx, "Delete", async () => {
        if (!confirm("Delete “" + record.title + "” from this browser?")) return;
        await ctx.remove(record.id);
        refresh();
      })
    )
  );
}

export function libraryView(ctx) {
  const search = input("search", { type: "search", placeholder: "Find a case", maxlength: 100 });
  const category = select("category", [["", "All categories"], ...options(categories)], "");
  const difficulty = select("difficulty", [["", "All difficulties"], ...options(difficulties)], "");
  const status = select("status", [["active", "Active"], ["archived", "Archived"], ["all", "All cases"]], "active");
  const sort = select("sort", [["updated", "Recently updated"], ["title", "Title A–Z"],
    ["created", "Newest created"]], "updated");
  const results = el("div", { "aria-live": "polite" });

  function refresh() {
    const term = search.value.trim().toLowerCase();
    const records = ctx.cases.filter(record =>
      (!term || (record.title + " " + record.briefing).toLowerCase().includes(term)) &&
      (!category.value || record.category === category.value) &&
      (!difficulty.value || record.difficulty === difficulty.value) &&
      (status.value === "all" || Boolean(record.archived) === (status.value === "archived")));
    records.sort((a, b) => sort.value === "title" ? a.title.localeCompare(b.title) :
      sort.value === "created" ? b.createdAt - a.createdAt : b.updatedAt - a.updatedAt);
    results.replaceChildren(el("p", { class: "small muted" }, records.length + (records.length === 1 ? " case" : " cases")),
      records.length ? el("ul", { class: "list" }, records.map(record => libraryRow(ctx, record, refresh))) :
        blank(ctx.cases.length ? "No cases match these filters." : "Choose New case to start."));
  }

  search.addEventListener("input", refresh);
  [category, difficulty, status, sort].forEach(control => control.addEventListener("change", refresh));
  refresh();
  return el("section", {}, el("h1", {}, "Case Library"),
    el("div", { class: "filter-row" }, field("Search cases", search), field("Category filter", category),
      field("Difficulty filter", difficulty), field("Status filter", status), field("Sort by", sort)),
    results);
}

export function briefingForm(ctx, record) {
  const form = el("form", {},
    field("Case title", input("title", { value: record?.title, required: true, maxlength: 100 })),
    field("Case briefing", area("briefing", record?.briefing, { maxlength: 8000 })),
    el("div", { class: "fields" },
      field("Category", select("category", options(categories), record?.category || "Other")),
      field("Difficulty", select("difficulty", options(difficulties), record?.difficulty || "Medium"))),
    el("div", { class: "row" },
      el("button", { type: "submit", class: "primary" }, "Save case"),
      navLink("Case Library", "library")));
  onSubmit(ctx, form, async data => {
    const title = trimmed(data, "title");
    if (!title || title.length > 100) throw new Error("Enter a case title of up to 100 characters.");
    const now = Date.now();
    const next = {
      ...record, id: record?.id || crypto.randomUUID(), title,
      briefing: trimmed(data, "briefing"), category: data.get("category"),
      difficulty: data.get("difficulty"), createdAt: record?.createdAt ?? now, updatedAt: now,
      archived: record?.archived ?? false,
    };
    await ctx.save(next);
    ctx.go("editor", next.id);
    ctx.draw();
    ctx.notify("Case saved.");
  });
  return form;
}

export function editorView(ctx, record) {
  return el("section", {}, el("h1", {}, record ? "Case Editor" : "New case"), briefingForm(ctx, record));
}
