const crypto = require('crypto');
const { body } = require('express-validator');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

const publicUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  currency: user.currency,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});

exports.registerRules = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('currency').optional().isLength({ min: 3, max: 3 }).isAlphanumeric()
];

exports.register = async (req, res) => {
  const { name, email, password, currency } = req.body;
  if (await User.findOne({ email: email.toLowerCase() })) {
    return res.status(409).json({ success: false, message: 'Email already registered' });
  }
  const user = await User.create({ name, email, password, currency });
  res.status(201).json({ success: true, token: generateToken(user._id), user: publicUser(user) });
};

exports.loginRules = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty()
];

exports.login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password' });
  }
  res.json({ success: true, token: generateToken(user._id), user: publicUser(user) });
};

exports.logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
};

exports.me = async (req, res) => res.json({ success: true, user: publicUser(req.user) });

exports.updateProfileRules = [
  body('name').optional().trim().notEmpty().isLength({ max: 100 }),
  body('currency').optional().isLength({ min: 3, max: 3 }).isAlphanumeric()
];

exports.updateProfile = async (req, res) => {
  if (req.body.name !== undefined) req.user.name = req.body.name;
  if (req.body.currency !== undefined) req.user.currency = req.body.currency.toUpperCase();
  await req.user.save();
  res.json({ success: true, user: publicUser(req.user) });
};

exports.changePasswordRules = [
  body('currentPassword').notEmpty(),
  body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
];

exports.changePassword = async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    return res.status(401).json({ success: false, message: 'Current password is incorrect' });
  }
  user.password = req.body.newPassword;
  await user.save();
  res.json({ success: true, message: 'Password changed successfully' });
};

exports.forgotPasswordRules = [body('email').isEmail().normalizeEmail()];

exports.forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (!user) return res.json({ success: true, message: 'If the account exists, reset instructions are available' });
  const rawToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });
  const response = {
    success: true,
    message: 'If the account exists, reset instructions are available'
  };
  if (process.env.NODE_ENV !== 'production') {
    response.resetToken = rawToken;
    response.expiresInMinutes = 15;
  }
  res.json(response);
};

exports.resetPasswordRules = [
  body('token').notEmpty(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
];

exports.resetPassword = async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() }
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) return res.status(400).json({ success: false, message: 'Reset token is invalid or expired' });
  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Password reset successfully', token: generateToken(user._id) });
};
