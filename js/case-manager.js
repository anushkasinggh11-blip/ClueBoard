import { action, area, blank, el, field, input, navLink, onSubmit, select, trimmed } from "./utilities.js";

export const categories = ["Art", "Travel", "Technology", "People", "Other"];
export const difficulties = ["Easy", "Medium", "Hard"];
const options = values => values.map(label => [label, label]);

function libraryRow(ctx, record) {
  return el("li", {},
    el("strong", {}, navLink(record.title, "editor", [record.id])),
    el("p", { class: "muted small" }, record.category + " · " + record.difficulty),
    el("div", { class: "row" },
      navLink("Edit case", "editor", [record.id], "button"),
      action(ctx, "Delete", async () => {
        if (!confirm("Delete “" + record.title + "” from this browser?")) return;
        await ctx.remove(record.id);
        ctx.draw();
      })
    )
  );
}

export function libraryView(ctx) {
  const records = [...ctx.cases].sort((a, b) => b.updatedAt - a.updatedAt);
  return el("section", {}, el("h1", {}, "Case Library"),
    records.length ? el("ul", { class: "list" }, records.map(record => libraryRow(ctx, record))) :
      blank("The library is empty. Choose New case to start."));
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
