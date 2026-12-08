import { caseShape } from "./entities.js";
import { editorView } from "./editor.js";
import { getCases, putCase, deleteCase, readImage } from "./storage.js";
import { libraryView, newCaseView } from "./case-manager.js";
import { go, route } from "./router.js";
import { blank, el, navLink } from "./utilities.js";

const main = document.querySelector("#view");
const navigation = document.querySelector("#nav");
const notice = document.querySelector("#notice");
let cases = [];
let selectedID = "";
const objectURLs = [];

function notify(text = "") {
  notice.textContent = text;
  notice.hidden = !text;
}

let busy = false;
async function run(button, task) {
  if (busy) return;
  busy = true;
  if (button) button.disabled = true;
  notify();
  try { await task(); }
  catch (error) { notify(error?.message || "Something went wrong."); }
  finally {
    busy = false;
    if (button) button.disabled = false;
  }
}

const ctx = {
  get cases() { return cases; },
  async save(record, changes) {
    record = caseShape(record);
    await putCase(record, changes);
    const index = cases.findIndex(item => item.id === record.id);
    if (index === -1) cases.push(record);
    else cases[index] = record;
  },
  async remove(id) {
    await deleteCase(id);
    cases = cases.filter(item => item.id !== id);
  },
  async image(id) { return readImage(id); },
  imageURL(blob) {
    const url = URL.createObjectURL(blob);
    objectURLs.push(url);
    return url;
  },
  go, draw, notify, run,
};

function draw() {
  objectURLs.splice(0).forEach(url => URL.revokeObjectURL(url));
  const state = route();
  const record = cases.find(item => item.id === state.id);
  if (record) selectedID = record.id;
  if (!cases.some(item => item.id === selectedID)) selectedID = cases[0]?.id || "";

  const links = [["Case Library", "library", []]];
  if (selectedID) links.push(["Case Editor", "editor", [selectedID]]);
  navigation.replaceChildren(...links.map(([label, page, parts]) => {
    const item = navLink(label, page, parts);
    if (page === state.page) item.setAttribute("aria-current", "page");
    return item;
  }));

  const content = state.page === "create" ? newCaseView(ctx) :
    state.page === "editor" && record ? editorView(ctx, record, state) :
    state.page === "editor" ? blank("Case unavailable. Choose an entry in the Case Library.") : libraryView(ctx);
  main.replaceChildren(content);
}

run(null, async () => {
  cases = (await getCases()).map(caseShape);
  window.addEventListener("hashchange", draw);
  draw();
});
