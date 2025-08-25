class SAOGLChat {
  constructor() {
    this.init();
  }

  init() {
    this.setupThemeToggle();
    this.setupMessageSending();
    this.setupTextareaResize();
    this.loadTheme();
  }

  // Theme Management
  setupThemeToggle() {
    const darkToggle = document.getElementById('toggle-dark');
    const calmToggle = document.getElementById('toggle-calm');
    const html = document.documentElement;

    darkToggle.addEventListener('click', () => {
      const isDark = html.classList.contains('dark');
      if (isDark) {
        html.classList.remove('dark');
        this.saveTheme('light');
      } else {
        html.classList.add('dark');
        this.saveTheme('dark');
      }
    });

    calmToggle.addEventListener('click', () => {
      html.classList.toggle('calm');
      // Calm mode doesn't persist according to spec
    });
  }

  saveTheme(theme) {
    localStorage.setItem('sao_gl_theme', theme);
  }

  loadTheme() {
    const savedTheme = localStorage.getItem('sao_gl_theme');
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    }
  }

  // Message Sending
  setupMessageSending() {
    this.setupMessageTarget('group-input', 'group-send', 'group-message-list');
    this.setupMessageTarget('ps-input', 'ps-send', 'ps-message-list');
  }

  setupMessageTarget(inputId, buttonId, listId) {
    const input = document.getElementById(inputId);
    const button = document.getElementById(buttonId);
    const list = document.getElementById(listId);

    if (!input || !button || !list) return;

    const sendMessage = () => {
      const text = input.value.trim();
      if (!text) return;

      const message = this.createMessage({
        author: 'Moon',
        time: this.getCurrentTime(),
        variant: 'self',
        text: text
      });

      list.appendChild(message);
      input.value = '';
      this.adjustTextareaHeight(input);
      this.scrollToBottom(list);
    };

    button.addEventListener('click', sendMessage);
    
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  createMessage({ author, time, variant, text, badge = null }) {
    const li = document.createElement('li');
    li.className = `message message-${variant}`;

    const avatarLetter = author.charAt(0).toUpperCase();
    const bubbleClass = `bubble-${variant}`;
    
    let badgeHtml = '';
    if (badge) {
      badgeHtml = `<span class="message-badge">${badge}</span>`;
    }

    li.innerHTML = `
      <div class="message-content">
        <div class="avatar avatar-md">${avatarLetter}</div>
        <div class="message-details">
          <div class="message-meta">
            <span class="message-author">${author}</span>
            <span class="message-time">${time}</span>
            ${badgeHtml}
          </div>
          <div class="message-bubble ${bubbleClass}">
            ${this.escapeHtml(text)}
          </div>
        </div>
      </div>
    `;

    return li;
  }

  getCurrentTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  scrollToBottom(element) {
    // Check if user is near bottom before auto-scrolling
    const isNearBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 100;
    if (isNearBottom) {
      setTimeout(() => {
        element.scrollTop = element.scrollHeight;
      }, 0);
    }
  }

  // Textarea Auto-resize
  setupTextareaResize() {
    const textareas = document.querySelectorAll('.composer-textarea');
    textareas.forEach(textarea => {
      textarea.addEventListener('input', () => {
        this.adjustTextareaHeight(textarea);
      });
    });
  }

  adjustTextareaHeight(textarea) {
    textarea.style.height = 'auto';
    const scrollHeight = textarea.scrollHeight;
    const maxHeight = 120; // Max 5 lines approximately
    
    if (scrollHeight <= maxHeight) {
      textarea.style.height = scrollHeight + 'px';
    } else {
      textarea.style.height = maxHeight + 'px';
    }
  }

  // Room Selection (for future enhancement)
  setupRoomSelection() {
    const roomItems = document.querySelectorAll('.room-item');
    roomItems.forEach(room => {
      room.addEventListener('click', () => {
        // Remove active class from all rooms
        roomItems.forEach(r => r.classList.remove('active'));
        // Add active class to clicked room
        room.classList.add('active');
        
        // Update panel title
        const roomTitle = room.querySelector('.room-title').textContent;
        const groupHeading = document.getElementById('group-heading');
        if (groupHeading) {
          groupHeading.textContent = roomTitle;
        }
      });

      // Keyboard support
      room.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          room.click();
        }
      });
    });
  }
}

// Demo functionality for typing indicators
class TypingDemo {
  constructor() {
    this.setupDemoResponses();
  }

  setupDemoResponses() {
    // Simulate responses after user sends messages
    const groupList = document.getElementById('group-message-list');
    const psList = document.getElementById('ps-message-list');
    
    if (groupList) {
      this.observeNewMessages(groupList, this.getGroupResponses());
    }
    
    if (psList) {
      this.observeNewMessages(psList, this.getPersonalResponses());
    }
  }

  observeNewMessages(list, responses) {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          const addedMessage = mutation.addedNodes[0];
          if (addedMessage.classList && addedMessage.classList.contains('message-self')) {
            // User sent a message, simulate response after delay
            this.simulateResponse(list, responses);
          }
        }
      });
    });

    observer.observe(list, { childList: true });
  }

  simulateResponse(list, responses) {
    const randomResponse = responses[Math.floor(Math.random() * responses.length)];
    
    setTimeout(() => {
      const chat = new SAOGLChat();
      const message = chat.createMessage(randomResponse);
      list.appendChild(message);
      chat.scrollToBottom(list);
    }, 1000 + Math.random() * 2000); // Random delay 1-3 seconds
  }

  getGroupResponses() {
    return [
      {
        author: 'Coach',
        time: this.getCurrentTime(),
        variant: 'agent',
        text: 'That\'s a great point! Let\'s discuss this further.',
        badge: 'Support'
      },
      {
        author: 'Naser',
        time: this.getCurrentTime(),
        variant: 'other',
        text: 'I agree with what you\'re saying.'
      },
      {
        author: 'Coach',
        time: this.getCurrentTime(),
        variant: 'agent',
        text: 'Would you like me to help facilitate this discussion?',
        badge: 'Support'
      }
    ];
  }

  getPersonalResponses() {
    return [
      {
        author: 'Personal Support',
        time: this.getCurrentTime(),
        variant: 'agent',
        text: 'I understand how you\'re feeling. Take your time.'
      },
      {
        author: 'Personal Support',
        time: this.getCurrentTime(),
        variant: 'agent',
        text: 'Would you like to try a breathing exercise together?'
      },
      {
        author: 'Personal Support',
        time: this.getCurrentTime(),
        variant: 'agent',
        text: 'Remember, it\'s okay to feel overwhelmed sometimes.'
      }
    ];
  }

  getCurrentTime() {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  const chat = new SAOGLChat();
  const demo = new TypingDemo();
  
  // Add room selection functionality
  chat.setupRoomSelection();
  
  console.log('SAOGL Home initialized');
});

// Add some additional interactive features
document.addEventListener('DOMContentLoaded', () => {
  // Add subtle animation to room items
  const roomItems = document.querySelectorAll('.room-item');
  roomItems.forEach((item, index) => {
    item.style.animationDelay = `${index * 0.1}s`;
    item.classList.add('animate-in');
  });

  // Add focus management for better accessibility
  const textareas = document.querySelectorAll('.composer-textarea');
  textareas.forEach(textarea => {
    textarea.addEventListener('focus', () => {
      textarea.parentElement.classList.add('focused');
    });
    
    textarea.addEventListener('blur', () => {
      textarea.parentElement.classList.remove('focused');
    });
  });
});