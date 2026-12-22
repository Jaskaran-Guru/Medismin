const { BRAND } = require('../data/hospitalData');

module.exports = (err, req, res, _next) => {
  const statusCode = err.statusCode || err.status || 500;
  console.error(`[Error ${statusCode}] ${req.method} ${req.originalUrl}:`, err.message);

  if (req.originalUrl.startsWith('/api/') || req.xhr || (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html'))) {
    return res.status(statusCode).json({
      error: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message
    });
  }

  return res.status(statusCode).render('error', {
    title: `${statusCode} Error`,
    statusCode,
    heading: statusCode === 404 ? 'Page not found' : 'Something went wrong',
    message:
      statusCode >= 500
        ? `We encountered a temporary issue loading this page. For urgent medical assistance, call ${BRAND.helplineDisplay} immediately.`
        : err.message,
    primaryCta: { label: 'Return Home', href: '/' }
  });
};
