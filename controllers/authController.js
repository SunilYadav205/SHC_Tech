const User = require("../models/User");
const generateOTP = require("../utils/generateOTP");
const client = require("../config/twilio");
const jwt = require("jsonwebtoken");

// Send OTP
exports.sendOTP = async (req, res) => {
  const { phone } = req.body;

  let user = await User.findOne({ phone });

  const otp = generateOTP();
  const expiry = new Date(Date.now() + 2 * 60 * 1000); // 2 mins

  if (!user) {
    user = new User({ phone });
  }

  user.otp = otp;
  user.otpExpiry = expiry;
  await user.save();

  try {
    await client.messages.create({
      body: `Your OTP is ${otp}`,
      from: process.env.TWILIO_PHONE,
      to: phone
    });

    res.json({ msg: "OTP sent" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Verify OTP
exports.verifyOTP = async (req, res) => {
  const { phone, otp } = req.body;

  const user = await User.findOne({ phone });

  if (!user) return res.status(404).json({ msg: "User not found" });

  if (user.otp !== otp || user.otpExpiry < new Date()) {
    return res.status(400).json({ msg: "Invalid or expired OTP" });
  }

  user.isVerified = true;
  await user.save();

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);

  res.json({ msg: "Verified", token });
};