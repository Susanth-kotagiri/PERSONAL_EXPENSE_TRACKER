const express = require('express');
const { body } = require('express-validator');
const protect = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const controller = require('../controllers/authController');

const router = express.Router();

router.post('/register', controller.registerRules, validate, controller.register);
router.post('/login', controller.loginRules, validate, controller.login);
router.post('/logout', protect, controller.logout);
router.get('/me', protect, controller.me);
router.put('/profile', protect, controller.updateProfileRules, validate, controller.updateProfile);
router.put('/change-password', protect, controller.changePasswordRules, validate, controller.changePassword);
router.post('/forgot-password', controller.forgotPasswordRules, validate, controller.forgotPassword);
router.post('/reset-password', controller.resetPasswordRules, validate, controller.resetPassword);

module.exports = router;
