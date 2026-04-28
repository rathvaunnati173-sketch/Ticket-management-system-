import multer from "multer";
import path from "path";
import fs from "fs";

/**
 * Multer Configuration for File Uploads
 * Handles proof/attachment uploads with validation
 */

// Create upload directory if it doesn't exist
const uploadDir = "uploads/proofs";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Create company logo directory if it doesn't exist
const companyLogoDir = "uploads/company-logos";
if (!fs.existsSync(companyLogoDir)) {
  fs.mkdirSync(companyLogoDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    // Generate unique filename: ticketId-timestamp-originalname
    const ticketId = req.params.ticketId || req.body.ticketId || "unknown";
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);

    const filename = `${ticketId}-${timestamp}-${name}${ext}`;
    cb(null, filename);
  },
});

// File filter function
const fileFilter = (req, file, cb) => {
  // Allowed MIME types
  const allowedMimes = [
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new Error(
        `Invalid file type. Allowed types: Images (jpeg, png, gif, webp), PDF, Word, Excel`
      ),
      false
    );
  }
};

// Create multer instance
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max file size
  },
});

// ============= COMPANY LOGO UPLOAD =============
const companyLogoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, companyLogoDir);
  },
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    const name = path
      .basename(file.originalname, ext)
      .replace(/[^a-z0-9_-]/gi, "")
      .slice(0, 40);
    const safeName = name || "logo";
    cb(null, `${timestamp}-${safeName}${ext}`);
  },
});

const companyLogoFileFilter = (_req, file, cb) => {
  const allowedMimes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml"];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid logo type. Allowed: jpeg, png, gif, webp, svg"), false);
  }
};

export const uploadCompanyLogo = multer({
  storage: companyLogoStorage,
  fileFilter: companyLogoFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
  },
});

/**
 * Middleware to validate file upload
 */
export const validateFileUpload = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "No file uploaded",
    });
  }

  // Check file size
  if (req.file.size > 10 * 1024 * 1024) {
    // Delete file if too large
    fs.unlink(req.file.path, (err) => {
      if (err) console.error("Error deleting file:", err);
    });

    return res.status(400).json({
      success: false,
      message: "File size exceeds 10MB limit",
    });
  }

  next();
};

/**
 * Utility function to delete file
 */
export const deleteFile = (filePath) => {
  return new Promise((resolve, reject) => {
    fs.unlink(filePath, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
};

/**
 * Get file type from MIME type
 */
export const getFileType = (mimeType) => {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType === "application/pdf") return "pdf";
  return "document";
};

/**
 * Generate public URL for file download
 */
export const generatePublicUrl = (filename, ticketId) => {
  return `/uploads/proofs/${filename}`;
};

export const generateCompanyLogoPublicUrl = (filename) => {
  return `/uploads/company-logos/${filename}`;
};
