const mongoose = require('mongoose');
const { BRAND } = require('../data/hospitalData');

function requireLogin(req, res, next) {
  if (!req.session || !req.session.user) {
    if (req.path.startsWith('/api/') || req.baseUrl === '/api') {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const nextUrl = encodeURIComponent(req.originalUrl || '/');
    return res.redirect(`/login?next=${nextUrl}`);
  }
  return next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      if (req.baseUrl === '/api') {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      return res.redirect('/login');
    }

    if (req.session.user.role !== role) {
      if (req.baseUrl === '/api') {
        return res.status(403).json({ error: 'Forbidden: insufficient permissions.' });
      }
      return res.status(403).render('error', {
        title: 'Access Restricted',
        statusCode: 403,
        heading: 'You do not have permission to view this page',
        message: `This workspace is reserved for ${role} accounts. Switch to your assigned dashboard or sign in with the appropriate account.`,
        primaryCta: {
          label: req.session.user.role === 'doctor' ? 'Go to Doctor Dashboard' : 'Go to Patient Dashboard',
          href: req.session.user.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient'
        }
      });
    }
    return next();
  };
}

function attachLocals(req, res, next) {
  const sessionUser = req.session && req.session.user ? req.session.user : null;
  res.locals.user = sessionUser;
  res.locals.name = sessionUser ? sessionUser.fullName || sessionUser.username : null;
  res.locals.brand = BRAND;
  res.locals.currentPath = req.path || '/';
  res.locals.isDbConnected = mongoose.connection.readyState === 1;
  next();
}

module.exports = requireLogin;
module.exports.requireLogin = requireLogin;
module.exports.requireRole = requireRole;
module.exports.attachLocals = attachLocals;
