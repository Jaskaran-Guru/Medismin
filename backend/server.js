const express = require('express');
const path = require('path');
const crypto = require('crypto');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');

const apiRoutes = require('./routes/apiRoutes');
const appointmentRoutes = require('./routes/appointment');
const errorHandler = require('./middlewares/ErrorHandler');
const loggerMiddleware = require('./middlewares/Logger');
const { requireLogin, requireRole, attachLocals } = require('./middlewares/auth');

const User = require('./models/user');
const Appointment = require('./models/Appointment');
const EmergencyRequest = require('./models/EmergencyRequest');
const {
  BRAND,
  specialties,
  doctors,
  centers,
  emergencySymptoms,
  stats
} = require('./data/hospitalData');

const app = express();
const BASE_PORT = parseInt(process.env.PORT, 10) || 3000;
const EXPLICIT_PORT = Boolean(process.env.PORT);
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/medismin';
const SESSION_SECRET = process.env.SESSION_SECRET || 'pulsecare-dev-session-secret-change-in-prod';

// Security & Observability Middleware (mounted BEFORE routes)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", 'https://fonts.googleapis.com'],
        styleSrcAttr: ["'unsafe-inline'"],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https://images.unsplash.com'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: null
      }
    },
    crossOriginEmbedderPolicy: false
  })
);
app.use(cors({ origin: true, credentials: true }));
app.use(morgan('tiny'));
app.use(loggerMiddleware);

// Request Parsing
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Static Assets (served from frontend/public)
app.use(express.static(path.join(FRONTEND_DIR, 'public')));
app.use(express.static(path.join(FRONTEND_DIR, 'public', 'images')));

// View Engine (served from frontend/views)
app.set('view engine', 'ejs');
app.set('views', path.join(FRONTEND_DIR, 'views'));

// Database Connection (Mongoose 8 clean options)
mongoose
  .connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log(`Connected to MongoDB (${MONGODB_URI})`))
  .catch((err) => {
    console.warn('MongoDB connection warning:', err.message);
    console.warn('Start MongoDB locally or set MONGODB_URI to enable full persistence.');
  });

// Session Middleware
app.use(
  session({
    name: 'pulsecare.sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000
    },
    store: MongoStore.create({
      mongoUrl: MONGODB_URI,
      collectionName: 'sessions',
      ttl: 7 * 24 * 60 * 60
    })
  })
);

// Shared EJS Locals
app.use(attachLocals);

// Helpers
function safeNextRedirect(nextUrl, fallback) {
  if (typeof nextUrl === 'string' && nextUrl.startsWith('/') && !nextUrl.startsWith('//')) {
    return nextUrl;
  }
  return fallback;
}

function getUrgencyRank(urgency) {
  if (urgency === 'emergency') return 0;
  if (urgency === 'urgent') return 1;
  return 2;
}

function isDbReady() {
  return mongoose.connection.readyState === 1;
}

// ---------- Public Pages ----------
app.get('/', (req, res) => {
  res.render('index', {
    title: `${BRAND.name} — ${BRAND.tagline}`,
    specialties,
    doctors,
    centers,
    emergencySymptoms,
    stats
  });
});

app.get('/aboutus', (req, res) => {
  res.render('aboutus', {
    title: `About Us — ${BRAND.name}`,
    specialties,
    centers,
    doctors: doctors.slice(0, 4),
    stats
  });
});

// ---------- Authentication ----------
app.get('/login', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect(req.session.user.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient');
  }
  return res.render('login', {
    title: `Sign In — ${BRAND.name}`,
    error: null,
    username: '',
    next: typeof req.query.next === 'string' ? req.query.next : '',
    message: req.query.loggedOut ? 'You have been signed out safely.' : null
  });
});

app.post('/login', async (req, res) => {
  const { username = '', password = '', next = '' } = req.body;
  const trimmedUsername = username.trim();

  if (!trimmedUsername || !password) {
    return res.status(400).render('login', {
      title: `Sign In — ${BRAND.name}`,
      error: 'Please enter both your username and password.',
      username: trimmedUsername,
      next,
      message: null
    });
  }

  try {
    const user = await User.findOne({ username: trimmedUsername });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).render('login', {
        title: `Sign In — ${BRAND.name}`,
        error: 'Invalid username or password. Please check your credentials and try again.',
        username: trimmedUsername,
        next,
        message: null
      });
    }

    req.session.user = user.toSafeObject();
    const defaultRedirect = user.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient';
    return res.redirect(safeNextRedirect(next, defaultRedirect));
  } catch (err) {
    console.error('Login error:', err.message);
    return res.status(500).render('login', {
      title: `Sign In — ${BRAND.name}`,
      error: 'Unable to sign in right now. Please verify database connectivity and try again.',
      username: trimmedUsername,
      next,
      message: null
    });
  }
});

app.get('/signup', (req, res) => {
  if (req.session && req.session.user) {
    return res.redirect(req.session.user.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient');
  }
  return res.render('signup', {
    title: `Create Account — ${BRAND.name}`,
    error: null,
    values: { username: '', fullName: '', email: '', phone: '', role: 'patient', specialty: '' },
    specialties
  });
});

app.post('/signup', async (req, res) => {
  const {
    username = '',
    fullName = '',
    email = '',
    password = '',
    phone = '',
    role = 'patient',
    specialty = ''
  } = req.body;

  const values = {
    username: username.trim(),
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    role: role === 'doctor' ? 'doctor' : 'patient',
    specialty: specialty.trim()
  };

  if (!values.username || !values.email || !password || !role) {
    return res.status(400).render('signup', {
      title: `Create Account — ${BRAND.name}`,
      error: 'Please fill in all required fields.',
      values,
      specialties
    });
  }

  if (password.length < 4) {
    return res.status(400).render('signup', {
      title: `Create Account — ${BRAND.name}`,
      error: 'Password must be at least 4 characters long.',
      values,
      specialties
    });
  }

  if (!['doctor', 'patient'].includes(role)) {
    return res.status(400).render('signup', {
      title: `Create Account — ${BRAND.name}`,
      error: 'Please choose a valid account role (Patient or Doctor).',
      values,
      specialties
    });
  }

  try {
    const existingUser = await User.findOne({ username: values.username });
    if (existingUser) {
      return res.status(400).render('signup', {
        title: `Create Account — ${BRAND.name}`,
        error: 'That username is already taken. Please choose another username.',
        values,
        specialties
      });
    }

    const newUser = new User({
      username: values.username,
      fullName: values.fullName || values.username,
      email: values.email,
      password,
      role: values.role,
      phone: values.phone,
      specialty: values.role === 'doctor' ? values.specialty : ''
    });

    await newUser.save();
    req.session.user = newUser.toSafeObject();

    return res.redirect(values.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient');
  } catch (err) {
    console.error('Signup error:', err.message);
    return res.status(500).render('signup', {
      title: `Create Account — ${BRAND.name}`,
      error: 'Unable to create your account right now. Please try again shortly.',
      values,
      specialties
    });
  }
});

function handleLogout(req, res) {
  if (!req.session) return res.redirect('/login?loggedOut=1');
  req.session.destroy(() => {
    res.clearCookie('pulsecare.sid');
    return res.redirect('/login?loggedOut=1');
  });
}

app.post('/logout', handleLogout);
app.get('/logout', handleLogout);

// ---------- Patient Dashboard ----------
async function renderPatientDashboard(req, res, next) {
  try {
    const user = req.session.user;
    let appointments = [];
    let emergencyRequests = [];

    if (isDbReady()) {
      appointments = await Appointment.find({
        $or: [
          { patient: user._id },
          { patientName: user.username },
          { patientName: user.fullName }
        ]
      })
        .sort({ appointmentDate: 1 })
        .lean();

      emergencyRequests = await EmergencyRequest.find({
        $or: [{ requestedBy: user._id }, { patientName: user.fullName || user.username }]
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean();
    }

    const upcoming = appointments.filter((a) => a.status !== 'cancelled' && a.status !== 'completed');
    const emergencyCount = appointments.filter((a) => a.urgency === 'emergency' && a.status !== 'cancelled').length;
    const completedCount = appointments.filter((a) => a.status === 'completed').length;

    return res.render('dashbordpatient', {
      title: `Patient Portal — ${BRAND.name}`,
      appointments,
      emergencyRequests,
      stats: {
        total: appointments.length,
        upcoming: upcoming.length,
        emergency: emergencyCount,
        completed: completedCount
      },
      doctors: doctors.slice(0, 4),
      specialties,
      booked: req.query.booked === '1',
      cancelled: req.query.cancelled === '1'
    });
  } catch (err) {
    return next(err);
  }
}

app.get('/dashbordpatient', requireLogin, requireRole('patient'), renderPatientDashboard);
app.get('/dashboard/patient', requireLogin, requireRole('patient'), renderPatientDashboard);

// ---------- Doctor Dashboard ----------
async function renderDoctorDashboard(req, res, next) {
  try {
    let appointments = [];
    let emergencyRequests = [];
    let totalPatients = 0;

    if (isDbReady()) {
      appointments = await Appointment.find({}).sort({ appointmentDate: 1 }).lean();
      appointments.sort((a, b) => {
        const diff = getUrgencyRank(a.urgency) - getUrgencyRank(b.urgency);
        if (diff !== 0) return diff;
        return new Date(a.appointmentDate) - new Date(b.appointmentDate);
      });

      emergencyRequests = await EmergencyRequest.find({}).sort({ createdAt: -1 }).limit(10).lean();
      totalPatients = await User.countDocuments({ role: 'patient' });
    }

    const deptCountsMap = {};
    specialties.forEach((s) => {
      deptCountsMap[s.name] = 0;
    });
    appointments.forEach((a) => {
      const dept = a.department || 'General Medicine';
      deptCountsMap[dept] = (deptCountsMap[dept] || 0) + 1;
    });

    const deptBreakdown = Object.entries(deptCountsMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const activeCount = appointments.filter((a) => a.status !== 'cancelled' && a.status !== 'completed').length;
    const emergencyCount = appointments.filter((a) => a.urgency === 'emergency' && a.status !== 'cancelled').length;
    const urgentCount = appointments.filter((a) => a.urgency === 'urgent' && a.status !== 'cancelled').length;
    const routineCount = appointments.filter((a) => (!a.urgency || a.urgency === 'routine') && a.status !== 'cancelled').length;
    const completedCount = appointments.filter((a) => a.status === 'completed').length;

    return res.render('dashborddoctor', {
      title: `Doctor Command Center — ${BRAND.name}`,
      appointments,
      emergencyRequests,
      deptBreakdown,
      metrics: {
        totalPatients,
        totalAppointments: appointments.length,
        activeAppointments: activeCount,
        emergencyCases: emergencyCount,
        urgentCases: urgentCount,
        routineCases: routineCount,
        completedCases: completedCount,
        openDispatches: emergencyRequests.filter((e) => e.status !== 'resolved').length
      },
      centers,
      updated: req.query.updated === '1'
    });
  } catch (err) {
    return next(err);
  }
}

app.get('/dashborddoctor', requireLogin, requireRole('doctor'), renderDoctorDashboard);
app.get('/dashboard/doctor', requireLogin, requireRole('doctor'), renderDoctorDashboard);

// ---------- Appointment Booking ----------
app.get('/bookappointment', requireLogin, (req, res) => {
  res.render('bookappointment', {
    title: `Book Appointment — ${BRAND.name}`,
    doctors,
    specialties,
    preselectedDoctor: typeof req.query.doctor === 'string' ? req.query.doctor : '',
    preselectedDepartment: typeof req.query.department === 'string' ? req.query.department : '',
    preselectedUrgency: ['routine', 'urgent', 'emergency'].includes(req.query.urgency)
      ? req.query.urgency
      : 'routine',
    error: null
  });
});

async function handleCreateAppointment(req, res) {
  const {
    patientName = '',
    doctorName = '',
    doctor = '',
    department = 'General Medicine',
    appointmentDate = '',
    date = '',
    time = '',
    reason = '',
    urgency = 'routine',
    contactPhone = '',
    notes = ''
  } = req.body;

  const user = req.session.user;
  const resolvedPatient = (patientName || user.fullName || user.username).trim();
  const resolvedDoctor = (doctorName || doctor).trim();

  let parsedDate = null;
  if (appointmentDate) {
    parsedDate = new Date(appointmentDate);
  } else if (date) {
    parsedDate = new Date(`${date}T${time || '09:00'}`);
  }

  if (!resolvedPatient || !resolvedDoctor || !parsedDate || Number.isNaN(parsedDate.getTime()) || !reason.trim()) {
    return res.status(400).render('bookappointment', {
      title: `Book Appointment — ${BRAND.name}`,
      doctors,
      specialties,
      preselectedDoctor: resolvedDoctor,
      preselectedDepartment: department,
      preselectedUrgency: ['routine', 'urgent', 'emergency'].includes(urgency) ? urgency : 'routine',
      error: 'Please complete patient name, doctor, date/time, and reason for visit.'
    });
  }

  try {
    await Appointment.create({
      patient: user._id,
      patientName: resolvedPatient,
      doctorName: resolvedDoctor,
      department: department.trim() || 'General Medicine',
      appointmentDate: parsedDate,
      reason: reason.trim(),
      urgency: ['routine', 'urgent', 'emergency'].includes(urgency) ? urgency : 'routine',
      contactPhone: contactPhone.trim() || user.phone || '',
      notes: notes.trim()
    });

    if (user.role === 'doctor') {
      return res.redirect('/dashborddoctor?updated=1');
    }
    return res.redirect('/dashbordpatient?booked=1');
  } catch (err) {
    console.error('Error saving appointment:', err.message);
    return res.status(500).render('bookappointment', {
      title: `Book Appointment — ${BRAND.name}`,
      doctors,
      specialties,
      preselectedDoctor: resolvedDoctor,
      preselectedDepartment: department,
      preselectedUrgency: ['routine', 'urgent', 'emergency'].includes(urgency) ? urgency : 'routine',
      error: 'We could not save your appointment right now. Please try again.'
    });
  }
}

app.post('/bookappointment', requireLogin, handleCreateAppointment);
app.post('/book-appointment', requireLogin, handleCreateAppointment);

// Appointment status & cancel actions
app.post('/appointments/:id/status', requireLogin, requireRole('doctor'), async (req, res, next) => {
  const { status } = req.body;
  const allowed = ['scheduled', 'confirmed', 'in-progress', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).redirect('/dashborddoctor');
  }
  try {
    await Appointment.findByIdAndUpdate(req.params.id, { status });
    return res.redirect('/dashborddoctor?updated=1');
  } catch (err) {
    return next(err);
  }
});

app.post('/appointments/:id/cancel', requireLogin, async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.redirect(req.session.user.role === 'doctor' ? '/dashborddoctor' : '/dashbordpatient');

    const user = req.session.user;
    const isOwner =
      (appointment.patient && appointment.patient.toString() === user._id) ||
      appointment.patientName === user.username ||
      appointment.patientName === user.fullName;

    if (user.role === 'doctor' || isOwner) {
      appointment.status = 'cancelled';
      await appointment.save();
    }

    return res.redirect(user.role === 'doctor' ? '/dashborddoctor?updated=1' : '/dashbordpatient?cancelled=1');
  } catch (err) {
    return next(err);
  }
});

// Emergency Dispatch Request (form fallback endpoint)
app.post('/emergency/request', async (req, res) => {
  const { patientName = '', phone = '', location = '', emergencyType = '', severity = 'critical', symptoms = '' } =
    req.body;

  if (!patientName.trim() || !phone.trim() || !location.trim() || !emergencyType.trim()) {
    return res.status(400).json({
      error: 'Please enter patient name, contact phone, pickup location, and emergency type.'
    });
  }

  const referenceCode = `ER-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  try {
    const created = await EmergencyRequest.create({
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
      message: 'Ambulance dispatch request logged. Stay on the line if symptoms worsen.',
      request: {
        referenceCode: created.referenceCode,
        patientName: created.patientName,
        emergencyType: created.emergencyType,
        severity: created.severity,
        status: created.status,
        estimatedArrival: '10–14 minutes'
      }
    });
  } catch (err) {
    console.error('Emergency dispatch error:', err.message);
    return res.status(500).json({
      error: `Could not log request automatically. Call ${BRAND.helplineDisplay} right now.`
    });
  }
});

app.post('/emergency/:id/status', requireLogin, requireRole('doctor'), async (req, res, next) => {
  const { status } = req.body;
  const allowed = ['dispatched', 'en-route', 'arrived', 'resolved'];
  if (!allowed.includes(status)) return res.redirect('/dashborddoctor');
  try {
    await EmergencyRequest.findByIdAndUpdate(req.params.id, { status });
    return res.redirect('/dashborddoctor?updated=1');
  } catch (err) {
    return next(err);
  }
});

// Mounted Routers
app.use('/appointments', appointmentRoutes);
app.use('/api', apiRoutes);

// 404 Handler
app.use((req, res) => {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  return res.status(404).render('error', {
    title: `Page Not Found — ${BRAND.name}`,
    statusCode: 404,
    heading: 'We could not find that page',
    message: `The link you opened may have moved or no longer exists. For urgent medical care, call ${BRAND.helplineDisplay} anytime.`,
    primaryCta: { label: 'Back to Home', href: '/' }
  });
});

// Global Error Handler (MUST be last)
app.use(errorHandler);

function startServer(port, attemptsLeft = 10) {
  const server = app.listen(port, () => {
    console.log(`${BRAND.fullName} server running at http://localhost:${port}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && !EXPLICIT_PORT && attemptsLeft > 0) {
      console.warn(`Port ${port} is busy, trying http://localhost:${port + 1}...`);
      return startServer(port + 1, attemptsLeft - 1);
    }
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Set PORT to a free port or stop the process using port ${port}.`);
      process.exit(1);
    }
    console.error('Server error:', err.message);
    process.exit(1);
  });
}

startServer(BASE_PORT);
