export const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const buildExactInsensitiveRegex = (value) => {
  const normalized = String(value || "").trim();
  if (!normalized) return null;
  return new RegExp(`^\\s*${escapeRegex(normalized)}\\s*$`, "i");
};

export const normalizeKey = (value) => String(value || "").trim().toLowerCase();

