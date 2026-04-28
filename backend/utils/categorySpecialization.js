const normalize = (value) => String(value || "").trim();

const CATEGORY_SPECIALIZATION_PREFERENCES = Object.freeze({
  "Hardware Issue": ["Hardware"],
  "Software Issue": ["Software"],
  "Network Problem": ["Network"],
  "Data Recovery": ["Database"],
  "Security Concern": ["Security"],
  "Performance Issue": ["Infrastructure"],

  "Electrical Maintenance Technician": [
    "Electrical Maintenance Technician",
    "Electrical",
    "Electrical Engineer",
  ],
  "AC / HVAC Technician": ["AC / HVAC Technician", "HVAC", "HVAC Engineer", "AC"],
  "Plumbing Technician": ["Plumbing Technician", "Plumbing", "Plumbing Engineer"],
  "Carpenter / Door Maintenance Technician": ["Carpenter / Door Maintenance Technician", "Carpenter"],
  "Facility Maintenance Technician": ["Facility Maintenance Technician", "Facility Maintenance"],

  "Desktop Hardware": ["Desktop Hardware", "Desktop Hardware Engineer", "Hardware"],
  "Laptop Repair": ["Laptop Repair", "Laptop Repair Engineer", "Hardware"],
  "Printer / Scanner": ["Printer / Scanner", "Printer / Scanner Engineer", "Hardware"],
  "Peripheral Device": ["Peripheral Device", "Peripheral Device Engineer", "Hardware"],
  "Hardware Installation": ["Hardware Installation", "Hardware Installation Engineer", "Hardware"],
});

export const getPreferredSpecializationsForCategory = (category) => {
  const normalizedCategory = normalize(category);
  const list = CATEGORY_SPECIALIZATION_PREFERENCES[normalizedCategory];
  if (!Array.isArray(list)) return [];
  return list.map(normalize).filter(Boolean);
};
