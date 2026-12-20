const { Schema, model } = require('mongoose');

// Collection 2 of 2: posts. Likes and comments are embedded so only two collections are needed.
const postSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    text: { type: String, default: '', maxlength: 1000 },
    image: { type: String, default: '' }, // base64 data URL - keeps hosting simple (no file storage needed)
    likes: [
      {
        _id: false,
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        username: { type: String, required: true },
        at: { type: Date, default: Date.now },
      },
    ],
    comments: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        username: { type: String, required: true },
        text: { type: String, required: true, maxlength: 300 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = model('Post', postSchema);
