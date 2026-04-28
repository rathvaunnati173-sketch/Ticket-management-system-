//import jwt from "jsonwebtoken";
//import { envVars } from "../config/envVars.js";

//export const generateToken = (userId, role) => {
  //return jwt.sign(
    //{
     // userId,
      //role,
    //},
    //envVars.JWT_SECRET,
    //{ expiresIn: "15d" }
  //);
//};  
import jwt from "jsonwebtoken";
import { envVars } from "../config/envVars.js";

export const generateToken = (userId, role, res) => {
  const token = jwt.sign(
    { userId, role },
    envVars.JWT_SECRET,
    { expiresIn: "15d" }
  );

  if (res?.cookie) {
    res.cookie("jwt", token, {
      httpOnly: true,
      secure: false, // production ma true karvu
      sameSite: "lax",
      maxAge: 15 * 24 * 60 * 60 * 1000, // 15 days
    });
  }

  return token;
};
