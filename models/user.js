const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const BCRYPT_HASH_RE = /^\$2[aby]\$\d{2}\$/;

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 60
    },
    fullName: {
      type: String,
      trim: true,
      default: ''
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    password: {
      type: String,
      required: true,
      minlength: 4
    },
    role: {
      type: String,
      enum: ['patient', 'doctor'],
      default: 'patient',
      required: true
    },
    phone: {
      type: String,
      trim: true,
      default: ''
    },
    specialty: {
      type: String,
      trim: true,
      default: ''
    }
  },
  {
    timestamps: true
  }
);

userSchema.pre('save', async function (next) {
  try {
    if (!this.isModified('password') || BCRYPT_HASH_RE.test(this.password)) {
      return next();
    }
    this.password = await bcrypt.hash(this.password, 10);
    return next();
  } catch (err) {
    return next(err);
  }
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!candidatePassword || !this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toSafeObject = function () {
  return {
    _id: this._id.toString(),
    username: this.username,
    fullName: this.fullName || this.username,
    email: this.email,
    role: this.role,
    phone: this.phone || '',
    specialty: this.specialty || ''
  };
};

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
