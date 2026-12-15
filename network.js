/**
 * Network.js - Socket.IO Communication Module
 * 
 * This module handles:
 * - WebSocket connections (CN concept: TCP-like reliable communication)
 * - Message broadcasting
 * - Packet structure and logging
 * - Network event handling
 */

class NetworkManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.username = null;
        this.userId = null;
        this.messageQueue = [];
        
        // Packet structure constants (CN concept: Protocol headers)
        this.PACKET_TYPES = {
            MESSAGE: 'MSG',
            CONNECT: 'CONN',
            DISCONNECT: 'DISC',
            ENCRYPTED: 'ENC',
            SYSTEM: 'SYS',
            RECEIVED: 'RECV',   // ✅ added
            SENT: 'SENT'        // ✅ added
        };
    }

    /**
     * CN: Establish connection (simulates TCP handshake)
     * Uses dynamic hostname to support multi-device connections on same network
     * CN Concept: Dynamic hostname resolution - automatically detects server IP
     * from current page URL, enabling connections from any device on the network
     */
    connect(username, serverUrl = null) {
        if (this.isConnected) {
            console.warn('Already connected');
            return;
        }

        this.username = username;
        
        // CN: Dynamic server URL detection for multi-device support
        // If no URL provided, use current page hostname (works for same network)
        if (!serverUrl) {
            // Get protocol and hostname from current page
            const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
            const hostname = window.location.hostname;
            const port = window.location.port || '3000';
            serverUrl = `${protocol}//${hostname}:${port}`;
        }
        
        console.log(`[CN] Connecting to server: ${serverUrl}`);
        
        // Initialize Socket.IO connection
        // CN: WebSocket transport for reliable TCP-like communication
        this.socket = io(serverUrl, {
            transports: ['websocket'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000
        });

        // CN: Connection established event
        this.socket.on('connect', () => {
            this.isConnected = true;
            this.userId = this.socket.id;
            this.logPacket(this.PACKET_TYPES.CONNECT, `Connection established - User ID: ${this.userId}`);
            
            // Emit join event with username
            this.socket.emit('join', { username: this.username });
            
            if (typeof updateConnectionStatus === 'function') {
                updateConnectionStatus(true, `Connected as ${this.username}`);
            }
        });

        // CN: Disconnection event
        this.socket.on('disconnect', (reason) => {
            this.isConnected = false;
            this.logPacket(this.PACKET_TYPES.DISCONNECT, `Disconnected: ${reason}`);
            
            if (typeof updateConnectionStatus === 'function') {
                updateConnectionStatus(false, 'Disconnected');
            }
        });

        // CN: Receive message packet
        this.socket.on('message', (packet) => {
            console.log("📩 Message received from server:", packet);

            this.logPacket(this.PACKET_TYPES.RECEIVED, `Packet received from ${packet.username}`, packet);

            // Show message in UI
            if (window.displayMessage) {
                window.displayMessage(packet);
            }
            
            if (typeof handleReceivedMessage === 'function') {
                handleReceivedMessage(packet);
            }
        });

        // CN: User joined notification
        this.socket.on('userJoined', (data) => {
            this.logPacket(this.PACKET_TYPES.SYSTEM, `${data.username} joined the chat`);
            
            if (typeof addSystemMessage === 'function') {
                addSystemMessage(`${data.username} joined the chat`);
            }
        });

        // CN: User left notification
        this.socket.on('userLeft', (data) => {
            this.logPacket(this.PACKET_TYPES.SYSTEM, `${data.username} left the chat`);
            
            if (typeof addSystemMessage === 'function') {
                addSystemMessage(`${data.username} left the chat`);
            }
        });

        // CN: Online users count update
        this.socket.on('onlineUsersUpdate', (data) => {
            this.logPacket(this.PACKET_TYPES.SYSTEM, `Online users: ${data.count}`);
            
            if (typeof updateOnlineUsersCount === 'function') {
                updateOnlineUsersCount(data.count);
            }
        });

        // CN: Error handling
        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            this.logPacket(this.PACKET_TYPES.SYSTEM, `Connection error: ${error.message}`);
            
            if (typeof updateConnectionStatus === 'function') {
                updateConnectionStatus(false, 'Connection failed');
            }
        });

        // CN: Reconnection events
        this.socket.on('reconnect', (attemptNumber) => {
            this.logPacket(this.PACKET_TYPES.CONNECT, `Reconnected after ${attemptNumber} attempts`);
        });

        this.socket.on('reconnect_attempt', () => {
            this.logPacket(this.PACKET_TYPES.SYSTEM, 'Attempting to reconnect...');
        });
    }

    /**
     * CN: Disconnect from server
     */
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.isConnected = false;
            this.username = null;
            this.userId = null;
        }
    }

    /**
     * CN: Send message packet
     * Packet structure: HEADER | PAYLOAD | METADATA
     */
    sendMessage(messageData) {
        if (!this.isConnected) {
            console.error('Not connected to server');
            return false;
        }

        // CN: Construct packet with header and payload
        const packet = {
            // Header
            type: messageData.encrypted ? this.PACKET_TYPES.ENCRYPTED : this.PACKET_TYPES.MESSAGE,
            timestamp: new Date().toISOString(),
            userId: this.userId,
            username: this.username,
            
            // Payload
            message: messageData.encrypted,
            original: messageData.original,
            
            // Metadata (CN: Additional packet information)
            metadata: {
                encryptionEnabled: messageData.encryptionEnabled,
                encryptionLevel: messageData.encryptionLevel,
                riskScore: messageData.riskScore,
                rule: messageData.rule,
                matrixSize: messageData.matrix ? messageData.matrix.length : null
            },
            
            // Checksum (simple hash for integrity check)
            checksum: this.calculateChecksum(messageData.encrypted || messageData.original)
        };

        // CN: Send packet via WebSocket
        this.socket.emit('message', packet);
        
        // Log packet transmission
        this.logPacket(this.PACKET_TYPES.SENT, `Packet sent to server`, packet);
        
        return true;
    }

    /**
     * CN: Calculate simple checksum for packet integrity
     */
    calculateChecksum(data) {
        let hash = 0;
        const str = JSON.stringify(data);
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(16);
    }

    /**
     * CN: Log network packets (Wireshark-like functionality)
     */
    logPacket(type, message, packet = null) {
        const timestamp = new Date().toLocaleTimeString();
        const logEntry = document.createElement('div');
        logEntry.className = `log-entry ${type.toLowerCase()}`;
        
        let logMessage = message;
        if (packet) {
            // Show packet structure: HEADER | PAYLOAD | CHECKSUM
            const packetInfo = `[${packet.type}] ${packet.username || 'System'}: ${packet.message ? packet.message.substring(0, 30) + '...' : message}`;
            logMessage = packetInfo;
        }
        
        logEntry.innerHTML = `
            <span class="log-time">${timestamp}</span>
            <span class="log-type">${type}</span>
            <span class="log-message">${logMessage}</span>
        `;
        
        const packetLog = document.getElementById('packet-log');
        if (packetLog) {
            packetLog.appendChild(logEntry);
            packetLog.scrollTop = packetLog.scrollHeight;
            
            // Keep only last 50 entries
            while (packetLog.children.length > 50) {
                packetLog.removeChild(packetLog.firstChild);
            }
        }
        
        // Console log for debugging
        console.log(`[${type}] ${timestamp} - ${message}`, packet || '');
    }

    /**
     * Get connection status
     */
    getConnectionStatus() {
        return {
            connected: this.isConnected,
            username: this.username,
            userId: this.userId
        };
    }
}

// Global network manager instance
let networkManager = new NetworkManager();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = NetworkManager;
}
