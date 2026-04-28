const STATUS_LABELS = Object.freeze({
  waitingforuserconfirmation: "Waiting for User Confirmation",
  approvedbyuser: "Approved by User",
});

const normalizeStatusKey = (status) =>
  String(status || "")
    .trim()
    .replace(/[\s_]+/g, "")
    .toLowerCase();

export const formatTicketStatus = (status) => {
  if (!status) return "";
  const normalized = normalizeStatusKey(status);
  const explicit = STATUS_LABELS[normalized];
  if (explicit) return explicit;

  const text = String(status || "").trim();
  if (!text) return "";

  // Insert spaces in camelCase / PascalCase (e.g. "InProgress" -> "In Progress")
  const withSpaces = text
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\s+/g, " ")
    .trim();

  return withSpaces;
};

