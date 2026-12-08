import { area, field, input, trimmed } from "./utilities.js";

export const locations = {
  title: "Locations", singular: "Location",
  fields(_record, old) {
    return [
      field("Location name", input("name", { value: old?.name, required: true, maxlength: 100 })),
      field("Location description", area("description", old?.description, { maxlength: 4000 })),
    ];
  },
  read(data) { return { fields: { description: trimmed(data, "description") } }; },
};
