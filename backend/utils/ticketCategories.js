export const MAIN_CATEGORIES = Object.freeze([
  "IT Support",
  "Maintenance / Facility",
  "General Issues",
  "Other",
]);

export const CATEGORY_HIERARCHY = Object.freeze({
  "IT Support": [
    "Hardware Issue",
    "Software Issue",
    "Network Problem",
    "Security Concern",
    "Performance Issue",
    "Account Access",
    "Data Recovery",
    "Desktop Hardware",
    "Laptop Repair",
    "Printer / Scanner",
    "Peripheral Device",
    "Hardware Installation",
  ],
  "Maintenance / Facility": [
    "Electrical Maintenance Technician",
    "AC / HVAC Technician",
    "Plumbing Technician",
    "Carpenter / Door Maintenance Technician",
    "Facility Maintenance Technician",
  ],
  "General Issues": ["Feature Request", "General Inquiry", "Other Issue"],
  Other: ["Other"],
});

export const ALL_SUBCATEGORIES = Object.freeze(
  Array.from(
    new Set(Object.values(CATEGORY_HIERARCHY).flat().map((value) => String(value).trim()))
  )
);

const SUBCATEGORY_TO_MAIN = Object.freeze(
  ALL_SUBCATEGORIES.reduce((acc, subCategory) => {
    for (const [mainCategory, subs] of Object.entries(CATEGORY_HIERARCHY)) {
      if (subs.includes(subCategory)) {
        acc[subCategory] = mainCategory;
        break;
      }
    }
    return acc;
  }, {})
);

export const resolveMainCategoryForSubcategory = (subCategory) =>
  SUBCATEGORY_TO_MAIN[String(subCategory || "").trim()] || null;

export const isValidMainCategory = (mainCategory) =>
  MAIN_CATEGORIES.includes(String(mainCategory || "").trim());

export const isValidSubcategory = (subCategory) =>
  ALL_SUBCATEGORIES.includes(String(subCategory || "").trim());

export const isValidMainSubcategoryPair = (mainCategory, subCategory) => {
  const main = String(mainCategory || "").trim();
  const sub = String(subCategory || "").trim();
  const list = CATEGORY_HIERARCHY[main];
  if (!Array.isArray(list) || !list.length) return false;
  return list.includes(sub);
};

