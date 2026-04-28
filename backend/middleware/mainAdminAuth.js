export const protect = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }
  next();
};

export const mainAdminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized",
    });
  }

  const normalizedRole = String(req.user.role || "").toLowerCase();
  const allowedRoles = new Set(["mainadmin"]);

  if (!allowedRoles.has(normalizedRole)) {
    return res.status(403).json({
      success: false,
      message: "Access denied. Main admin access required.",
    });
  }

  next();
};
