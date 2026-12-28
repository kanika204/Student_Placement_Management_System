const Notification = require('../models/Notification');
const User = require('../models/User');

async function notifyUser({ userId, title, message, type = 'system', relatedId = null }) {
  if (!userId || !title || !message) return null;
  return Notification.create({
    userId,
    title,
    message,
    type,
    relatedId,
  });
}

async function notifyAllActiveStudents({ title, message, type = 'drive', relatedId = null }) {
  const activeStudents = await User.find({ role: 'student', isActive: true }).select('_id');
  if (activeStudents.length === 0) return [];

  const docs = activeStudents.map((u) => ({
    userId: u._id,
    title,
    message,
    type,
    relatedId,
    isRead: false,
  }));

  return Notification.insertMany(docs);
}

module.exports = {
  notifyUser,
  notifyAllActiveStudents,
};
