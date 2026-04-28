import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import Admin from "../models/admin.model.js";
import ServiceProvider from "../models/serviceProvider.model.js";
import { envVars } from "../config/envVars.js";

export const protectRoute = async (req, res, next) => {
  const token = req.cookies["jwt"];

  try {
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    const decoded = jwt.verify(token, envVars.JWT_SECRET);

    let user;

    if (decoded.role === "admin") {
      user = await Admin.findById(decoded.userId).select("-password");
    } else {
      user = await User.findById(decoded.userId).select("-password");
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // ✅ IMPORTANT CHANGE
    let companyName = "";
    let companyLogo = "";

    const serviceProviderId =
      user?.companyModel === "ServiceProvider" && user?.company
        ? user.company
        : user?.serviceProvider || null;

    if (serviceProviderId) {
      const serviceProvider = await ServiceProvider.findById(serviceProviderId)
        .select("name logo")
        .lean();
      companyName = serviceProvider?.name || "";
      companyLogo = serviceProvider?.logo || "";
    }

    req.user = {
      ...user._doc,
      userId: decoded.userId,
      role: decoded.role,
      companyName,
      companyLogo,
    };

    next();
  } catch (err) {
    console.log(err);
    res.status(500).json({
      success: false,
      message: "Internal error",
    });
  }
};
