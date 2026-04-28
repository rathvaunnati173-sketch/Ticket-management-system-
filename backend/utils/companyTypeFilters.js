const normalizeCompanyType = (value) => String(value || "").trim();

const normalizeCategory = (value) => String(value || "").trim();

const ALL_ENGINEER_SPECIALIZATIONS = Object.freeze([
  "General Support",
  "Hardware",
  "Software",
  "Network",
  "Database",
  "Security",
  "Infrastructure",
  "Desktop Hardware",
  "Laptop Repair",
  "Printer / Scanner",
  "Peripheral Device",
  "Hardware Installation",
  "Electrical",
  "HVAC",
  "Plumbing",
  "Electrical Maintenance Technician",
  "AC / HVAC Technician",
  "Plumbing Technician",
  "Carpenter / Door Maintenance Technician",
  "Facility Maintenance Technician",
]);

const HARDWARE_ENGINEER_SPECIALIZATIONS = Object.freeze([
  "General Support",
  "Hardware",
  "Desktop Hardware",
  "Laptop Repair",
  "Printer / Scanner",
  "Peripheral Device",
  "Hardware Installation",
]);

const MAINTENANCE_ENGINEER_SPECIALIZATIONS = Object.freeze([
  "General Support",
  "Electrical",
  "HVAC",
  "Plumbing",
  "Electrical Maintenance Technician",
  "AC / HVAC Technician",
  "Plumbing Technician",
  "Carpenter / Door Maintenance Technician",
  "Facility Maintenance Technician",
]);

const GENERAL_TICKET_CATEGORIES = Object.freeze([
  "Other",
  "Feature Request",
  "General Inquiry",
  "Other Issue",
]);

const HARDWARE_TICKET_CATEGORIES = Object.freeze([
  "Hardware Issue",
  "Desktop Hardware",
  "Laptop Repair",
  "Printer / Scanner",
  "Peripheral Device",
  "Hardware Installation",
]);

const MAINTENANCE_TICKET_CATEGORIES = Object.freeze([
  "Electrical Maintenance Technician",
  "AC / HVAC Technician",
  "Plumbing Technician",
  "Carpenter / Door Maintenance Technician",
  "Facility Maintenance Technician",
]);

const SOFTWARE_TICKET_CATEGORIES = Object.freeze([
  "Software Issue",
  "Network Problem",
  "Account Access",
  "Data Recovery",
  "Security Concern",
  "Performance Issue",
]);

const ALL_TICKET_CATEGORIES = Object.freeze(
  Array.from(
    new Set([
      ...GENERAL_TICKET_CATEGORIES,
      ...HARDWARE_TICKET_CATEGORIES,
      ...MAINTENANCE_TICKET_CATEGORIES,
      ...SOFTWARE_TICKET_CATEGORIES,
    ])
  )
);

export const getAllowedEngineerSpecializationsForCompanyType = (companyType) => {
  const normalized = normalizeCompanyType(companyType);
  if (normalized === "Hardware") return HARDWARE_ENGINEER_SPECIALIZATIONS;
  if (normalized === "Maintenance / Facility Support")
    return MAINTENANCE_ENGINEER_SPECIALIZATIONS;
  if (normalized === "Software") return ["General Support", "Software", "Network", "Database", "Security", "Infrastructure"];
  if (normalized === "General Support") return ALL_ENGINEER_SPECIALIZATIONS;
  return ALL_ENGINEER_SPECIALIZATIONS;
};

export const getAllowedTicketCategoriesForCompanyType = (companyType) => {
  const normalized = normalizeCompanyType(companyType);
  if (normalized === "Hardware")
    return [...HARDWARE_TICKET_CATEGORIES, ...GENERAL_TICKET_CATEGORIES];
  if (normalized === "Maintenance / Facility Support")
    return [...MAINTENANCE_TICKET_CATEGORIES, ...GENERAL_TICKET_CATEGORIES];
  if (normalized === "Software")
    return [...SOFTWARE_TICKET_CATEGORIES, ...GENERAL_TICKET_CATEGORIES];
  if (normalized === "General Support") return ALL_TICKET_CATEGORIES;
  return ALL_TICKET_CATEGORIES;
};

export const getCompanyTypeForTicketCategory = (category) => {
  const normalized = normalizeCategory(category);
  if (GENERAL_TICKET_CATEGORIES.includes(normalized)) return null;
  if (HARDWARE_TICKET_CATEGORIES.includes(normalized)) return "Hardware";
  if (MAINTENANCE_TICKET_CATEGORIES.includes(normalized))
    return "Maintenance / Facility Support";
  if (SOFTWARE_TICKET_CATEGORIES.includes(normalized)) return "Software";
  return null;
};

export const isAllowedSpecializationForCompanyType = (companyType, specialization) => {
  const allowed = new Set(getAllowedEngineerSpecializationsForCompanyType(companyType));
  return allowed.has(String(specialization || "").trim());
};

export const isAllowedCategoryForCompanyType = (companyType, category) => {
  const allowed = new Set(getAllowedTicketCategoriesForCompanyType(companyType));
  return allowed.has(String(category || "").trim());
};
