import { links, models } from "./data";

export type Field = {
  id: string;
  label: string;
  sample: string;
  type?: "email" | "tel" | "number" | "date" | "url" | "textarea" | "checkbox";
  options?: string[];
  wide?: boolean;
  section?: string;
  optional?: boolean;
  allowBareDomain?: boolean;
  min?: number;
  step?: number;
};

export type Workflow = {
  title: string;
  description: string;
  image: string;
  action: string;
  confirmation: string;
  fields: Field[];
};

const name: Field = { id: "name", label: "Full name", sample: "Alex Example" };
const email: Field = {
  id: "email",
  label: "Email",
  type: "email",
  sample: "alex@example.com",
};
const company: Field = {
  id: "company",
  label: "Company",
  sample: "Example Rentals",
};
const phone: Field = {
  id: "phone",
  label: "Phone",
  type: "tel",
  sample: "202-555-0147",
  optional: true,
};
const requiredPhone = { ...phone, optional: false };
const contact = [name, email, company, phone];
const location: Field[] = [
  { id: "city", label: "City", sample: "Dallas" },
  { id: "region", label: "State or province", sample: "TX" },
];
const address: Field[] = [
  {
    id: "address",
    label: "Street address",
    sample: "100 Example Street",
    wide: true,
  },
  {
    id: "address2",
    label: "Address line 2",
    wide: true,
    optional: true,
    sample: "Suite 10",
  },
  ...location,
];
const equipment: Field = {
  id: "equipment",
  label: "Equipment model",
  sample: "H1056",
  wide: true,
  options: models.map((m) => m.code),
};
const serial: Field = {
  id: "serial",
  label: "Machine serial number",
  sample: "DEMO-001",
};
const quantity: Field = {
  id: "quantity",
  label: "Quantity",
  type: "number",
  min: 1,
  sample: "2",
};
const website: Field = {
  id: "website",
  label: "Website",
  type: "url",
  sample: "https://example.com",
  optional: true,
};
const source: Field = {
  id: "source",
  label: "How did you hear about us?",
  sample: "Trade show",
  wide: true,
};
const message = (label: string, sample: string): Field => ({
  id: "message",
  label,
  sample,
  type: "textarea",
  wide: true,
});
const select = (id: string, label: string, options: string[]): Field => ({
  id,
  label,
  options,
  sample: options[0],
  wide: true,
});
const check = (label: string): Field => ({
  id: "acknowledge",
  label,
  type: "checkbox",
  sample: "yes",
  wide: true,
});

export const workflows: Record<string, Workflow> = {
  "Sales-Inquiry": {
    title: "Request a Quote",
    image: "expo",
    description:
      "Choose equipment for your fleet and try a sample quote request.",
    action: "Preview quote request",
    confirmation: "No quote was requested or priced.",
    fields: [
      { ...equipment, optional: true },
      { ...quantity, optional: true },
      {
        id: "timeline",
        label: "When needed",
        options: ["Within 30 days", "1–3 months", "Later", "Still planning"],
        sample: "1–3 months",
        optional: true,
      },
      { ...name, label: "Name" },
      email,
      ...location,
      { ...company, label: "Company name" },
      { ...phone, sample: "+1 202-555-0147" },
      { ...website, label: "Website URL", wide: true, allowBareDomain: true },
      { ...source, type: "textarea" },
      {
        ...message("Comment or Message", "Pricing for a sample rental fleet."),
        optional: true,
      },
    ],
  },
  "parts-order": {
    title: "Order parts",
    image: "service",
    description:
      "Try a parts request with a sample machine, part and delivery address.",
    action: "Preview parts request",
    confirmation: "No order was placed. Stock and pricing are unavailable.",
    fields: [
      { ...equipment, section: "Machine and parts" },
      serial,
      quantity,
      {
        id: "part",
        label: "Part number or description",
        sample: "Example filter",
        wide: true,
      },
      { ...name, section: "Contact and delivery" },
      email,
      company,
      requiredPhone,
      ...address,
      message("Message", "Sample order for two filters."),
    ],
  },
  contact: {
    title: "Contact us",
    image: "office",
    description:
      "Choose a topic and try the contact form for our North American team.",
    action: "Preview message",
    confirmation: "No one was contacted.",
    fields: [
      select("topic", "Topic", [
        "General question",
        "Equipment",
        "Parts",
        "Service",
        "Warranty",
        "Other",
      ]),
      name,
      email,
      { ...company, optional: true },
      phone,
      message("Message", "Where can I find the product catalog?"),
    ],
  },
  "media-contact": {
    title: "Media inquiries",
    image: "show",
    description:
      "Try a press inquiry about product photography, interviews or company news.",
    action: "Preview media inquiry",
    confirmation: "No media inquiry was opened.",
    fields: [
      { ...company, label: "Publication or organization" },
      { ...website, optional: false },
      ...address,
      name,
      email,
      requiredPhone,
      {
        id: "deadline",
        label: "Deadline",
        type: "date",
        optional: true,
        sample: "",
      },
      message("Inquiry", "Sample request for equipment photos."),
    ],
  },
  "service-request": {
    title: "Service & technical support",
    image: "service",
    description:
      "Try a technical inquiry. This demo cannot diagnose a machine or provide safety guidance.",
    action: "Preview service request",
    confirmation: "No service ticket was created or assigned.",
    fields: [
      name,
      email,
      requiredPhone,
      company,
      { ...equipment, optional: true },
      { ...serial, wide: true, optional: true },
      {
        ...message(
          "Service question",
          "Example question about service scheduling.",
        ),
        optional: true,
      },
    ],
  },
  "service-center-inquiry-form": {
    title: "Service center inquiry",
    image: "workshop",
    description:
      "Explore a repair inquiry for the North Carolina Service Center.",
    action: "Preview service inquiry",
    confirmation: "No appointment or repair was booked.",
    fields: [
      ...contact,
      ...location,
      { ...website, wide: true },
      select("product", "Product type", [
        "Aerial work platform",
        "Material handling equipment",
        "Utility equipment",
        "Construction equipment",
        "Other",
      ]),
      message(
        "What products need service?",
        "Sample fleet refurbishment inquiry.",
      ),
      source,
    ],
  },
  "warranty-registration": {
    title: "Register your machine",
    image: "technician",
    description:
      "Practice registering one fictional machine. This demo cannot check, create or change warranty coverage.",
    action: "Preview registration",
    confirmation:
      "No machine was registered. No coverage was checked or changed.",
    fields: [
      { ...equipment, section: "Machine details" },
      serial,
      {
        id: "year",
        label: "Year on serial plate",
        type: "number",
        min: 1900,
        sample: "2024",
      },
      { id: "engine", label: "Engine serial number", sample: "DEMO-ENG-01" },
      {
        id: "hours",
        label: "Hours at purchase",
        type: "number",
        min: 0,
        step: 0.1,
        sample: "5.5",
      },
      {
        id: "purchase",
        label: "Purchase date",
        type: "date",
        sample: "2025-01-15",
      },
      { ...name, label: "End-user full name", section: "End user" },
      email,
      company,
      requiredPhone,
      ...address,
      {
        id: "postal",
        label: "ZIP or postal code",
        wide: true,
        sample: "75056",
      },
      {
        id: "dealer",
        section: "Dealer information",
        label: "Dealer name",
        sample: "Example Dealer",
      },
      { id: "rep", label: "Dealer representative", sample: "Sam Example" },
      {
        id: "dealer-address",
        label: "Dealer address",
        sample: "10 Example Drive",
      },
      { id: "dealer-city", label: "Dealer city", sample: "Dallas" },
      { id: "dealer-region", label: "Dealer state or province", sample: "TX" },
      { id: "dealer-postal", label: "Dealer postal code", sample: "75056" },
      {
        ...select(
          "manual",
          "Did the example buyer receive the operator’s manual?",
          ["Yes", "No"],
        ),
        section: "Documents and acknowledgment",
      },
      select(
        "certificate",
        "Did the example buyer receive the warranty certificate?",
        ["Yes", "No"],
      ),
      {
        id: "signature",
        label: "Demo signature (fictional name only)",
        sample: "Alex Example",
      },
      {
        id: "signed",
        label: "Demo signature date",
        type: "date",
        sample: "2025-01-16",
      },
      check(
        "I understand this practice form has no effect on warranty coverage.",
      ),
    ],
  },
  "warranty-claim": {
    title: "Warranty claim",
    image: "repairs",
    description:
      "Walk through a sample claim without uploading documents. Eligibility and coverage checks are unavailable.",
    action: "Preview claim",
    confirmation: "No warranty claim was filed or evaluated.",
    fields: [
      select("country", "Claim region", ["United States", "Canada"]),
      equipment,
      serial,
      {
        id: "date",
        label: "Date of issue",
        type: "date",
        sample: "2025-02-15",
      },
      ...contact,
      message("Issue description", "Sample issue for demonstration only."),
    ],
  },
  "newsletter-signup": {
    title: "LGMG newsletter",
    image: "race",
    description: "Preview signup for product announcements and company news.",
    action: "Preview signup",
    confirmation: "No subscription was created. You won’t receive email.",
    fields: [
      { ...email, wide: true },
      check("Simulate opting in to email updates."),
    ],
  },
  survey: {
    title: "Customer survey",
    image: "team",
    description:
      "Try these example questions about a fictional visit. Responses do not reach the team.",
    action: "Preview feedback",
    confirmation: "No feedback was recorded.",
    fields: [
      select("area", "Which area did you visit?", [
        "Equipment",
        "Parts",
        "Service",
        "Other",
      ]),
      select("rating", "How was the experience?", [
        "5 – Excellent",
        "4 – Good",
        "3 – Average",
        "2 – Fair",
        "1 – Poor",
      ]),
      {
        ...message(
          "What could be improved?",
          "Example feedback about finding parts.",
        ),
        optional: true,
      },
    ],
  },
  "brochure-email": {
    title: "Email a brochure",
    image: "expo",
    description: "Try sharing the product brochure with an example recipient.",
    action: "Preview brochure email",
    confirmation: "No brochure was emailed.",
    fields: [
      { ...email, label: "Recipient email", wide: true },
      {
        ...message("Personal note", "Here’s the sample catalog."),
        optional: true,
      },
    ],
  },
  "career-interest": {
    title: "Career interest",
    image: "team",
    description:
      "Explore a sample application using roles from the catalog snapshot. Live openings and résumé uploads are unavailable.",
    action: "Preview career interest",
    confirmation: "No application was submitted.",
    fields: [
      select(
        "role",
        "Role",
        links.jobs.map((j) => j.role + " · " + j.location),
      ),
      name,
      email,
      message("Experience", "Example experience supporting rental equipment."),
    ],
  },
};
