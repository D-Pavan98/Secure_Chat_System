/**
 * Chat.js - MFAI-Based Encryption and Logic Module
 * 
 * This module implements:
 * - Matrix-based encryption (Linear Algebra)
 * - Propositional and First-Order Logic rules
 * - Probabilistic risk assessment
 * - Explainable AI decision making
 */

class SecureChatEncryption {
    constructor() {
        // Encryption matrices (Linear Algebra - MFAI)
        // Basic encryption matrix (2x2)
        this.basicMatrix = [
            [3, 1],
            [2, 1]
        ];
        
        // Strong encryption matrix (3x3)
        this.strongMatrix = [
            [2, 1, 1],
            [1, 2, 1],
            [1, 1, 2]
        ];
        
        // Knowledge base for security rules (First-Order Logic)
        this.knowledgeBase = {
            sensitiveKeywords: ['password', 'secret', 'confidential', 'private', 'key', 'token'],
            highRiskPatterns: ['@', 'http', 'www', '.com', '.org'],
            encryptionLevels: {
                'basic': 1,
                'strong': 2
            }
        };
        
        // Risk weights for probabilistic reasoning
        this.riskWeights = {
            keyword: 0.4,
            length: 0.3,
            pattern: 0.2,
            randomness: 0.1
        };
    }

    /**
     * MFAI: Probabilistic Risk Assessment
     * Calculates risk score using weighted probability model
     */
    calculateRiskScore(message) {
        let riskScore = 0;
        const lowerMessage = message.toLowerCase();
        
        // Check for sensitive keywords (Propositional Logic: IF keyword EXISTS THEN risk++)
        const keywordCount = this.knowledgeBase.sensitiveKeywords.filter(
            keyword => lowerMessage.includes(keyword)
        ).length;
        riskScore += (keywordCount / this.knowledgeBase.sensitiveKeywords.length) * this.riskWeights.keyword;
        
        // Message length factor (longer messages = higher risk)
        const lengthFactor = Math.min(message.length / 100, 1);
        riskScore += lengthFactor * this.riskWeights.length;
        
        // Pattern detection (URLs, emails, etc.)
        const hasPattern = this.knowledgeBase.highRiskPatterns.some(
            pattern => lowerMessage.includes(pattern)
        );
        riskScore += (hasPattern ? 1 : 0) * this.riskWeights.pattern;
        
        // Randomness factor (entropy-based)
        const randomness = this.calculateEntropy(message);
        riskScore += randomness * this.riskWeights.randomness;
        
        return Math.min(riskScore, 1.0); // Normalize to [0, 1]
    }

    /**
     * Calculate message entropy (randomness measure)
     */
    calculateEntropy(message) {
        const charCount = {};
        for (let char of message) {
            charCount[char] = (charCount[char] || 0) + 1;
        }
        
        let entropy = 0;
        const length = message.length;
        for (let char in charCount) {
            const p = charCount[char] / length;
            entropy -= p * Math.log2(p);
        }
        
        return Math.min(entropy / 8, 1); // Normalize (max entropy for ASCII ~8 bits)
    }

    /**
     * MFAI: Logic-Based Encryption Level Selection
     * Uses Propositional Logic rules to determine encryption level
     * 
     * Rules:
     * - IF message_length > 20 AND risk_score > 0.5 THEN use strong encryption
     * - IF message_length <= 20 OR risk_score <= 0.5 THEN use basic encryption
     */
    selectEncryptionLevel(message, riskScore) {
        const messageLength = message.length;
        
        // Propositional Logic Rule 1: (length > 20) AND (risk > 0.5) → STRONG
        const rule1 = (messageLength > 20) && (riskScore > 0.5);
        
        // Propositional Logic Rule 2: NOT(rule1) → BASIC
        const rule2 = !rule1;
        
        if (rule1) {
            return {
                level: 'strong',
                matrix: this.strongMatrix,
                rule: `IF (length > 20) AND (risk > 0.5) THEN STRONG`,
                explanation: `Message length (${messageLength}) > 20 AND risk score (${riskScore.toFixed(2)}) > 0.5`
            };
        } else {
            return {
                level: 'basic',
                matrix: this.basicMatrix,
                rule: `IF NOT((length > 20) AND (risk > 0.5)) THEN BASIC`,
                explanation: `Message length (${messageLength}) <= 20 OR risk score (${riskScore.toFixed(2)}) <= 0.5`
            };
        }
    }

    /**
     * MFAI: Linear Algebra - Convert message to vector
     * Converts ASCII characters to numerical vector representation
     */
    messageToVector(message) {
        const vector = [];
        for (let i = 0; i < message.length; i++) {
            vector.push(message.charCodeAt(i));
        }
        return vector;
    }

    /**
     * MFAI: Linear Algebra - Matrix multiplication
     * Multiplies vector by encryption matrix
     */
    matrixMultiply(vector, matrix) {
        const result = [];
        const vectorSize = vector.length;
        const matrixSize = matrix.length;
        
        // Pad vector if needed to match matrix dimensions
        const paddedVector = [...vector];
        while (paddedVector.length % matrixSize !== 0) {
            paddedVector.push(0); // Padding with zeros
        }
        
        // Process vector in chunks matching matrix size
        for (let i = 0; i < paddedVector.length; i += matrixSize) {
            const chunk = paddedVector.slice(i, i + matrixSize);
            
            for (let row = 0; row < matrixSize; row++) {
                let sum = 0;
                for (let col = 0; col < matrixSize; col++) {
                    sum += matrix[row][col] * chunk[col];
                }
                result.push(sum);
            }
        }
        
        return result;
    }

    /**
     * MFAI: Linear Algebra - Calculate matrix inverse
     * For 2x2 matrix: [[a,b],[c,d]]^-1 = (1/det) * [[d,-b],[-c,a]]
     * For 3x3: Using determinant and adjugate method
     */
    matrixInverse(matrix) {
        if (matrix.length === 2) {
            // 2x2 matrix inverse
            const [[a, b], [c, d]] = matrix;
            const det = a * d - b * c;
            
            if (Math.abs(det) < 0.0001) {
                throw new Error('Matrix is singular (non-invertible)');
            }
            
            return [
                [d / det, -b / det],
                [-c / det, a / det]
            ];
        } else if (matrix.length === 3) {
            // 3x3 matrix inverse (simplified - using adjugate)
            const [[a, b, c], [d, e, f], [g, h, i]] = matrix;
            
            const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
            
            if (Math.abs(det) < 0.0001) {
                throw new Error('Matrix is singular (non-invertible)');
            }
            
            return [
                [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det],
                [(f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det],
                [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det]
            ];
        }
        
        throw new Error('Unsupported matrix size');
    }

    /**
     * MFAI: Encrypt message using matrix-based encryption
     */
    encrypt(message, encryptionConfig) {
        // Convert message to vector (Linear Algebra)
        const vector = this.messageToVector(message);
        
        // Multiply by encryption matrix
        const encryptedVector = this.matrixMultiply(vector, encryptionConfig.matrix);
        
        // Convert to base64 for transmission
        const encryptedString = btoa(JSON.stringify({
            vector: encryptedVector,
            matrixSize: encryptionConfig.matrix.length,
            originalLength: message.length
        }));
        
        return {
            encrypted: encryptedString,
            vector: encryptedVector,
            originalVector: vector,
            matrix: encryptionConfig.matrix
        };
    }

    /**
     * MFAI: Decrypt message using inverse matrix
     */
    decrypt(encryptedData, inverseMatrix) {
        try {
            // Parse encrypted data
            const data = JSON.parse(atob(encryptedData));
            const encryptedVector = data.vector;
            const originalLength = data.originalLength;
            const matrixSize = inverseMatrix.length;
            
            // Decrypt using inverse matrix
            const decryptedVector = this.matrixMultiply(encryptedVector, inverseMatrix);
            
            // Convert back to string (take only original length to remove padding)
            let decryptedMessage = '';
            for (let i = 0; i < originalLength; i++) {
                // Find corresponding decrypted value
                const index = Math.floor(i / matrixSize) * matrixSize + (i % matrixSize);
                if (index < decryptedVector.length) {
                    const charCode = Math.round(decryptedVector[index]);
                    if (charCode >= 32 && charCode <= 126) { // Printable ASCII
                        decryptedMessage += String.fromCharCode(charCode);
                    }
                }
            }
            
            return decryptedMessage;
        } catch (error) {
            console.error('Decryption error:', error);
            return '[Decryption Failed]';
        }
    }

    /**
     * Main encryption function with full MFAI pipeline
     */
    processMessage(message, encryptionEnabled = true) {
        if (!encryptionEnabled) {
            return {
                original: message,
                encrypted: message,
                riskScore: 0,
                encryptionLevel: 'none',
                rule: 'Encryption disabled',
                matrix: null
            };
        }

        // Step 1: Calculate risk score (Probabilistic Reasoning)
        const riskScore = this.calculateRiskScore(message);
        
        // Step 2: Select encryption level (Logic-based decision)
        const encryptionConfig = this.selectEncryptionLevel(message, riskScore);
        
        // Step 3: Encrypt message (Linear Algebra)
        const encryptionResult = this.encrypt(message, encryptionConfig);
        
        return {
            original: message,
            encrypted: encryptionResult.encrypted,
            encryptedVector: encryptionResult.vector,
            originalVector: encryptionResult.originalVector,
            riskScore: riskScore,
            encryptionLevel: encryptionConfig.level,
            rule: encryptionConfig.rule,
            explanation: encryptionConfig.explanation,
            matrix: encryptionResult.matrix,
            inverseMatrix: this.matrixInverse(encryptionConfig.matrix)
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SecureChatEncryption;
}
