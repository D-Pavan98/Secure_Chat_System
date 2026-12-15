/**
 * Server.js - Backend Server for Secure Chat System
 * 
 * CN Concepts:
 * - TCP-like reliable communication via WebSockets
 * - Message broadcasting
 * - Connection management
 * - Packet routing
 * 
 * Technologies:
 * - Express.js (HTTP server)
 * - Socket.IO (WebSocket server)
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// CN: Store active connections (simulates connection table)
const activeConnections = new Map();
const PORT = process.env.PORT || 3000;

// Serve static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname)));

// CN: Root route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

// CN: Socket.IO connection handling
io.on('connection', (socket) => {
    console.log(`[CN] New connection established - Socket ID: ${socket.id}`);
    
    // CN: Store connection info
    let userInfo = {
        socketId: socket.id,
        username: null,
        connectedAt: new Date()
    };
    
    // CN: Handle user join event
    // Username validation: Accept any non-empty username (no uniqueness check)
    socket.on('join', (data) => {
        // CN: Simple validation - only check if username is not empty
        // Allow duplicate usernames, no authentication required
        const username = (data.username && data.username.trim() !== '') 
            ? data.username.trim() 
            : `User_${socket.id.substring(0, 6)}`;
        
        // Store username in socket object (CN: Connection state management)
        userInfo.username = username;
        socket.username = username; // Store in socket for easy access
        activeConnections.set(socket.id, userInfo);
        
        console.log(`[CN] User joined - Username: ${username}, Socket ID: ${socket.id}`);
        console.log(`[CN] Total active connections: ${activeConnections.size}`);
        
        // CN: Broadcast user joined to all clients (multicasting)
        socket.broadcast.emit('userJoined', {
            username: username,
            timestamp: new Date().toISOString()
        });
        
        // Send confirmation to the user
        socket.emit('joined', {
            username: username,
            userId: socket.id,
            message: 'Successfully connected to secure chat'
        });
        
        // CN: Broadcast online users count to all clients
        const onlineCount = activeConnections.size;
        io.emit('onlineUsersUpdate', {
            count: onlineCount,
            timestamp: new Date().toISOString()
        });
        
        // Send list of active users (optional)
        const activeUsers = Array.from(activeConnections.values())
            .map(u => u.username)
            .filter(u => u !== null);
        
        socket.emit('activeUsers', activeUsers);
    });
    
    // CN: Handle incoming message packets
    socket.on('message', (packet) => {
        console.log(`[CN] Packet received from ${packet.username || socket.id}:`, {
            type: packet.type,
            messageLength: packet.message?.length || 0,
            encryptionLevel: packet.metadata?.encryptionLevel,
            riskScore: packet.metadata?.riskScore
        });
        
        // CN: Validate packet structure
        if (!packet.message) {
            console.warn(`[CN] Invalid packet structure from ${socket.id}`);
            socket.emit('error', { message: 'Invalid packet structure' });
            return;
        }
        
        // CN: Add server-side metadata
        const serverPacket = {
            ...packet,
            serverTimestamp: new Date().toISOString(),
            serverId: 'SERVER_001'
        };
        
        // CN: Broadcast message to all connected clients (except sender)
        socket.broadcast.emit('message', serverPacket);
        
        // CN: Echo back to sender for confirmation
        socket.emit('messageSent', {
            messageId: Date.now(),
            timestamp: new Date().toISOString()
        });
        
        console.log(`[CN] Packet broadcasted to ${io.sockets.sockets.size - 1} clients`);
    });
    
    // CN: Handle disconnection
    socket.on('disconnect', (reason) => {
        const user = activeConnections.get(socket.id);
        const username = user?.username || socket.id;
        
        console.log(`[CN] User disconnected - Username: ${username}, Reason: ${reason}`);
        
        // Remove from active connections
        activeConnections.delete(socket.id);
        
        // CN: Broadcast user left to all clients
        socket.broadcast.emit('userLeft', {
            username: username,
            timestamp: new Date().toISOString()
        });
        
        // CN: Broadcast updated online users count
        const onlineCount = activeConnections.size;
        io.emit('onlineUsersUpdate', {
            count: onlineCount,
            timestamp: new Date().toISOString()
        });
        
        console.log(`[CN] Active connections: ${activeConnections.size}`);
    });
    
    // CN: Handle connection errors
    socket.on('error', (error) => {
        console.error(`[CN] Socket error for ${socket.id}:`, error);
    });
    
    // CN: Handle ping/pong for connection health
    socket.on('ping', () => {
        socket.emit('pong', { timestamp: new Date().toISOString() });
    });
});

// CN: Server status endpoint
app.get('/api/status', (req, res) => {
    res.json({
        status: 'online',
        connections: activeConnections.size,
        uptime: process.uptime(),
        timestamp: new Date().toISOString()
    });
});

server.listen(3000, "0.0.0.0", () => {
  console.log("Server running on port 3000");
});

// CN: Graceful shutdown
process.on('SIGTERM', () => {
    console.log('\n[CN] SIGTERM received, shutting down gracefully...');
    server.close(() => {
        console.log('[CN] Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('\n[CN] SIGINT received, shutting down gracefully...');
    server.close(() => {
        console.log('[CN] Server closed');
        process.exit(0);
    });
});
