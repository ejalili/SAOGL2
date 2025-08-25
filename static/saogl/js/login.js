class SAOGLLogin {
  constructor() {
    this.init();
  }

  init() {
    this.setupThemeToggle();
    this.setupPasswordToggle();
    this.setupFormValidation();
    this.setupFormSubmission();
    this.setupDemoButton();
    this.loadTheme();
    this.setupSocialLogin();
  }

  // Theme Management (reused from main app)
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

  // Password Toggle
  setupPasswordToggle() {
    const passwordInput = document.getElementById('password');
    const passwordToggle = document.getElementById('passwordToggle');

    passwordToggle.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      passwordToggle.textContent = isPassword ? '🙈' : '👁️';
      passwordToggle.title = isPassword ? 'Hide Password' : 'Show Password';
    });
  }

  // Form Validation
  setupFormValidation() {
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');

    emailInput.addEventListener('blur', () => this.validateEmail());
    emailInput.addEventListener('input', () => this.clearError('emailError'));
    
    passwordInput.addEventListener('blur', () => this.validatePassword());
    passwordInput.addEventListener('input', () => this.clearError('passwordError'));
  }

  validateEmail() {
    const email = document.getElementById('email').value.trim();
    const emailError = document.getElementById('emailError');
    
    if (!email) {
      this.showError('emailError', 'Email address is required');
      return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      this.showError('emailError', 'Please enter a valid email address');
      return false;
    }
    
    this.clearError('emailError');
    return true;
  }

  validatePassword() {
    const password = document.getElementById('password').value;
    const passwordError = document.getElementById('passwordError');
    
    if (!password) {
      this.showError('passwordError', 'Password is required');
      return false;
    }
    
    if (password.length < 6) {
      this.showError('passwordError', 'Password must be at least 6 characters');
      return false;
    }
    
    this.clearError('passwordError');
    return true;
  }

  showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = message;
    errorElement.style.opacity = '1';
  }

  clearError(elementId) {
    const errorElement = document.getElementById(elementId);
    errorElement.textContent = '';
    errorElement.style.opacity = '0';
  }

  // Form Submission
  setupFormSubmission() {
    const form = document.getElementById('loginForm');
    const loginButton = document.getElementById('loginButton');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const isEmailValid = this.validateEmail();
      const isPasswordValid = this.validatePassword();
      
      if (!isEmailValid || !isPasswordValid) {
        return;
      }

      await this.handleLogin();
    });
  }

  async handleLogin() {
    const loginButton = document.getElementById('loginButton');
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;

    // Show loading state
    loginButton.classList.add('loading');
    loginButton.disabled = true;

    try {
      // Simulate API call
      await this.simulateLogin(email, password, rememberMe);
      
      // Success - redirect to main app
      this.showSuccessMessage();
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1500);
      
    } catch (error) {
      this.showError('passwordError', error.message);
    } finally {
      // Hide loading state
      loginButton.classList.remove('loading');
      loginButton.disabled = false;
    }
  }

  async simulateLogin(email, password, rememberMe) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Demo credentials
    const validCredentials = [
      { email: 'demo@saogl.com', password: 'demo123' },
      { email: 'student@saogl.com', password: 'student123' },
      { email: 'coach@saogl.com', password: 'coach123' }
    ];
    
    const isValid = validCredentials.some(cred => 
      cred.email === email && cred.password === password
    );
    
    if (!isValid) {
      throw new Error('Invalid email or password. Try demo@saogl.com / demo123');
    }
    
    // Store login state
    const loginData = {
      email,
      rememberMe,
      loginTime: new Date().toISOString()
    };
    
    if (rememberMe) {
      localStorage.setItem('saogl_login', JSON.stringify(loginData));
    } else {
      sessionStorage.setItem('saogl_login', JSON.stringify(loginData));
    }
  }

  showSuccessMessage() {
    const loginButton = document.getElementById('loginButton');
    const buttonText = loginButton.querySelector('.button-text');
    
    buttonText.textContent = 'Success! Redirecting...';
    loginButton.style.backgroundColor = 'rgb(34, 197, 94)';
  }

  // Demo Button
  setupDemoButton() {
    const demoButton = document.getElementById('demoButton');
    
    demoButton.addEventListener('click', () => {
      // Auto-fill demo credentials
      document.getElementById('email').value = 'demo@saogl.com';
      document.getElementById('password').value = 'demo123';
      document.getElementById('rememberMe').checked = false;
      
      // Trigger form submission
      document.getElementById('loginForm').dispatchEvent(new Event('submit'));
    });
  }

  // Social Login
  setupSocialLogin() {
    const googleButton = document.querySelector('.google-button');
    const microsoftButton = document.querySelector('.microsoft-button');

    googleButton.addEventListener('click', () => {
      this.handleSocialLogin('google');
    });

    microsoftButton.addEventListener('click', () => {
      this.handleSocialLogin('microsoft');
    });
  }

  async handleSocialLogin(provider) {
    const button = document.querySelector(`.${provider}-button`);
    const originalText = button.innerHTML;
    
    // Show loading state
    button.innerHTML = `
      <div class="button-spinner" style="display: block; width: 16px; height: 16px;"></div>
      <span>Connecting...</span>
    `;
    button.disabled = true;

    try {
      // Simulate social login
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // For demo purposes, redirect to main app
      window.location.href = 'index.html';
      
    } catch (error) {
      console.error(`${provider} login failed:`, error);
      button.innerHTML = originalText;
      button.disabled = false;
    }
  }

  // Auto-login check
  checkAutoLogin() {
    const savedLogin = localStorage.getItem('saogl_login') || 
                      sessionStorage.getItem('saogl_login');
    
    if (savedLogin) {
      const loginData = JSON.parse(savedLogin);
      const loginTime = new Date(loginData.loginTime);
      const now = new Date();
      const hoursSinceLogin = (now - loginTime) / (1000 * 60 * 60);
      
      // Auto-login if less than 24 hours for localStorage or session is still valid
      if ((loginData.rememberMe && hoursSinceLogin < 24) || 
          (!loginData.rememberMe && sessionStorage.getItem('saogl_login'))) {
        
        // Show auto-login message and redirect
        this.showAutoLoginMessage(loginData.email);
        setTimeout(() => {
          window.location.href = 'index.html';
        }, 2000);
      }
    }
  }

  showAutoLoginMessage(email) {
    const loginCard = document.querySelector('.login-card');
    loginCard.innerHTML = `
      <div class="login-card-header">
        <div class="login-logo">
          <div class="avatar avatar-lg">S</div>
        </div>
        <h2 class="login-title">Welcome Back!</h2>
        <p class="login-subtitle">Signing you in as ${email}</p>
      </div>
      <div style="text-align: center; padding: 2rem 0;">
        <div class="button-spinner" style="display: inline-block; width: 32px; height: 32px; border-width: 3px;"></div>
        <p style="margin-top: 1rem; color: rgb(var(--muted));">Redirecting to your workspace...</p>
      </div>
    `;
  }
}

// Enhanced form interactions
class FormEnhancements {
  constructor() {
    this.setupFloatingLabels();
    this.setupInputAnimations();
    this.setupKeyboardShortcuts();
  }

  setupFloatingLabels() {
    const inputs = document.querySelectorAll('.form-input');
    
    inputs.forEach(input => {
      const updateLabel = () => {
        const label = document.querySelector(`label[for="${input.id}"]`);
        if (input.value || input === document.activeElement) {
          label.style.transform = 'translateY(-1.5rem) scale(0.85)';
          label.style.color = 'rgb(var(--brand-600))';
        } else {
          label.style.transform = 'translateY(0) scale(1)';
          label.style.color = 'rgb(var(--text))';
        }
      };

      input.addEventListener('focus', updateLabel);
      input.addEventListener('blur', updateLabel);
      input.addEventListener('input', updateLabel);
      
      // Initial state
      updateLabel();
    });
  }

  setupInputAnimations() {
    const inputs = document.querySelectorAll('.form-input');
    
    inputs.forEach(input => {
      input.addEventListener('focus', () => {
        input.parentElement.style.transform = 'scale(1.02)';
      });
      
      input.addEventListener('blur', () => {
        input.parentElement.style.transform = 'scale(1)';
      });
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Alt + D for demo login
      if (e.altKey && e.key === 'd') {
        e.preventDefault();
        document.getElementById('demoButton').click();
      }
      
      // Ctrl/Cmd + Enter to submit form
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('loginForm').dispatchEvent(new Event('submit'));
      }
    });
  }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  const login = new SAOGLLogin();
  const enhancements = new FormEnhancements();
  
  // Check for auto-login after a short delay
  setTimeout(() => {
    login.checkAutoLogin();
  }, 500);
  
  console.log('SAOGL Login initialized');
  console.log('Demo credentials: demo@saogl.com / demo123');
  console.log('Keyboard shortcuts: Alt+D (demo), Ctrl+Enter (submit)');
});

// Add some interactive polish
document.addEventListener('DOMContentLoaded', () => {
  // Animate elements on load
  const animatedElements = document.querySelectorAll('.login-card, .demo-card');
  animatedElements.forEach((element, index) => {
    element.style.opacity = '0';
    element.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
      element.style.transition = 'all 0.6s ease-out';
      element.style.opacity = '1';
      element.style.transform = 'translateY(0)';
    }, index * 200);
  });

  // Add ripple effect to buttons
  const buttons = document.querySelectorAll('.login-button, .demo-button, .social-button');
  buttons.forEach(button => {
    button.addEventListener('click', function(e) {
      const ripple = document.createElement('span');
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      
      ripple.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        left: ${x}px;
        top: ${y}px;
        background: rgba(255, 255, 255, 0.3);
        border-radius: 50%;
        transform: scale(0);
        animation: ripple 0.6s ease-out;
        pointer-events: none;
      `;
      
      this.style.position = 'relative';
      this.style.overflow = 'hidden';
      this.appendChild(ripple);
      
      setTimeout(() => ripple.remove(), 600);
    });
  });

  // Add CSS for ripple animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes ripple {
      to {
        transform: scale(2);
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
});