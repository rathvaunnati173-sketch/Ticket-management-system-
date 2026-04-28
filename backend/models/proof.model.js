import mongoose from "mongoose";

/**
 * Proof/Attachment Model
 * Stores proof of resolution uploads (images, PDFs, etc.)
 * Using file storage references for scalability
 */
const proofSchema = new mongoose.Schema(
  {
    ticket: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      required: true,
      index: true,
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    uploadedByRole: {
      type: String,
      enum: ["engineer", "boss"],
      required: true,
    },

    // File information
    filename: {
      type: String,
      required: true,
    },

    originalName: {
      type: String,
      required: true,
    },

    filePath: {
      type: String,
      required: true,
      unique: true,
    },

    fileSize: {
      type: Number,
      required: true, // in bytes
    },

    mimeType: {
      type: String,
      required: true,
    },

    // Only allow specific file types
    fileType: {
      type: String,
      enum: ["image", "pdf", "document"],
      required: true,
    },

    // Proof details
    description: {
      type: String,
      trim: true,
    },

    // Verification status
    isVerified: {
      type: Boolean,
      default: false,
    },

    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    verificationNotes: String,

    // Public URL for download
    publicUrl: String,

    // Metadata
    metadata: {
      uploadedAt: {
        type: Date,
        default: Date.now,
      },
      ipAddress: String,
    },
  },
  {
    timestamps: true,
  }
);

proofSchema.index({ ticket: 1, createdAt: -1 });

const Proof = mongoose.model("Proof", proofSchema);
export default Proof;
