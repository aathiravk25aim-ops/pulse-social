const { Schema, model } = require('mongoose');

// Collection 1 of 2: users
const userSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, minlength: 3, maxlength: 20 },
    usernameLower: { type: String, required: true, unique: true }, // case-insensitive uniqueness
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // bcrypt hash, never plain text
    bio: { type: String, default: '', maxlength: 160 },
    saved: [{ type: Schema.Types.ObjectId }], // bookmarked post ids
  },
  { timestamps: true }
);

module.exports = model('User', userSchema);
