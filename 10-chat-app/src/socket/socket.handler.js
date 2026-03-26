const jwt = require('jsonwebtoken');
const Message = require('../models/message.model');
const Room = require('../models/room.model');
const User = require('../models/user.model');

// Track online users: { socketId → { userId, name, rooms[] } }
const onlineUsers = new Map();

const initSocket = (io) => {
  // ── Auth middleware for Socket.io ──────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET);
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    const user = await User.findById(userId).select('name email');
    if (!user) return socket.disconnect();

    console.log(`🟢 ${user.name} connected (${socket.id})`);
    onlineUsers.set(socket.id, { userId, name: user.name, rooms: [] });

    // Broadcast updated online count
    io.emit('online_count', onlineUsers.size);

    // ── Join Room ──────────────────────────────────────────────
    socket.on('join_room', async ({ roomId }) => {
      try {
        const room = await Room.findById(roomId);
        if (!room) return socket.emit('error', { message: 'Room not found' });

        socket.join(roomId);
        const userData = onlineUsers.get(socket.id);
        if (userData) userData.rooms.push(roomId);

        // Add member if not already in room
        if (!room.members.includes(userId)) {
          room.members.push(userId);
          await room.save();
        }

        // Notify room of join
        socket.to(roomId).emit('user_joined', { user: { id: userId, name: user.name }, roomId });

        // Send last 50 messages to joining user
        const history = await Message.find({ room: roomId })
          .sort({ createdAt: -1 })
          .limit(50)
          .populate('sender', 'name')
          .lean();
        socket.emit('message_history', history.reverse());

        socket.emit('joined_room', { roomId, roomName: room.name });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ── Leave Room ─────────────────────────────────────────────
    socket.on('leave_room', ({ roomId }) => {
      socket.leave(roomId);
      socket.to(roomId).emit('user_left', { user: { id: userId, name: user.name }, roomId });
    });

    // ── Send Message ───────────────────────────────────────────
    socket.on('send_message', async ({ roomId, text }) => {
      try {
        if (!text?.trim()) return;

        const message = await Message.create({
          room: roomId,
          sender: userId,
          text: text.trim(),
        });

        const populated = await message.populate('sender', 'name');

        // Broadcast to all in room
        io.to(roomId).emit('new_message', {
          _id: populated._id,
          room: roomId,
          sender: populated.sender,
          text: populated.text,
          createdAt: populated.createdAt,
        });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    // ── Typing indicators ──────────────────────────────────────
    socket.on('typing_start', ({ roomId }) => {
      socket.to(roomId).emit('user_typing', { user: { id: userId, name: user.name }, roomId });
    });

    socket.on('typing_stop', ({ roomId }) => {
      socket.to(roomId).emit('user_stopped_typing', { userId, roomId });
    });

    // ── Disconnect ─────────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`🔴 ${user.name} disconnected`);
      onlineUsers.delete(socket.id);
      io.emit('online_count', onlineUsers.size);
    });
  });
};

module.exports = { initSocket, onlineUsers };
