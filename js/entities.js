import { action, blank, el, navLink, onSubmit, trimmed } from "./utilities.js";

export const entityKinds = { suspects: "Suspect", evidence: "Evidence", locations: "Location" };

export function caseShape(record) {
  return { suspects: [], evidence: [], locations: [], ...record };
}

export function allEntities(record) {
  return Object.entries(entityKinds).flatMap(([section, kind]) =>
    record[section].map(item => ({ ...item, section, kind })));
}

export function namedOptions(items, placeholder = "Choose one") {
  return [["", placeholder], ...items.map(({id, name}) => [id, name])];
}

export async function duplicateCase(ctx, record) {
  const next = structuredClone(record);
  const now = Date.now();
  next.id = crypto.randomUUID();
  next.title = record.title.slice(0, 93) + " (copy)";
  next.archived = false;
  next.createdAt = now;
  next.updatedAt = now;

  const ids = new Map();
  const images = [];
  for (const section of Object.keys(entityKinds)) {
    for (const item of next[section]) {
      const id = crypto.randomUUID();
      ids.set(item.id, id);
      item.id = id;
      if (section === "evidence") {
        const copied = [];
        for (const imageId of item.imageIds) {
          const image = await ctx.image(imageId);
          if (image) {
            const copy = { ...image, id: crypto.randomUUID(), caseId: next.id };
            images.push(copy);
            copied.push(copy.id);
          }
        }
        item.imageIds = copied;
      }
    }
  }
  for (const evidence of next.evidence) {
    if (evidence.trigger) evidence.trigger.id = ids.get(evidence.trigger.id) || evidence.trigger.id;
  }
  return { record: next, images };
}

export function removeEntity(record, section, id) {
  const entity = record[section].find(item => item.id === id);
  const next = { ...record, [section]: record[section].filter(item => item.id !== id), updatedAt: Date.now() };
  return { record: next, drop: entity?.imageIds || [] };
}

export function entityView(ctx, record, section, itemId, config) {
  const items = record[section];
  const old = items.find(item => item.id === itemId);
  const add = !itemId || itemId === "new";
  if (!add && !old) return blank("This entry was removed. Select another editor tab.");
  const form = el("form", {}, ...config.fields(record, old),
    el("button", { type: "submit", class: "primary" }, "Save " + config.singular.toLowerCase()));
  onSubmit(ctx, form, async data => {
    const name = trimmed(data, "name");
    if (!name || name.length > 100) throw new Error("Enter a name of up to 100 characters.");
    const id = old?.id || crypto.randomUUID();
    const { fields, images, drop } = await config.read(data, record, old);
    const item = { id, name, ...fields };
    const nextItems = old ? items.map(value => value.id === id ? item : value) : [...items, item];
    await ctx.save({ ...record, [section]: nextItems, updatedAt: Date.now() }, { images, drop });
    ctx.go("editor", record.id, section, id);
    ctx.draw();
    ctx.notify(config.singular + " saved.");
  });

  return el("div", { class: "editor-grid" },
    el("section", {},
      el("div", { class: "row" }, el("h2", {}, config.title), old && navLink("Add " + config.singular.toLowerCase(), "editor", [record.id, section, "new"], "button")),
      items.length ? el("ul", { class: "list" }, items.map(item =>
        el("li", {}, navLink(item.name, "editor", [record.id, section, item.id])))) : blank("No entries yet.")),
    el("section", {}, el("h2", {}, old ? "Edit " + config.singular.toLowerCase() : "New " + config.singular.toLowerCase()),
      form, old && action(ctx, "Delete " + config.singular.toLowerCase(), async () => {
        if (!confirm("Delete “" + old.name + "”?")) return;
        const next = removeEntity(record, section, old.id);
        await ctx.save(next.record, { drop: next.drop });
        ctx.go("editor", record.id, section, "new");
        ctx.notify(config.singular + " deleted.");
      })));
}
