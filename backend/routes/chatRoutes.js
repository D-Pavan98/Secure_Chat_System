const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const {
  getOrCreateConversation,
  getConversations,
  getMessages,
  sendMessage,
  markAsSeen,
  acceptMessageRequest,
  declineMessageRequest,
  generateInviteLink,
  uploadFile,
} = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

router.get('/conversations', protect, getConversations);
router.get('/conversation/:userId', protect, getOrCreateConversation);
router.put('/conversations/:conversationId/accept', protect, acceptMessageRequest);
router.put('/conversations/:conversationId/decline', protect, declineMessageRequest);
router.get('/messages/:conversationId', protect, getMessages);
router.post('/messages', protect, sendMessage);
router.put('/messages/seen/:conversationId', protect, markAsSeen);
router.get('/conversations/:conversationId/invite-link', protect, generateInviteLink);
router.post('/upload', protect, upload.single('file'), uploadFile);

module.exports = router;
