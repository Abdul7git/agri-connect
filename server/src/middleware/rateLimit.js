const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const isTest = env.nodeEnv === 'test';
const noopLimiter = (_req, _res, next) => next();

const otpRequestLimiter = isTest
  ? noopLimiter
  : rateLimit({
      windowMs: 10 * 60 * 1000,
      max: 10,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        error: true,
        en: 'Too many OTP requests. Please wait 10 minutes before trying again.',
        te: 'చాలాసార్లు OTP అభ్యర్థించారు. దయచేసి 10 నిమిషాల తర్వాత మళ్లీ ప్రయత్నించండి.',
        message: 'చాలాసార్లు OTP అభ్యర్థించారు. దయచేసి 10 నిమిషాల తర్వాత మళ్లీ ప్రయత్నించండి.',
      },
    });

const otpVerifyLimiter = isTest
  ? noopLimiter
  : rateLimit({
      windowMs: 10 * 60 * 1000,
      max: 20,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        error: true,
        en: 'Too many verification attempts. Please try again later.',
        te: 'చాలాసార్లు ప్రయత్నించారు. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి.',
        message: 'చాలాసార్లు ప్రయత్నించారు. దయచేసి తర్వాత మళ్లీ ప్రయత్నించండి.',
      },
    });

const apiLimiter = isTest
  ? noopLimiter
  : rateLimit({
      windowMs: 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    });

module.exports = { otpRequestLimiter, otpVerifyLimiter, apiLimiter };
