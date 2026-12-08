import { area, field, input, trimmed } from "./utilities.js";

export const suspects = {
  title: "Suspects", singular: "Suspect",
  fields(_record, old) {
    return [
      field("Suspect name", input("name", { value: old?.name, required: true, maxlength: 100 })),
      field("Profile", area("profile", old?.profile, { maxlength: 4000 })),
      field("Motive", area("motive", old?.motive, { maxlength: 2000 })),
      field("Alibi", area("alibi", old?.alibi, { maxlength: 2000 })),
      field("Suspicion (0–100)", input("suspicion", { type: "number", min: 0, max: 100, step: 1, value: old?.suspicion ?? 0 })),
    ];
  },
  read(data) {
    const suspicion = Number(data.get("suspicion"));
    if (!Number.isInteger(suspicion) || suspicion < 0 || suspicion > 100) {
      throw new Error("Suspicion must be an integer between 0 and 100.");
    }
    return { fields: { profile: trimmed(data, "profile"), motive: trimmed(data, "motive"),
      alibi: trimmed(data, "alibi"), suspicion } };
  },
};
