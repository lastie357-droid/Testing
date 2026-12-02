const mongoose = require('mongoose');

const tcpAddressSchema = new mongoose.Schema({
  label: {
    type: String,
    trim: true,
    required: true,
    maxlength: 80,
  },
  host: {
    type: String,
    trim: true,
    required: true,
    maxlength: 253,
  },
  port: {
    type: Number,
    required: true,
    min: 1,
    max: 65535,
  },
  active: {
    type: Boolean,
    default: false,
  },
}, {
  timestamps: true,
  collection: 'tcp_address',
});

tcpAddressSchema.index(
  { active: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);

module.exports = mongoose.model('TcpAddress', tcpAddressSchema);
