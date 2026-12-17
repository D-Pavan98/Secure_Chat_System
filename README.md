# Secure Chat Application

A production-ready, full-stack chat application inspired by Telegram's structure and UX patterns. Built with React, Node.js, Express, MongoDB, and Socket.IO.

## 🚀 Features

### Core Features
- ✅ **User Authentication**: JWT-based login/register system with httpOnly cookies
- ✅ **Real-time Messaging**: Socket.IO for instant message delivery
- ✅ **One-to-One Chat**: Private conversations between users
- ✅ **Online/Offline Status**: Real-time user presence indicators
- ✅ **Typing Indicators**: See when someone is typing
- ✅ **Message Status**: Sent, delivered, and seen indicators (double tick)
- ✅ **Secure Messaging**: Optional Base64 encryption for messages
- ✅ **Dark/Light Theme**: Persistent theme toggle
- ✅ **Responsive Design**: Works on mobile and desktop

### UI Features
- layout with sidebar, chat window, and profile panel
- Message grouping by date
- Smooth animations and transitions
- Unread message badges
- User profile management
- Settings modal with profile updates

## 📁 Project Structure

```
Project_2ndY/
├── backend/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js    # Authentication logic
│   │   ├── userController.js    # User management
│   │   └── chatController.js    # Chat operations
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── models/
│   │   ├── User.js              # User schema
│   │   ├── Message.js           # Message schema
│   │   └── Conversation.js      # Conversation schema
│   ├── routes/
│   │   ├── authRoutes.js        # Auth endpoints
│   │   ├── userRoutes.js        # User endpoints
│   │   └── chatRoutes.js        # Chat endpoints
│   ├── sockets/
│   │   └── socketHandler.js     # Socket.IO event handlers
│   ├── server.js                # Express server
│   ├── package.json
│   └── .env.example
├── docs/
|   ├── README.md
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_SCHEMA.md
│   ├── SECURITY.md
│   └── SOCKET_EVENTS.md
└──frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Sidebar.jsx      # Chat list sidebar
    │   │   ├── ChatWindow.jsx   # Main chat interface
    │   │   ├── MessageBubble.jsx # Message component
    │   │   ├── UserProfile.jsx  # User info panel
    │   │   ├── Settings.jsx     # Settings modal
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx   # Authentication state
    │   │   ├── SocketContext.jsx # Socket.IO connection
    │   │   └── ThemeContext.jsx  # Theme management
    │   ├── pages/
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   └── Chat.jsx
    │   ├── services/
    │   │   ├── api.js            # Axios configuration
    │   │   └── encryption.js     # Message encryption
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css
    ├── package.json
    ├── vite.config.js
    └── tailwind.config.js

```

## 🛠️ Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env` file from `.env.example`:
```bash
cp .env.example .env
```

4. Update `.env` with your configuration:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/telegram-clone
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

5. Start MongoDB (if running locally):
```bash
# Windows
mongod

# macOS/Linux
sudo systemctl start mongod
# or
mongod --dbpath ~/data/db
```

6. Start the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## 📝 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `POST /api/auth/logout` - Logout user (protected)

### Users
- `GET /api/users` - Get all users (protected)
- `GET /api/users/:id` - Get user by ID (protected)
- `PUT /api/users/profile` - Update profile (protected)
- `PUT /api/users/change-password` - Change password (protected)
- `DELETE /api/users/account` - Delete account (protected)

### Chat
- `GET /api/chat/conversations` - Get all conversations (protected)
- `GET /api/chat/conversation/:userId` - Get or create conversation (protected)
- `GET /api/chat/messages/:conversationId` - Get messages (protected)
- `POST /api/chat/messages` - Send message (protected)
- `PUT /api/chat/messages/seen/:conversationId` - Mark as seen (protected)

## 🔐 Security Features

### Secure Messaging
- Optional Base64 encryption for messages
- Toggle "Secure Mode" in chat interface
- Encrypted messages stored in `encryptedText` field
- Automatic decryption on receive

### Authentication
- JWT tokens stored in httpOnly cookies
- Password hashing with bcrypt
- Protected routes with middleware
- Auto-login on token validation

## 🎨 UI/UX Features

### Design
- Left sidebar with chat list
- Center panel for active conversation
- Right panel for user profile (optional)
- Message bubbles with timestamps
- Online/offline indicators
- Unread message badges

### Theme Support
- Light and dark themes
- Theme preference saved in localStorage
- Smooth theme transitions

## 🧪 Testing

### Manual Testing Checklist
1. Register a new account
2. Login with credentials
3. Create a conversation with another user
4. Send messages (regular and encrypted)
5. Test typing indicators
6. Test online/offline status
7. Update profile settings
8. Change password
9. Toggle theme
10. Logout

## 🚀 Production Deployment

### Backend
1. Set `NODE_ENV=production` in `.env`
2. Use a strong `JWT_SECRET`
3. Configure MongoDB Atlas or production MongoDB
4. Update `CLIENT_URL` to your frontend domain
5. Use process manager like PM2:
```bash
npm install -g pm2
pm2 start server.js --name telegram-backend
```

### Frontend
1. Build for production:
```bash
npm run build
```

2. Serve with a web server (nginx, Apache, or Vercel/Netlify)

3. Update API base URL in `src/services/api.js` for production

## 📦 Technologies Used

### Backend
- Node.js
- Express.js
- MongoDB with Mongoose
- Socket.IO
- JWT (jsonwebtoken)
- bcryptjs
- cookie-parser
- cors

### Frontend
- React 18
- Vite
- React Router
- Socket.IO Client
- Axios
- Tailwind CSS
- Framer Motion
- React Icons
- date-fns

## 🐛 Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check `MONGODB_URI` in `.env`
- Verify network connectivity

### Socket.IO Connection Issues
- Check CORS configuration
- Verify `CLIENT_URL` in backend `.env`
- Ensure token is being sent correctly

### Authentication Issues
- Clear cookies and localStorage
- Check JWT_SECRET is set
- Verify token expiration

## 📄 License

MIT License - feel free to use this project for learning and development.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues and questions, please open an issue on the repository.

---

**Built with ❤️ using React, Node.js, and MongoDB**
