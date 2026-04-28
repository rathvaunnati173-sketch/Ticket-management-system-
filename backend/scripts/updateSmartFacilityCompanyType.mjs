import dotenv from "dotenv";
import mongoose from "mongoose";
import ServiceProvider from "../models/serviceProvider.model.js";

dotenv.config({ path: "./.env" });
dotenv.config({ path: "./backend/.env", override: false });

const targetName = "Smart Facility Support";
const nextCompanyType = "Maintenance / Facility Support";

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is missing in environment variables.");
  process.exit(2);
}

await mongoose.connect(process.env.MONGO_URI);

try {
  const serviceProvider = await ServiceProvider.findOne({ name: new RegExp(`^${targetName}$`, "i") })
    .select("_id name companyType")
    .lean();

  if (!serviceProvider?._id) {
    console.error(`ServiceProvider not found: "${targetName}"`);
    process.exitCode = 1;
  } else {
    console.log("Before:", serviceProvider);

    const result = await ServiceProvider.updateOne(
      { _id: serviceProvider._id },
      { $set: { companyType: nextCompanyType } },
      { timestamps: false }
    );

    console.log("UpdateResult:", result);

    const after = await ServiceProvider.findById(serviceProvider._id)
      .select("_id name companyType")
      .lean();

    console.log("After:", after);
  }
} finally {
  await mongoose.disconnect();
}
