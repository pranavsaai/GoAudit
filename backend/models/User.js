const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, required: true, enum: ['client', 'auditor', 'contractor'] },
  lastLogin: { type: Date, default: null },
  isActive: { type: Boolean, default: true } // Changed default to true for new users
}, {
  timestamps: true,
  indexes: [{ key: { role: 1, isActive: 1 } }] // Index for faster queries
});

userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

userSchema.methods.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);