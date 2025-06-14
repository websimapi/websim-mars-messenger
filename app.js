import { WebsimSocket } from 'websim/database';

class MarsMessenger {
    constructor() {
        this.room = new WebsimSocket();
        this.chatMessages = document.getElementById('chatMessages');
        this.userInput = document.getElementById('userInput');
        this.sendBtn = document.getElementById('sendBtn');
        this.transmissionContainer = document.getElementById('transmissionContainer');
        this.progressBar = document.getElementById('progressBar');
        this.messagePayload = document.getElementById('messagePayload');
        this.transmissionTime = document.getElementById('transmissionTime');
        this.cancelBtn = document.getElementById('cancelBtn');

        // Sound effects
        this.transmissionSound = new Audio('transmission-sound.wav');
        this.transmissionSound.loop = true;
        this.successSound = new Audio('success-sound.wav');

        this.currentMessageData = null;
        this.isComposing = true;
        this.isSending = false;
        this.transmissionTimer = null;

        this.initEventListeners();
        this.initChatHistory();
        this.addSystemMessage('Welcome to Mars Messenger. I\'m your AI assistant. Let me know what message you want to send to Mars. When you\'re ready, say "send" or click the Send button to begin transmission.');
    }

    initEventListeners() {
        this.sendBtn.addEventListener('click', () => this.handleUserInput());
        this.userInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleUserInput();
            }
        });

        this.cancelBtn.addEventListener('click', () => this.cancelTransmission());
    }

    async initChatHistory() {
        // Subscribe to message history
        this.room.collection('mars_message').subscribe((messages) => {
            // We'll handle message updates in real-time
        });
    }

    handleUserInput() {
        const message = this.userInput.value.trim();
        if (!message) return;

        this.userInput.value = '';
        this.addUserMessage(message);

        if (this.isComposing) {
            if (message.toLowerCase() === 'send' || message.toLowerCase().includes('send message')) {
                this.finalizeAndSendMessage();
            } else {
                this.processDraftMessage(message);
            }
        } else if (this.isSending) {
            this.addSystemMessage('Transmission in progress. Please wait or click "Cancel Transmission" to abort.');
        }
    }

    processDraftMessage(message) {
        setTimeout(() => {
            if (!this.currentMessageData) {
                this.currentMessageData = {
                    sender: 'Earth',
                    recipient: 'Mars Base',
                    content: '',
                    topic: '',
                    priority: 'normal',
                    metadata: {
                        draftVersion: 1,
                        sentFrom: 'Earth Station Alpha',
                        earthTimeUTC: new Date().toISOString()
                    }
                };
            }

            // Simple AI processing of user message to build the JSON data structure
            if (message.toLowerCase().includes('priority') || message.toLowerCase().includes('urgent')) {
                this.currentMessageData.priority = 'high';
                this.addAIMessage('I\'ve marked this message as high priority. What else would you like to include in your message?');
            } else if (message.toLowerCase().includes('topic')) {
                const topicMatch = message.match(/topic[:\s]\s*([^\n]+)/i);
                if (topicMatch && topicMatch[1]) {
                    this.currentMessageData.topic = topicMatch[1].trim();
                    this.addAIMessage(`Topic set to "${this.currentMessageData.topic}". What's the main content of your message?`);
                }
            } else if (!this.currentMessageData.topic) {
                // Try to extract a topic from the message
                this.currentMessageData.topic = this.extractTopic(message);
                this.currentMessageData.content += message + '\n';
                this.addAIMessage(`I've started drafting your message about "${this.currentMessageData.topic}". Please continue providing details or say "send" when you're ready to transmit.`);
            } else {
                // Add to the content
                this.currentMessageData.content += message + '\n';
                this.addAIMessage('I\'ve added that to your message. Anything else you\'d like to include before sending? Say "send" when you\'re ready.');
            }

            // Update draft version
            this.currentMessageData.metadata.draftVersion++;
        }, 800);
    }

    extractTopic(message) {
        // A simple function to extract a likely topic from the message
        const sentences = message.split(/[.!?]\s/);
        if (sentences.length > 0) {
            const firstSentence = sentences[0].trim();
            const words = firstSentence.split(' ').filter(word => word.length > 3);
            if (words.length > 0) {
                return firstSentence.length > 30 ? firstSentence.substring(0, 30) + '...' : firstSentence;
            }
        }
        return 'General communication';
    }

    finalizeAndSendMessage() {
        if (!this.currentMessageData || !this.currentMessageData.content.trim()) {
            this.addAIMessage('There\'s no message content to send. Please tell me what you want to send to Mars first.');
            return;
        }

        // Clean up the content
        this.currentMessageData.content = this.currentMessageData.content.trim();
        this.currentMessageData.metadata.finalizedTimeUTC = new Date().toISOString();

        // Set transmission flags
        this.isComposing = false;
        this.isSending = true;

        // Show the transmission container
        this.transmissionContainer.classList.remove('hidden');

        // Format the JSON for display
        this.messagePayload.textContent = JSON.stringify(this.currentMessageData, null, 2);

        // Start the transmission sound
        this.transmissionSound.currentTime = 0;
        this.transmissionSound.play();

        // Start the transmission simulation
        this.startTransmission();
    }

    startTransmission() {
        // Calculate a random transmission time between 3-22 minutes (in seconds for demo)
        // Note: For demo purposes, we'll use 5-20 seconds instead of minutes
        const minSeconds = 5;
        const maxSeconds = 20;
        const transmissionSeconds = Math.floor(Math.random() * (maxSeconds - minSeconds + 1)) + minSeconds;
        const totalMilliseconds = transmissionSeconds * 1000;

        // Set the initial transmission time text
        this.updateTransmissionTimeText(transmissionSeconds);

        // Set up interval to update progress bar and time
        let elapsed = 0;
        const updateInterval = 100; // Update every 100ms

        this.transmissionTimer = setInterval(() => {
            elapsed += updateInterval;
            const progress = (elapsed / totalMilliseconds) * 100;
            this.progressBar.style.width = `${progress}%`;

            const remainingSeconds = Math.ceil((totalMilliseconds - elapsed) / 1000);
            this.updateTransmissionTimeText(remainingSeconds);

            if (elapsed >= totalMilliseconds) {
                this.completeTransmission();
            }
        }, updateInterval);

        this.addSystemMessage(`Transmission to Mars initiated. Estimated delivery time: ${transmissionSeconds} seconds.`);
    }

    updateTransmissionTimeText(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        this.transmissionTime.textContent = `Estimated time remaining: ${minutes}m ${remainingSeconds}s`;
    }

    async completeTransmission() {
        clearInterval(this.transmissionTimer);

        // Stop transmission sound and play success sound
        this.transmissionSound.pause();
        this.successSound.currentTime = 0;
        this.successSound.play();

        // Save the message to the database
        try {
            await this.room.collection('mars_message').create({
                ...this.currentMessageData,
                status: 'delivered',
                deliveredTimeUTC: new Date().toISOString()
            });

            this.addSystemMessage('Message successfully transmitted to Mars!');

            // Reset everything
            setTimeout(() => {
                this.transmissionContainer.classList.add('hidden');
                this.isSending = false;
                this.isComposing = true;
                this.currentMessageData = null;
                this.progressBar.style.width = '0%';

                this.addAIMessage('Your message has been delivered to Mars. Would you like to compose another message?');
            }, 2000);

        } catch (error) {
            console.error('Error saving message:', error);
            this.addSystemMessage('Error transmitting message. Please try again.');
            this.cancelTransmission();
        }
    }

    cancelTransmission() {
        if (this.transmissionTimer) {
            clearInterval(this.transmissionTimer);
        }

        // Stop the transmission sound
        this.transmissionSound.pause();

        this.transmissionContainer.classList.add('hidden');
        this.isSending = false;
        this.isComposing = true;
        this.progressBar.style.width = '0%';

        this.addSystemMessage('Transmission canceled.');
        this.addAIMessage('I\'ve canceled the transmission. Would you like to continue composing your message or start a new one?');
    }

    addUserMessage(message) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', 'user-message');
        messageElement.textContent = message;
        this.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    addAIMessage(message) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', 'ai-message');
        messageElement.textContent = message;
        this.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    addSystemMessage(message) {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message', 'system-message');
        messageElement.textContent = message;
        this.chatMessages.appendChild(messageElement);
        this.scrollToBottom();
    }

    scrollToBottom() {
        this.chatMessages.scrollTop = this.chatMessages.scrollHeight;
    }
}

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MarsMessenger();
});