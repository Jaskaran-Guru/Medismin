const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const { requireLogin } = require('../middlewares/auth');

router.post('/bookappointment', requireLogin, async (req, res) => {
  const {
    patientName,
    doctorName,
    doctor,
    department = 'General Medicine',
    appointmentDate,
    date,
    time,
    reason = 'General consultation',
    urgency = 'routine',
    contactPhone = ''
  } = req.body;

  const resolvedDoctor = (doctorName || doctor || '').trim();
  const resolvedPatient = (
    patientName ||
    (req.session.user && (req.session.user.fullName || req.session.user.username)) ||
    ''
  ).trim();

  let parsedDate = null;
  if (appointmentDate) {
    parsedDate = new Date(appointmentDate);
  } else if (date) {
    parsedDate = new Date(`${date}T${time || '09:00'}`);
  }

  if (!resolvedPatient || !resolvedDoctor || !parsedDate || Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: 'Patient name, doctor, and a valid date/time are required.' });
  }

  try {
    const saved = await Appointment.create({
      patient: req.session.user._id,
      patientName: resolvedPatient,
      doctorName: resolvedDoctor,
      department: department.trim() || 'General Medicine',
      appointmentDate: parsedDate,
      reason: reason.trim() || 'General consultation',
      urgency: ['routine', 'urgent', 'emergency'].includes(urgency) ? urgency : 'routine',
      contactPhone: contactPhone.trim()
    });

    if (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html')) {
      return res.status(201).json({ success: true, appointment: saved });
    }
    return res.redirect('/dashbordpatient?booked=1');
  } catch (err) {
    console.error('Appointment save error:', err);
    return res.status(500).json({ error: 'Error saving appointment.' });
  }
});

module.exports = router;
