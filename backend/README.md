# Backend API Documentation

## Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/telegram-clone
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

## Database Models

### User Model
- `_id`: ObjectId
- `username`: String (unique, required)
- `email`: String (unique, required)
- `password`: String (hashed, required)
- `profilePicture`: String
- `bio`: String (max 150 chars)
- `isOnline`: Boolean
- `lastSeen`: Date
- `createdAt`: Date
- `updatedAt`: Date

### Message Model
- `_id`: ObjectId
- `senderId`: ObjectId (ref: User)
- `receiverId`: ObjectId (ref: User)
- `text`: String
- `encryptedText`: String
- `isEncrypted`: Boolean
- `seen`: Boolean
- `delivered`: Boolean
- `createdAt`: Date
- `updatedAt`: Date

### Conversation Model
- `_id`: ObjectId
- `members`: [ObjectId] (ref: User, exactly 2 members)
- `lastMessage`: ObjectId (ref: Message)
- `unreadCount`: Map<String, Number>
- `createdAt`: Date
- `updatedAt`: Date

## Socket.IO Events

### Client → Server
- `newMessage`: Send a new message
- `typing`: Send typing indicator
- `messageSeen`: Mark messages as seen

### Server → Client
- `newMessage`: Receive a new message
- `messageSent`: Confirmation of sent message
- `messageDelivered`: Message delivery confirmation
- `messagesSeen`: Messages marked as seen
- `typing`: Typing indicator from other user
- `userOnline`: User came online
- `userOffline`: User went offline

## Running the Server

```bash
# Development
npm run dev

# Production
npm start
```
