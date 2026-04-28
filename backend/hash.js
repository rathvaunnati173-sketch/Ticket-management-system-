import bcrypt from "bcrypt";

const run = async () => {
  const hashedPassword = await bcrypt.hash("admin@123", 10);
  console.log(hashedPassword);
};

run();
