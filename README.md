# 💬 Real-Time Chat App

A full-featured real-time chat backend with Socket.io, room management, message history, typing indicators, and JWT auth.

## ✨ Features
- Real-time messaging with Socket.io
- Room-based chat (public & private rooms)
- JWT authentication for WebSocket connections
- Typing indicators (`typing_start` / `typing_stop`)
- Message history (last 50 messages on join, paginated REST endpoint)
- Online users count
- `user_joined` / `user_left` events
- Member tracking per room
- Persistent messages in MongoDB
- REST API for room management

## 🛠 Tech Stack
- Node.js, Express.js, Socket.io, MongoDB + Mongoose, JWT, CORS

## 📁 Project Structure
```
10-chat-app/
├── src/
│   ├── controllers/room.controller.js
│   ├── middleware/auth.middleware.js
│   ├── models/
│   │   ├── message.model.js
│   │   ├── room.model.js
│   │   └── user.model.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   └── room.routes.js
│   ├── socket/
│   │   └── socket.handler.js   ← ⭐ All Socket.io logic
│   └── server.js
├── .env.example
├── package.json
└── README.md
```

## 🚀 Setup & Run
```bash
npm install && cp .env.example .env && npm run dev
```

## 📡 REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/rooms` | List public rooms |
| POST | `/api/rooms` | Create room |
| GET | `/api/rooms/:id/messages` | Message history |
| DELETE | `/api/rooms/:id` | Delete room |

## 🔌 Socket.io Events

### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join_room` | `{ roomId }` | Join a chat room |
| `leave_room` | `{ roomId }` | Leave a chat room |
| `send_message` | `{ roomId, text }` | Send a message |
| `typing_start` | `{ roomId }` | Start typing indicator |
| `typing_stop` | `{ roomId }` | Stop typing indicator |

### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `message_history` | `[messages]` | Last 50 messages on join |
| `new_message` | `message` | New message in room |
| `joined_room` | `{ roomId, roomName }` | Confirmation of room join |
| `user_joined` | `{ user, roomId }` | Someone joined your room |
| `user_left` | `{ user, roomId }` | Someone left your room |
| `user_typing` | `{ user, roomId }` | Typing indicator |
| `user_stopped_typing` | `{ userId, roomId }` | Typing stopped |
| `online_count` | `number` | Total online users |
| `error` | `{ message }` | Error message |

## 🔌 Client Connection Example
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: { token: 'YOUR_JWT_TOKEN' }
});

// Join a room
socket.emit('join_room', { roomId: 'ROOM_ID' });

// Listen for messages
socket.on('new_message', (msg) => console.log(msg));

// Send a message
socket.emit('send_message', { roomId: 'ROOM_ID', text: 'Hello World!' });

// Typing indicator
socket.emit('typing_start', { roomId: 'ROOM_ID' });
setTimeout(() => socket.emit('typing_stop', { roomId: 'ROOM_ID' }), 3000);
```
