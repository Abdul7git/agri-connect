const { getMsg } = require('../utils/i18n');

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const lang = req.user?.preferred_language || (req.headers['accept-language'] === 'en' ? 'en' : 'te');
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        error: true,
        ...getMsg('VALIDATION_ERROR', lang),
        details,
      });
    }
    req.validatedBody = result.data;
    next();
  };
}

module.exports = { validateBody };
