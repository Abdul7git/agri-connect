const MESSAGES = {
  OTP_SENT: {
    en: 'OTP sent to your mobile number.',
    te: 'మీ మొబైల్ నంబర్‌కు OTP పంపబడింది.',
  },
  OTP_INVALID: {
    en: 'Invalid or expired OTP. Please try again.',
    te: 'OTP తప్పుగా ఉంది లేదా గడువు ముగిసింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
  },
  OTP_TOO_MANY_ATTEMPTS: {
    en: 'Too many wrong OTP attempts. Please request a new OTP.',
    te: 'చాలాసార్లు తప్పు OTP నమోదు చేశారు. దయచేసి కొత్త OTP పొందండి.',
  },
  UNAUTHORIZED: {
    en: 'Please login to continue.',
    te: 'దయచేసి కొనసాగడానికి లాగిన్ అవ్వండి.',
  },
  FORBIDDEN: {
    en: 'You do not have permission for this action.',
    te: 'ఈ చర్యకు మీకు అనుమతి లేదు.',
  },
  VALIDATION_ERROR: {
    en: 'Please check the entered details and try again.',
    te: 'దయచేసి మీరు నమోదు చేసిన వివరాలను సరిచూసి మళ్లీ ప్రయత్నించండి.',
  },
  NOT_FOUND: {
    en: 'Requested record was not found.',
    te: 'మీరు కోరిన వివరాలు కనుగొనబడలేదు.',
  },
  LISTING_CREATED: {
    en: 'Your crop listing is published successfully!',
    te: 'మీ పంట వివరాలు విజయవంతంగా నమోదు చేయబడ్డాయి!',
  },
  LISTING_DRAFT_SAVED: {
    en: 'Draft saved! You can finish and publish anytime.',
    te: 'డ్రాఫ్ట్ సేవ్ చేయబడింది! మీరు ఎప్పుడైనా పూర్తి చేసి ప్రచురించవచ్చు.',
  },
  ENQUIRY_SENT: {
    en: 'Your enquiry has been sent directly to the farmer.',
    te: 'మీ విచారణ నేరుగా రైతుకు పంపబడింది.',
  },
  REQUIREMENT_POSTED: {
    en: 'Purchase requirement published. Matching farmers have been notified.',
    te: 'కొనుగోలు అవసరం నమోదు చేయబడింది. సరిపోయే రైతులకు తెలియజేయబడింది.',
  },
  SERVER_ERROR: {
    en: 'Something went wrong. Please try again shortly.',
    te: 'ఏదో పొరపాటు జరిగింది. దయచేసి కాసేపటి తర్వాత ప్రయత్నించండి.',
  },
};

function getMsg(key, lang = 'te') {
  const entry = MESSAGES[key];
  if (!entry) return key;
  return {
    en: entry.en,
    te: entry.te,
    message: lang === 'en' ? entry.en : entry.te,
  };
}

module.exports = { MESSAGES, getMsg };
