/**
 * Chat-UI.js - Main Chat Interface Controller
 * 
 * Integrates:
 * - SecureChatEncryption (MFAI encryption)
 * - NetworkManager (CN communication)
 * - UI updates and interactions
 */

// Initialize encryption engine
const encryptionEngine = new SecureChatEncryption();

// User colors for different users
const userColors = [
    '#00d4ff', '#00ffff', '#00ff88', '#ffaa00', 
    '#ff00ff', '#00ffaa', '#ff8800', '#aa00ff'
];
const userColorMap = {};

// Initialize UI when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    initializeChatUI();
});

function initializeChatUI() {
    const connectBtn = document.getElementById('connect-btn');
    const sendBtn = document.getElementById('send-btn');
    const messageInput = document.getElementById('message-input');
    const usernameInput = document.getElementById('username-input');
    const encryptionToggle = document.getElementById('encryption-toggle');
    const clearChatBtn = document.getElementById('clear-chat-btn');
    const clearLogBtn = document.getElementById('clear-log-btn');

    // Connect button handler
    if (connectBtn) {
        connectBtn.addEventListener('click', handleConnect);
    }

    // Send button handler
    if (sendBtn) {
        sendBtn.addEventListener('click', handleSendMessage);
    }

    // Enter key handler for message input
    if (messageInput) {
        messageInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
            }
        });
    }

    // Enter key handler for username input
    if (usernameInput) {
        usernameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                handleConnect();
            }
        });
    }

    // Clear chat button
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', () => {
            const chatMessages = document.getElementById('chat-messages');
            if (chatMessages) {
                chatMessages.innerHTML = '<div class="system-message"><p>Chat cleared.</p></div>';
            }
        });
    }

    // Clear log button
    if (clearLogBtn) {
        clearLogBtn.addEventListener('click', () => {
            const packetLog = document.getElementById('packet-log');
            if (packetLog) {
                packetLog.innerHTML = '<div class="log-entry"><span class="log-time">--:--:--</span><span class="log-type">SYSTEM</span><span class="log-message">Log cleared.</span></div>';
            }
        });
    }
}

function handleConnect() {
    const usernameInput = document.getElementById('username-input');
    const connectBtn = document.getElementById('connect-btn');
    
    if (!usernameInput) return;
    
    // CN: Username validation - only check if not empty
    // No uniqueness check, no authentication, accept any non-empty username
    const username = usernameInput.value.trim();
    
    // Validation: username must not be empty
    if (username === '') {
        alert('Please enter a username');
        usernameInput.focus();
        return;
    }
    
    if (networkManager.isConnected) {
        // Disconnect
        networkManager.disconnect();
        connectBtn.textContent = 'Connect';
        usernameInput.disabled = false;
        updateOnlineUsersCount(0);
    } else {
        // Connect with validated username
        // CN: Dynamic hostname will be used automatically (no hardcoded localhost)
        networkManager.connect(username);
        connectBtn.textContent = 'Disconnect';
        usernameInput.disabled = true;
    }
}

function handleSendMessage() {
    const messageInput = document.getElementById('message-input');
    const encryptionToggle = document.getElementById('encryption-toggle');
    
    if (!messageInput || !networkManager.isConnected) return;
    
    const message = messageInput.value.trim();
    if (!message) return;
    
    const encryptionEnabled = encryptionToggle ? encryptionToggle.checked : true;
    
    // Process message through MFAI encryption pipeline
    const processedMessage = encryptionEngine.processMessage(message, encryptionEnabled);
    
    // Update AI decision panel
    updateAIPanel(processedMessage);
    
    // Send via network
    const sent = networkManager.sendMessage(processedMessage);
    
    if (sent) {
        // Display sent message in chat
        displayMessage({
            username: networkManager.username,
            message: message,
            timestamp: new Date(),
            type: 'sent',
            metadata: processedMessage
        });
        
        // Clear input
        messageInput.value = '';
    }
}

function handleReceivedMessage(packet) {
    let decryptedMessage = packet.original || packet.message;
    
    // Decrypt if encryption was used and original is not provided directly
    if (packet.metadata?.encryptionEnabled && packet.metadata?.encryptionLevel !== 'none') {
        if (!packet.original && packet.message) {
            if (window.decryptMessage) {
                decryptedMessage = window.decryptMessage(packet.message);
            } else {
                decryptedMessage = `[Encrypted: ${packet.message.substring(0, 20)}...]`;
            }
        }
    }
    
    // Display received message
    displayMessage({
        username: packet.username,
        message: decryptedMessage,
        timestamp: packet.timestamp ? new Date(packet.timestamp) : new Date(),
        type: 'received',
        metadata: packet.metadata
    });
}

function displayMessage(messageData) {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;

    let msg = messageData.message;
    
    // Block vector JSON messages
    if (typeof msg === "string" && msg.includes("vector")) {
        console.log("🚫 Hidden AI vector packet:", msg);
        return;
    }

    // Block pure base64 packets
    if (typeof msg === "string" && /^[A-Za-z0-9+/=]+$/.test(msg) && msg.length > 30) {
        msg = window.decryptMessage ? window.decryptMessage(msg) : msg; 
    }

    const div = document.createElement("div");
    const isSent = messageData.type === 'sent';
    div.className = `message ${isSent ? 'sent' : 'received'}`;

    const timestamp = messageData.timestamp;
    const timeStr = (timestamp instanceof Date && !isNaN(timestamp))
        ? timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
        : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    div.innerHTML = `
        <div class="message-header">
            <span class="message-username">${escapeHtml(messageData.username || "User")}</span>
            <span class="message-time">${timeStr}</span>
        </div>
        <div class="message-content">
            ${escapeHtml(msg)}
        </div>
    `;

    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addSystemMessage(text) {
    const chatMessages = document.getElementById('chat-messages');
    if (!chatMessages) return;
    
    const systemDiv = document.createElement('div');
    systemDiv.className = 'system-message';
    systemDiv.innerHTML = `<p>${escapeHtml(text)}</p>`;
    
    chatMessages.appendChild(systemDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function updateConnectionStatus(connected, statusText) {
    const statusIndicator = document.getElementById('status-indicator');
    const statusTextEl = document.getElementById('status-text');
    const messageInput = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    
    if (statusIndicator) {
        statusIndicator.className = `status-indicator ${connected ? 'connected' : 'disconnected'}`;
    }
    
    if (statusTextEl) {
        // Keep the status text, online count will be updated separately
        if (connected) {
            // Online count will be updated via updateOnlineUsersCount
            statusTextEl.textContent = statusText;
        } else {
            statusTextEl.textContent = statusText;
        }
    }
    
    if (messageInput) {
        messageInput.disabled = !connected;
    }
    
    if (sendBtn) {
        sendBtn.disabled = !connected;
    }
}

function updateAIPanel(processedMessage) {
    const encryptionStatus = document.getElementById('encryption-status');
    const riskScore = document.getElementById('risk-score');
    const logicRule = document.getElementById('logic-rule');
    const encryptionLevel = document.getElementById('encryption-level');
    
    if (encryptionStatus) {
        encryptionStatus.textContent = processedMessage.encryptionLevel !== 'none' 
            ? '✓ Enabled' 
            : '✗ Disabled';
        encryptionStatus.style.color = processedMessage.encryptionLevel !== 'none' 
            ? '#00ff00' 
            : '#ff4444';
    }
    
    if (riskScore) {
        const score = (processedMessage.riskScore * 100).toFixed(1);
        riskScore.textContent = `${score}%`;
        riskScore.style.color = processedMessage.riskScore > 0.7 
            ? '#ff4444' 
            : processedMessage.riskScore > 0.4 
            ? '#ffaa00' 
            : '#00ff00';
    }
    
    if (logicRule) {
        logicRule.textContent = processedMessage.rule || 'N/A';
        logicRule.style.fontSize = '0.8rem';
    }
    
    if (encryptionLevel) {
        encryptionLevel.textContent = processedMessage.encryptionLevel.toUpperCase() || 'NONE';
        encryptionLevel.style.color = processedMessage.encryptionLevel === 'strong' 
            ? '#00ff00' 
            : processedMessage.encryptionLevel === 'basic' 
            ? '#00d4ff' 
            : '#ff4444';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateOnlineUsersCount(count) {
    // Update status text to show online users count
    const statusTextEl = document.getElementById('status-text');
    if (statusTextEl && networkManager.isConnected) {
        const username = networkManager.username;
        statusTextEl.textContent = `Connected as ${username} (${count} online)`;
    }
}

// Make functions globally available for network.js callbacks
window.handleReceivedMessage = handleReceivedMessage;
window.addSystemMessage = addSystemMessage;
window.updateConnectionStatus = updateConnectionStatus;
window.updateOnlineUsersCount = updateOnlineUsersCount;
