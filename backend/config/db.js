import mongoose from "mongoose";
import { envVars } from "./envVars.js";

const connectDB = async () => {
  try {
    await mongoose.connect(envVars.MONGO_URI);
    console.log("MongoDB Connected Successfully");
    return mongoose.connection;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
