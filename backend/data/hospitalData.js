const BRAND = {
  name: 'PulseCare',
  fullName: 'PulseCare Hospitals',
  tagline: '24/7 Emergency & Multispecialty Care',
  emergencyNumber: '1066',
  helplineDisplay: '1066',
  ambulanceEta: '12 min avg',
  email: 'care@pulsecare.health',
  year: new Date().getFullYear()
};

const specialties = [
  {
    id: 'emergency-trauma',
    name: 'Emergency & Trauma',
    shortDesc: 'Level-1 trauma bay, rapid triage, resuscitation, and critical ambulance stabilization 24/7.',
    erReady: true,
    avgWait: 'Immediate',
    icon: 'emergency'
  },
  {
    id: 'cardiology',
    name: 'Cardiology',
    shortDesc: 'Chest pain unit, primary angioplasty, cardiac ICU, and arrhythmia management.',
    erReady: true,
    avgWait: '< 5 min ER',
    icon: 'heart'
  },
  {
    id: 'neurology',
    name: 'Neurology & Stroke',
    shortDesc: 'Code-Stroke rapid thrombolysis, neuro-imaging, epilepsy, and acute neuro care.',
    erReady: true,
    avgWait: '< 8 min ER',
    icon: 'brain'
  },
  {
    id: 'orthopedics',
    name: 'Orthopedics & Spine',
    shortDesc: 'Fracture clinic, polytrauma reconstruction, joint care, and sports injury surgery.',
    erReady: true,
    avgWait: '15 min',
    icon: 'bone'
  },
  {
    id: 'pulmonology',
    name: 'Pulmonology',
    shortDesc: 'Acute respiratory distress, ventilator ICU, asthma crisis care, and sleep medicine.',
    erReady: true,
    avgWait: '10 min',
    icon: 'lungs'
  },
  {
    id: 'pediatrics',
    name: 'Pediatrics & NICU',
    shortDesc: 'Pediatric emergency bay, neonatal intensive care, fever clinic, and immunizations.',
    erReady: true,
    avgWait: '12 min',
    icon: 'child'
  },
  {
    id: 'general-medicine',
    name: 'General Medicine',
    shortDesc: 'Acute infections, metabolic emergencies, hypertension, and comprehensive diagnostics.',
    erReady: true,
    avgWait: '15 min',
    icon: 'stethoscope'
  },
  {
    id: 'gastroenterology',
    name: 'Gastroenterology',
    shortDesc: 'Acute GI bleed management, diagnostic endoscopy, liver care, and abdominal surgery.',
    erReady: false,
    avgWait: '20 min',
    icon: 'activity'
  }
];

const doctors = [
  {
    id: 'dr-meera-nair',
    name: 'Dr. Meera Nair',
    specialty: 'Emergency & Trauma',
    qualification: 'MBBS, MD (Emergency Medicine), MRCEM',
    experience: '16 yrs',
    hospital: 'PulseCare Central Flagship',
    emergencyOnCall: true,
    nextSlot: 'Available Now',
    rating: '4.9',
    fee: '$95',
    initials: 'MN',
    accent: 'crimson'
  },
  {
    id: 'dr-arjun-kapoor',
    name: 'Dr. Arjun Kapoor',
    specialty: 'Cardiology',
    qualification: 'MD, DM (Interventional Cardiology)',
    experience: '19 yrs',
    hospital: 'PulseCare West Heart & Neuro',
    emergencyOnCall: true,
    nextSlot: 'Today, 5:30 PM',
    rating: '4.9',
    fee: '$120',
    initials: 'AK',
    accent: 'navy'
  },
  {
    id: 'dr-kavita-deshmukh',
    name: 'Dr. Kavita Deshmukh',
    specialty: 'Neurology & Stroke',
    qualification: 'MD, DM (Neurology), Stroke Fellowship',
    experience: '14 yrs',
    hospital: 'PulseCare West Heart & Neuro',
    emergencyOnCall: true,
    nextSlot: 'Today, 6:15 PM',
    rating: '4.8',
    fee: '$115',
    initials: 'KD',
    accent: 'teal'
  },
  {
    id: 'dr-rohan-malhotra',
    name: 'Dr. Rohan Malhotra',
    specialty: 'Orthopedics & Spine',
    qualification: 'MS (Ortho), Trauma Reconstruction Fellow',
    experience: '12 yrs',
    hospital: 'PulseCare North Trauma Hub',
    emergencyOnCall: true,
    nextSlot: 'Tomorrow, 10:00 AM',
    rating: '4.8',
    fee: '$100',
    initials: 'RM',
    accent: 'navy'
  },
  {
    id: 'dr-priya-sharma',
    name: 'Dr. Priya Sharma',
    specialty: 'Pulmonology',
    qualification: 'MD (Pulmonary Medicine), FCCP',
    experience: '11 yrs',
    hospital: 'PulseCare Central Flagship',
    emergencyOnCall: true,
    nextSlot: 'Today, 4:45 PM',
    rating: '4.9',
    fee: '$90',
    initials: 'PS',
    accent: 'teal'
  },
  {
    id: 'dr-vikram-sethi',
    name: 'Dr. Vikram Sethi',
    specialty: 'Pediatrics & NICU',
    qualification: 'MD (Pediatrics), Fellowship Neonatology',
    experience: '15 yrs',
    hospital: 'PulseCare North Trauma Hub',
    emergencyOnCall: true,
    nextSlot: 'Today, 7:00 PM',
    rating: '4.9',
    fee: '$85',
    initials: 'VS',
    accent: 'emerald'
  },
  {
    id: 'dr-ananya-bose',
    name: 'Dr. Ananya Bose',
    specialty: 'General Medicine',
    qualification: 'MBBS, MD (Internal Medicine)',
    experience: '10 yrs',
    hospital: 'PulseCare Central Flagship',
    emergencyOnCall: false,
    nextSlot: 'Today, 3:30 PM',
    rating: '4.7',
    fee: '$70',
    initials: 'AB',
    accent: 'slate'
  },
  {
    id: 'dr-siddharth-rao',
    name: 'Dr. Siddharth Rao',
    specialty: 'Gastroenterology',
    qualification: 'MD, DM (Gastroenterology)',
    experience: '13 yrs',
    hospital: 'PulseCare Central Flagship',
    emergencyOnCall: false,
    nextSlot: 'Tomorrow, 11:30 AM',
    rating: '4.8',
    fee: '$105',
    initials: 'SR',
    accent: 'navy'
  }
];

const centers = [
  {
    id: 'central',
    name: 'PulseCare Central Flagship',
    badge: 'Level-1 Trauma Center',
    address: '42 Healthcare Avenue, Central District',
    phone: '+1 (800) 555-0199',
    erBedsAvailable: 14,
    icuBedsAvailable: 6,
    ambulanceUnits: 8,
    hours: '24/7 Emergency & Diagnostics'
  },
  {
    id: 'north',
    name: 'PulseCare North Trauma Hub',
    badge: 'Pediatric & Ortho ER',
    address: '118 Ring Road North, Tech Corridor',
    phone: '+1 (800) 555-0142',
    erBedsAvailable: 9,
    icuBedsAvailable: 4,
    ambulanceUnits: 6,
    hours: '24/7 Emergency & Surgery'
  },
  {
    id: 'west',
    name: 'PulseCare West Heart & Neuro',
    badge: 'Cardiac & Stroke Ready',
    address: '75 Meridian Boulevard, West Park',
    phone: '+1 (800) 555-0174',
    erBedsAvailable: 11,
    icuBedsAvailable: 5,
    ambulanceUnits: 5,
    hours: '24/7 Cath Lab & Code Stroke'
  }
];

const emergencySymptoms = [
  {
    label: 'Chest pain or pressure',
    department: 'Cardiology',
    urgency: 'emergency',
    action: 'Call 1066 or dispatch ACLS ambulance immediately'
  },
  {
    label: 'Sudden weakness / slurred speech',
    department: 'Neurology & Stroke',
    urgency: 'emergency',
    action: 'Code-Stroke window — do not delay emergency arrival'
  },
  {
    label: 'Difficulty breathing',
    department: 'Pulmonology',
    urgency: 'emergency',
    action: 'Immediate oxygen & respiratory triage required'
  },
  {
    label: 'Severe injury or bleeding',
    department: 'Emergency & Trauma',
    urgency: 'emergency',
    action: 'Apply direct pressure and request trauma ambulance'
  },
  {
    label: 'High fever in child',
    department: 'Pediatrics & NICU',
    urgency: 'urgent',
    action: 'Urgent pediatric evaluation recommended'
  },
  {
    label: 'Severe abdominal pain',
    department: 'Gastroenterology',
    urgency: 'urgent',
    action: 'Book priority ER or specialist evaluation'
  }
];

const stats = [
  { value: '25+', label: 'Years of Clinical Care' },
  { value: '180+', label: 'Board-Certified Specialists' },
  { value: '12 min', label: 'Avg Ambulance Dispatch' },
  { value: '150K+', label: 'Emergency Lives Assisted' }
];

module.exports = {
  BRAND,
  specialties,
  doctors,
  centers,
  emergencySymptoms,
  stats
};
