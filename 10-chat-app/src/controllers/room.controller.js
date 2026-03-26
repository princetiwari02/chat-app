const Room = require('../models/room.model');
const Message = require('../models/message.model');

// GET /api/rooms
exports.getRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ isPrivate: false })
      .populate('createdBy', 'name')
      .select('-members')
      .sort({ createdAt: -1 });
    res.json(rooms);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// POST /api/rooms
exports.createRoom = async (req, res) => {
  try {
    const { name, description, isPrivate } = req.body;
    if (await Room.findOne({ name }))
      return res.status(409).json({ message: 'Room name already taken' });
    const room = await Room.create({
      name, description, isPrivate,
      createdBy: req.user.id,
      members: [req.user.id],
    });
    res.status(201).json(room);
  } catch (err) { res.status(400).json({ message: err.message }); }
};

// GET /api/rooms/:id/messages
exports.getMessages = async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const messages = await Message.find({ room: req.params.id })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate('sender', 'name');
    res.json(messages.reverse());
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// DELETE /api/rooms/:id
exports.deleteRoom = async (req, res) => {
  try {
    const room = await Room.findOne({ _id: req.params.id, createdBy: req.user.id });
    if (!room) return res.status(404).json({ message: 'Room not found or not authorized' });
    await room.deleteOne();
    await Message.deleteMany({ room: req.params.id });
    res.json({ message: 'Room deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
