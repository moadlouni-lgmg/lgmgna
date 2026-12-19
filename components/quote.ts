// Published inquiry fields in display order. No provider IDs or destinations.
const inquiryFields = [
  ["name", "Name"],
  ["email", "Email"],
  ["city", "City"],
  ["region", "State"],
  ["company", "Company name"],
  ["phone", "Phone"],
  ["website", "Website URL"],
  ["source", "How did you hear about us?"],
  ["message", "Comment or Message"],
] as const;

const equipmentFields = [
  ["equipment", "Model"],
  ["quantity", "Quantity"],
  ["timeline", "When needed"],
] as const;

// Preserve the selected equipment in the existing message field. Only use
// validated form values. Never forward arbitrary keys or read URL parameters.
export function quotePreview(values: Record<string, string>) {
  const read = (key: string) => values[key]?.trim() ?? "";
  const details = equipmentFields.flatMap(([key, label]) => {
    const value = read(key);
    return value ? [label + " — " + value] : [];
  });
  return inquiryFields.map(([id, label]) => ({
    id,
    label,
    value:
      id === "message"
        ? [read(id), ...details].filter(Boolean).join("\n")
        : read(id),
  }));
}
