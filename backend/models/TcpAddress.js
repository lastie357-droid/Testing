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
  singleton: {
    type: Boolean,
    default: true,
  },
  active: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  collection: 'tcp_address',
});

tcpAddressSchema.index(
  { active: 1 },
  { unique: true, partialFilterExpression: { active: true } },
);
tcpAddressSchema.index(
  { singleton: 1 },
  { unique: true, sparse: true },
);

module.exports = mongoose.model('TcpAddress', tcpAddressSchema);
