import { area, el, field, input, select, trimmed } from "./utilities.js";

export const evidenceCategories = ["Physical", "Document", "Testimony", "Digital", "Other"];
export const evidenceVisibility = [["visible", "Visible at start"], ["locked", "Unlock after discovery"], ["author", "Creator only"]];
export const imageTypes = ["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif"];

function choices(record, id) {
  return [["", "Choose a condition"],
    ...record.locations.map(item => ["location:" + item.id, "Visit " + item.name]),
    ...record.evidence.filter(item => item.id !== id).map(item => ["evidence:" + item.id, "Inspect " + item.name])];
}

export function imagesFor(ctx, ids) {
  const strip = el("div", { class: "photos" });
  for (const id of ids) ctx.image(id).then(image => {
    if (image && strip.isConnected) strip.append(el("img", { src: ctx.imageURL(image.blob),
      alt: image.name, loading: "lazy" }));
  }).catch(error => { if (strip.isConnected) ctx.notify(error.message); });
  return strip;
}

export const evidence = {
  title: "Evidence", singular: "Evidence",
  fields(record, old) {
    const options = choices(record, old?.id);
    const trigger = old?.trigger && old.trigger.kind + ":" + old.trigger.id;
    if (trigger && !options.some(([key]) => key === trigger)) options.push([trigger, "Missing linked item"]);
    return [
      field("Evidence name", input("name", { value: old?.name, required: true, maxlength: 100 })),
      field("Category", select("category", evidenceCategories.map(label => [label,label]), old?.category || "Physical")),
      field("Public notes", area("description", old?.description, { maxlength: 6000 })),
      field("Creator-only notes", area("privateNotes", old?.privateNotes, { maxlength: 6000 })),
      field("Reliability (0–100)", input("reliability", { type: "number", min: 0, max: 100, step: 1, value: old?.reliability ?? 70 })),
      field("Visibility", select("visibility", evidenceVisibility, old?.visibility || "visible")),
      field("Discovery condition", select("trigger", options, trigger || "")),
      field("Attach images", input("images", { type: "file", multiple: true, accept: imageTypes.join(",") })),
      el("p", { class: "small muted" }, "Up to four images, 4 MB each."),
      old?.imageIds.length ? field("Remove all existing images", input("clearImages", { type: "checkbox" })) : null,
    ];
  },
  read(data, record, old) {
    const visibility = data.get("visibility");
    const pick = trimmed(data, "trigger");
    if (visibility === "locked" && (!pick || !choices(record, old?.id).some(([key]) => key === pick))) {
      throw new Error("Choose an existing evidence item or location as the discovery condition.");
    }
    const [kind, id] = pick.split(":");
    const reliability = Number(data.get("reliability"));
    if (!Number.isInteger(reliability) || reliability < 0 || reliability > 100) {
      throw new Error("Reliability must be an integer between 0 and 100.");
    }
    const drop = data.has("clearImages") ? (old?.imageIds || []) : [];
    const kept = drop.length ? [] : (old?.imageIds || []);
    const files = data.getAll("images").filter(file => file.size);
    if (kept.length + files.length > 4 || files.some(file => file.size > 4 * 1024 * 1024 || !imageTypes.includes(file.type))) {
      throw new Error("Choose up to four supported image files, 4 MB each.");
    }
    const images = files.map(blob => ({ id: crypto.randomUUID(), caseId: record.id, name: blob.name, blob }));
    return {
      fields: { category: data.get("category"), description: trimmed(data, "description"),
        privateNotes: trimmed(data, "privateNotes"), reliability, visibility,
        trigger: visibility === "locked" ? {kind, id} : null,
        imageIds: [...kept, ...images.map(image => image.id)] },
      images, drop,
    };
  },
};
