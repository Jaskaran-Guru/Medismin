const express = require('express');
const crypto = require('crypto');
const mongoose = require('mongoose');
const router = express.Router();
const User = require('../models/user');
const Appointment = require('../models/Appointment');
const EmergencyRequest = require('../models/EmergencyRequest');
const { requireLogin } = require('../middlewares/auth');
const { doctors, specialties, centers } = require('../data/hospitalData');

function safeNextRedirect(nextUrl, fallback) {
  if (typeof nextUrl === 'string' && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
    return nextUrl;
  }
  return fallback;
}

// Health check
router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString()
  });
});

// Directory APIs
router.get('/doctors', (req, res) => {
  const { q = '', specialty = '', emergency = '' } = req.query;
  const query = q.trim().toLowerCase();
  const filtered = doctors.filter((doc) => {
    const matchesQ =
      !query ||
      doc.name.toLowerCase().includes(query) ||
      doc.specialty.toLowerCase().includes(query) ||
      doc.hospital.toLowerCase().includes(query);
    const matchesSpecialty =
      !specialty || specialty === 'all' || doc.specialty.toLowerCase() === specialty.toLowerCase();
    const matchesEmergency = emergency !== 'true' || doc.emergencyOnCall;
    return matchesQ && matchesSpecialty && matchesEmergency;
  });

  res.json({ count: filtered.length, doctors: filtered });
});

router.get('/specialties', (_req, res) => {
  res.json({ specialties, centers });
});

// Signup Route (API)
router.post('/signup', async (req, res) => {
  const { username, email, password, role = 'patient', fullName = '', phone = '', specialty = '' } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required.' });
  }
  if (!['patient', 'doctor'].includes(role)) {
    return res.status(400).json({ error: 'Role must be either "patient" or "doctor".' });
  }

  try {
    const existingUser = await User.findOne({ username: username.trim() });
    if (existingUser) {
      return res.status(400).json({ error: 'Username already exists. Please choose another.' });
    }

    const newUser = new User({
      username: username.trim(),
      fullName: fullName.trim() || username.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      phone: phone.trim(),
      specialty: specialty.trim()
    });

    await newUser.save();
    req.session.user = newUser.toSafeObject();

    const redirectTo = role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient';
    if (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html')) {
      return res.status(201).json({ user: req.session.user, redirectTo });
    }
    return res.redirect(safeNextRedirect(req.body.next, redirectTo));
  } catch (err) {
    console.error('API signup error:', err);
    return res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

// Login Route (API)
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const user = await User.findOne({ username: username.trim() });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    req.session.user = user.toSafeObject();
    const redirectTo = user.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient';

    if (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html')) {
      return res.json({ user: req.session.user, redirectTo });
    }
    return res.redirect(safeNextRedirect(req.body.next, redirectTo));
  } catch (err) {
    console.error('API login error:', err);
    return res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

// Authenticated Appointments API
router.get('/appointments', requireLogin, async (req, res) => {
  try {
    const user = req.session.user;
    const filter =
      user.role === 'doctor'
        ? {}
        : {
            $or: [{ patient: user._id }, { patientName: user.username }, { patientName: user.fullName }]
          };

    const appointments = await Appointment.find(filter).sort({ appointmentDate: 1 }).lean();
    return res.json({ count: appointments.length, appointments });
  } catch (err) {
    console.error('API appointments error:', err);
    return res.status(500).json({ error: 'Unable to fetch appointments.' });
  }
});

// Emergency / Ambulance Dispatch API
router.post('/emergency', async (req, res) => {
  const { patientName, phone, location, emergencyType, severity = 'critical', symptoms = '' } = req.body;

  if (!patientName || !phone || !location || !emergencyType) {
    return res.status(400).json({
      error: 'Please provide patient name, contact phone, pickup location, and emergency type.'
    });
  }

  const referenceCode = `ER-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  try {
    const requestDoc = await EmergencyRequest.create({
      referenceCode,
      patientName: patientName.trim(),
      phone: phone.trim(),
      location: location.trim(),
      emergencyType: emergencyType.trim(),
      severity: ['critical', 'urgent', 'moderate'].includes(severity) ? severity : 'critical',
      symptoms: symptoms.trim(),
      requestedBy: req.session && req.session.user ? req.session.user._id : null
    });

    return res.status(201).json({
      success: true,
      message: 'Emergency dispatch logged. Our rapid response team is being notified.',
      request: {
        referenceCode: requestDoc.referenceCode,
        patientName: requestDoc.patientName,
        emergencyType: requestDoc.emergencyType,
        severity: requestDoc.severity,
        status: requestDoc.status,
        estimatedArrival: '10–14 minutes'
      }
    });
  } catch (err) {
    console.error('Emergency request error:', err);
    return res.status(500).json({
      error: 'Unable to save request automatically. Please call 1066 immediately.'
    });
  }
});

module.exports = router;
