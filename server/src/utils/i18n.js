const MESSAGES = {
  OTP_SENT: {
    en: 'OTP sent to your mobile number.',
    te: 'మీ మొబైల్ నంబర్‌కు OTP పంపబడింది.',
    hi: 'आपके मोबाइल नंबर पर OTP भेजा गया है।',
  },
  OTP_INVALID: {
    en: 'Invalid or expired OTP. Please try again.',
    te: 'OTP తప్పుగా ఉంది లేదా గడువు ముగిసింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    hi: 'OTP गलत है या समाप्त हो गया है। कृपया पुनः प्रयास करें।',
  },
  OTP_TOO_MANY_ATTEMPTS: {
    en: 'Too many wrong OTP attempts. Please request a new OTP.',
    te: 'చాలాసార్లు తప్పు OTP నమోదు చేశారు. దయచేసి కొత్త OTP పొందండి.',
    hi: 'बहुत अधिक गलत OTP प्रयास हुए हैं। कृपया नया OTP प्राप्त करें।',
  },
  UNAUTHORIZED: {
    en: 'Please login to continue.',
    te: 'దయచేసి కొనసాగడానికి లాగిన్ అవ్వండి.',
    hi: 'आगे बढ़ने के लिए कृपया लॉगिन करें।',
  },
  FORBIDDEN: {
    en: 'You do not have permission for this action.',
    te: 'ఈ చర్యకు మీకు అనుమతి లేదు.',
    hi: 'आपको इस कार्य की अनुमति नहीं है।',
  },
  VALIDATION_ERROR: {
    en: 'Please check the entered details and try again.',
    te: 'దయచేసి మీరు నమోదు చేసిన వివరాలను సరిచూసి మళ్లీ ప్రయత్నించండి.',
    hi: 'कृपया दर्ज किए गए विवरण जांचें और पुनः प्रयास करें।',
  },
  NOT_FOUND: {
    en: 'Requested record was not found.',
    te: 'మీరు కోరిన వివరాలు కనుగొనబడలేదు.',
    hi: 'अनुरोधित विवरण नहीं मिला।',
  },
  LISTING_CREATED: {
    en: 'Your crop listing is published successfully!',
    te: 'మీ పంట వివరాలు విజయవంతంగా నమోదు చేయబడ్డాయి!',
    hi: 'आपकी फसल सूची सफलतापूर्वक प्रकाशित हो गई है!',
  },
  LISTING_DRAFT_SAVED: {
    en: 'Draft saved! You can finish and publish anytime.',
    te: 'డ్రాఫ్ట్ సేవ్ చేయబడింది! మీరు ఎప్పుడైనా పూర్తి చేసి ప్రచురించవచ్చు.',
    hi: 'ड्राफ्ट सहेजा गया! आप इसे कभी भी पूरा करके प्रकाशित कर सकते हैं।',
  },
  ENQUIRY_SENT: {
    en: 'Your enquiry has been sent directly to the farmer.',
    te: 'మీ విచారణ నేరుగా రైతుకు పంపబడింది.',
    hi: 'आपकी पूछताछ सीधे किसान को भेज दी गई है।',
  },
  REQUIREMENT_POSTED: {
    en: 'Purchase requirement published. Matching farmers have been notified.',
    te: 'కొనుగోలు అవసరం నమోదు చేయబడింది. సరిపోయే రైతులకు తెలియజేయబడింది.',
    hi: 'खरीद आवश्यकता प्रकाशित हो गई है। उपयुक्त किसानों को सूचित कर दिया गया है।',
  },
  SERVER_ERROR: {
    en: 'Something went wrong. Please try again shortly.',
    te: 'ఏదో పొరపాటు జరిగింది. దయచేసి కాసేపటి తర్వాత ప్రయత్నించండి.',
    hi: 'कुछ गलत हो गया। कृपया थोड़ी देर बाद पुनः प्रयास करें।',
  },
};

function getMsg(key, lang = 'te') {
  const entry = MESSAGES[key];
  if (!entry) return key;
  const normalized = ['en', 'te', 'hi'].includes(lang) ? lang : 'te';
  return {
    en: entry.en,
    te: entry.te,
    hi: entry.hi,
    message: entry[normalized],
  };
}

module.exports = { MESSAGES, getMsg };
