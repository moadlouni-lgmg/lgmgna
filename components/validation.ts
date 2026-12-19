import type { Field } from "./workflows";
export type Values = Record<string, string>;

function issue(field: Field, value: string, today: string) {
  if (!value)
    return field.optional
      ? ""
      : field.type === "checkbox"
        ? "Check this box to continue."
        : field.options
          ? "Choose an option."
          : "This field is required.";
  if (value.length > (field.type === "textarea" ? 1200 : 160))
    return "Shorten this entry.";
  if (field.options && !field.options.includes(value))
    return "Choose a listed option.";
  if (field.type === "checkbox" && value !== "yes")
    return "Check this box to continue.";
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return "Use a complete email such as alex@example.com.";
  if (
    field.type === "tel" &&
    (!/^\+?[\d(). -]+$/.test(value) ||
      !/^\d{7,15}$/.test(value.replace(/\D/g, "")))
  )
    return "Use 7 to 15 digits.";
  if (field.allowBareDomain) {
    const address = /^https?:\/\//i.test(value) ? value : "https://" + value;
    const website = URL.canParse(address) ? new URL(address) : null;
    if (
      !website ||
      /[\s\\]/.test(value) ||
      !/^(?:https?:\/\/)?[^/:?#]+(?::[0-9]+)?(?:[/?#]|$)/i.test(value) ||
      !website.hostname.includes(".") ||
      website.hostname.split(".").some((part) => !part) ||
      website.username ||
      website.password
    )
      return "Enter a website such as example.com.";
  } else if (
    field.type === "url" &&
    (!/^https?:\/\//i.test(value) || !URL.canParse(value))
  )
    return "Use a complete URL starting with https:// or http://.";
  if (field.type === "number") {
    if (
      !/^\d+(\.\d+)?$/.test(value) ||
      !Number.isSafeInteger(Number(value) * (field.step === 0.1 ? 10 : 1)) ||
      Number(value) < (field.min ?? 0)
    )
      return field.id === "hours"
        ? "Enter zero or more hours, to one decimal place."
        : "Enter a whole number of at least " + field.min + ".";
    if (field.id === "year" && Number(value) > Number(today.slice(0, 4)))
      return "Use this year or earlier.";
  }
  if (field.type === "date") {
    const date = new Date(value);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    )
      return "Choose a valid date.";
    if (field.id !== "deadline" && value > today)
      return "Choose today or an earlier date.";
  }
  return "";
}
export function validate(
  fields: Field[],
  values: Values,
  today = new Date().toISOString().slice(0, 10),
) {
  const errors: Values = {};
  for (const f of fields) {
    const error = issue(f, (values[f.id] ?? "").trim(), today);
    if (error) errors[f.id] = error;
  }
  if (values.purchase && values.signed && values.signed < values.purchase)
    errors.signed = "Choose a date on or after the purchase date.";
  return errors;
}
