import { briefingForm } from "./case-manager.js";
import { entityView } from "./entities.js";
import { suspects } from "./suspect-manager.js";
import { evidence, imagesFor } from "./evidence-manager.js";
import { locations } from "./location-manager.js";
import { el, navLink } from "./utilities.js";

const tabs = { suspects, evidence, locations };

export function editorView(ctx, record, state) {
  const section = Object.hasOwn(tabs, state.tab) ? state.tab : "briefing";
  const navigation = [["briefing", "Briefing"], ...Object.entries(tabs).map(([id, config]) => [id, config.title])];
  const photos = section === "evidence" ? record.evidence.find(item => item.id === state.item)?.imageIds : null;
  const panel = section === "briefing" ? briefingForm(ctx, record) :
    entityView(ctx, record, section, state.item, tabs[section]);

  return el("section", {}, el("h1", {}, "Case Editor"), el("p", { class: "muted" }, record.title),
    el("nav", { class: "tabs", "aria-label": "Case editor sections" }, navigation.map(([id,label]) => {
      const item = navLink(label, "editor", [record.id, id]);
      if (section === id) item.setAttribute("aria-current", "page");
      return item;
    })), panel, photos?.length ? imagesFor(ctx, photos) : null);
}
