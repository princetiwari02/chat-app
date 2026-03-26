const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const { getRooms, createRoom, getMessages, deleteRoom } = require('../controllers/room.controller');

router.get('/', getRooms);
router.post('/', auth, createRoom);
router.get('/:id/messages', auth, getMessages);
router.delete('/:id', auth, deleteRoom);

module.exports = router;
