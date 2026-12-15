# Quick Start Guide

## Prerequisites
- Node.js (v14+)
- MongoDB installed and running
- npm or yarn

## Step 1: Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/telegram-clone
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:5173
```

Start MongoDB (if running locally):
```bash
# Windows - if MongoDB is installed as a service, it should start automatically
# Otherwise, run:
mongod

# macOS/Linux
sudo systemctl start mongod
# or
mongod --dbpath ~/data/db
```

Start the backend:
```bash
npm run dev
```

Backend will run on `http://localhost:5000`

## Step 2: Setup Frontend

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend will run on `http://localhost:5173`

## Step 3: Test the Application

1. Open `http://localhost:5173` in your browser
2. Register a new account
3. Open another browser window/incognito and register another account
4. Start chatting!

## Troubleshooting

### MongoDB Connection Error
- Make sure MongoDB is running
- Check your `MONGODB_URI` in `.env`
- For MongoDB Atlas, use the connection string provided

### Port Already in Use
- Change `PORT` in backend `.env`
- Update `CLIENT_URL` if you change the port
- Update API base URL in `frontend/src/services/api.js` if backend port changes

### Socket.IO Connection Issues
- Check CORS settings in `backend/server.js`
- Verify `CLIENT_URL` matches your frontend URL
- Check browser console for errors

## Production Build

### Backend
```bash
cd backend
npm start
```

### Frontend
```bash
cd frontend
npm run build
```

The built files will be in `frontend/dist/` - serve with any static file server.
