import { requestOTP, verifyMagicLink, verifyOTP } from "../services/OTP.js";
import { findOrCreateUser } from "../services/signUp.js";
import { generateToken } from "../utils/auth/generateToken.js";
import { setAuthCookie } from "../utils/auth/cookie.js";

const signIn = (res, user, message) => {
  setAuthCookie(res, generateToken(user));
  res.status(200).json({
    message,
    username: user.username,
    status: user.status,
    role: user.role,
    id: user.id,
  });
};

export const requestOTPController = async (req, res) => {
  const user = await findOrCreateUser(req.body.username);
  const { username } = await requestOTP(user);
  res.status(200).json({ message: "otp and magic link sent successfully", username });
};

export const verifyOTPController = async (req, res) => {
  const { username, code } = req.body;
  signIn(res, await verifyOTP(username, code), "otp verified successfully");
};

export const verifyMagicLinkController = async (req, res) => {
  signIn(res, await verifyMagicLink(req.body.token), "Magic link verified successfully");
};
