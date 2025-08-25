class SAOGLRegister {
  constructor() {
    this.init();
  }

  init() {
    this.setupThemeToggle();
    this.setupPasswordToggles();
    this.setupFormValidation();
    this.setupFormSubmission();
    this.setupPasswordStrength();
    this.setupSocialLogin();
    this.loadTheme();
    this.setupFormEnhancements();
  }

  // Theme Management (reused from login)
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

  // Password Toggles
  setupPasswordToggles() {
    const passwordInput = document.getElementById('password');
    const passwordToggle = document.getElementById('passwordToggle');
    const confirmPasswordInput = document.getElementById('confirmPassword');
    const confirmPasswordToggle = document.getElementById('confirmPasswordToggle');

    this.setupPasswordToggle(passwordInput, passwordToggle);
    this.setupPasswordToggle(confirmPasswordInput, confirmPasswordToggle);
  }

  setupPasswordToggle(input, toggle) {
    toggle.addEventListener('click', () => {
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      toggle.textContent = isPassword ? '🙈' : '👁️';
      toggle.title = isPassword ? 'Hide Password' : 'Show Password';
    });
  }

  // Form Validation
  setupFormValidation() {
    const inputs = {
      firstName: document.getElementById('firstName'),
      lastName: document.getElementById('lastName'),
      email: document.getElementById('email'),
      password: document.getElementById('password'),
      confirmPassword: document.getElementById('confirmPassword'),
      role: document.getElementById('role'),
      agreeTerms: document.getElementById('agreeTerms')
    };

    // Add event listeners for real-time validation
    inputs.firstName.addEventListener('blur', () => this.validateFirstName());
    inputs.firstName.addEventListener('input', () => this.clearError('firstNameError'));

    inputs.lastName.addEventListener('blur', () => this.validateLastName());
    inputs.lastName.addEventListener('input', () => this.clearError('lastNameError'));

    inputs.email.addEventListener('blur', () => this.validateEmail());
    inputs.email.addEventListener('input', () => this.clearError('emailError'));

    inputs.password.addEventListener('blur', () => this.validatePassword());
    inputs.password.addEventListener('input', () => {
      this.clearError('passwordError');
      this.updatePasswordStrength();
    });

    inputs.confirmPassword.addEventListener('blur', () => this.validateConfirmPassword());
    inputs.confirmPassword.addEventListener('input', () => this.clearError('confirmPasswordError'));

    inputs.role.addEventListener('change', () => this.validateRole());

    inputs.agreeTerms.addEventListener('change', () => this.validateTerms());
  }

  validateFirstName() {
    const firstName = document.getElementById('firstName').value.trim();
    if (!firstName) {
      this.showError('firstNameError', 'First name is required');
      this.setInputState('firstName', 'invalid');
      return false;
    }
    if (firstName.length < 2) {
      this.showError('firstNameError', 'First name must be at least 2 characters');
      this.setInputState('firstName', 'invalid');
      return false;
    }
    this.clearError('firstNameError');
    this.setInputState('firstName', 'valid');
    return true;
  }

  validateLastName() {
    const lastName = document.getElementById('lastName').value.trim();
    if (!lastName) {
      this.showError('lastNameError', 'Last name is required');
      this.setInputState('lastName', 'invalid');
      return false;
    }
    if (lastName.length < 2) {
      this.showError('lastNameError', 'Last name must be at least 2 characters');
      this.setInputState('lastName', 'invalid');
      return false;
    }
    this.clearError('lastNameError');
    this.setInputState('lastName', 'valid');
    return true;
  }

  validateEmail() {
    const email = document.getElementById('email').value.trim();
    if (!email) {
      this.showError('emailError', 'Email address is required');
      this.setInputState('email', 'invalid');
      return false;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      this.showError('emailError', 'Please enter a valid email address');
      this.setInputState('email', 'invalid');
      return false;
    }
    
    this.clearError('emailError');
    this.setInputState('email', 'valid');
    return true;
  }

  validatePassword() {
    const password = document.getElementById('password').value;
    if (!password) {
      this.showError('passwordError', 'Password is required');
      this.setInputState('password', 'invalid');
      return false;
    }
    
    if (password.length < 8) {
      this.showError('passwordError', 'Password must be at least 8 characters');
      this.setInputState('password', 'invalid');
      return false;
    }

    // Check for complexity
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (!hasUpperCase || !hasLowerCase || !hasNumbers) {
      this.showError('passwordError', 'Password must contain uppercase, lowercase, and numbers');
      this.setInputState('password', 'invalid');
      return false;
    }
    
    this.clearError('passwordError');
    this.setInputState('password', 'valid');
    return true;
  }

  validateConfirmPassword() {
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    
    if (!confirmPassword) {
      this.showError('confirmPasswordError', 'Please confirm your password');
      this.setInputState('confirmPassword', 'invalid');
      return false;
    }
    
    if (password !== confirmPassword) {
      this.showError('confirmPasswordError', 'Passwords do not match');
      this.setInputState('confirmPassword', 'invalid');
      return false;
    }
    
    this.clearError('confirmPasswordError');
    this.setInputState('confirmPassword', 'valid');
    return true;
  }

  validateRole() {
    const role = document.getElementById('role').value;
    if (!role) {
      this.showError('roleError', 'Please select your role');
      this.setInputState('role', 'invalid');
      return false;
    }
    
    this.clearError('roleError');
    this.setInputState('role', 'valid');
    return true;
  }

  validateTerms() {
    const agreeTerms = document.getElementById('agreeTerms').checked;
    if (!agreeTerms) {
      this.showError('agreeTermsError', 'You must agree to the terms and conditions');
      return false;
    }
    
    this.clearError('agreeTermsError');
    return true;
  }

  setInputState(inputId, state) {
    const input = document.getElementById(inputId);
    input.classList.remove('valid', 'invalid');
    if (state) {
      input.classList.add(state);
    }
  }

  showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.style.opacity = '1';
    }
  }

  clearError(elementId) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
      errorElement.textContent = '';
      errorElement.style.opacity = '0';
    }
  }

  // Password Strength Indicator
  setupPasswordStrength() {
    const passwordInput = document.getElementById('password');
    passwordInput.addEventListener('input', () => this.updatePasswordStrength());
  }

  updatePasswordStrength() {
    const password = document.getElementById('password').value;
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');
    
    if (!password) {
      strengthFill.className = 'strength-fill';
      strengthText.textContent = 'Password strength';
      strengthText.className = 'strength-text';
      return;
    }

    let score = 0;
    let feedback = [];

    // Length check
    if (password.length >= 8) score += 1;
    else feedback.push('8+ characters');

    // Character variety checks
    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('lowercase');

    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('uppercase');

    if (/\d/.test(password)) score += 1;
    else feedback.push('numbers');

    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;
    else feedback.push('special characters');

    // Update UI based on score
    const levels = ['weak', 'weak', 'fair', 'good', 'strong'];
    const messages = [
      'Very weak',
      'Weak',
      'Fair',
      'Good',
      'Strong'
    ];

    const level = levels[Math.min(score, 4)];
    const message = messages[Math.min(score, 4)];

    strengthFill.className = `strength-fill ${level}`;
    strengthText.className = `strength-text ${level}`;
    strengthText.textContent = message;

    if (feedback.length > 0 && score < 4) {
      strengthText.textContent += ` (needs: ${feedback.join(', ')})`;
    }
  }

  // Form Submission
  setupFormSubmission() {
    const form = document.getElementById('registerForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      await this.handleRegistration();
    });
  }

  async handleRegistration() {
    // Validate all fields
    const validations = [
      this.validateFirstName(),
      this.validateLastName(),
      this.validateEmail(),
      this.validatePassword(),
      this.validateConfirmPassword(),
      this.validateRole(),
      this.validateTerms()
    ];

    if (!validations.every(v => v)) {
      return;
    }

    const registerButton = document.getElementById('registerButton');
    const buttonText = registerButton.querySelector('.button-text');
    const spinner = registerButton.querySelector('.button-spinner');

    // Show loading state
    registerButton.classList.add('loading');
    registerButton.disabled = true;
    buttonText.textContent = 'Creating Account...';
    spinner.style.display = 'block';

    try {
      // Simulate API call
      await this.simulateRegistration();
      
      // Success state
      registerButton.classList.remove('loading');
      registerButton.classList.add('success');
      buttonText.textContent = 'Account Created!';
      spinner.style.display = 'none';
      
      // Show success message and redirect
      setTimeout(() => {
        this.showSuccessMessage();
      }, 1000);
      
    } catch (error) {
      // Error state
      registerButton.classList.remove('loading');
      registerButton.disabled = false;
      buttonText.textContent = 'Create Account';
      spinner.style.display = 'none';
      
      this.showError('emailError', error.message);
    }
  }

  async simulateRegistration() {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const email = document.getElementById('email').value.trim();
    
    // Simulate email already exists check
    const existingEmails = ['test@example.com', 'admin@saogl.com'];
    if (existingEmails.includes(email)) {
      throw new Error('An account with this email already exists');
    }
    
    // Simulate successful registration
    const registrationData = {
      firstName: document.getElementById('firstName').value.trim(),
      lastName: document.getElementById('lastName').value.trim(),
      email: email,
      role: document.getElementById('role').value,
      newsletter: document.getElementById('newsletter').checked,
      registrationTime: new Date().toISOString()
    };
    
    // Store registration data
    localStorage.setItem('saogl_registration', JSON.stringify(registrationData));
  }

  showSuccessMessage() {
    const loginCard = document.querySelector('.login-card');
    loginCard.innerHTML = `
      <div class="login-card-header">
        <div class="login-logo">
          <div class="avatar avatar-lg" style="background: linear-gradient(135deg, #10b981, #059669); color: white;">✓</div>
        </div>
        <h2 class="login-title">Welcome to SAOGL!</h2>
        <p class="login-subtitle">Your account has been created successfully</p>
      </div>
      <div style="text-align: center; padding: 2rem 0;">
        <p style="color: rgb(var(--text)); margin-bottom: 2rem;">
          We've sent a verification email to your inbox. Please check your email and click the verification link to activate your account.
        </p>
        <a href="login.html" class="login-button" style="display: inline-block; text-decoration: none; text-align: center;">
          Continue to Sign In
        </a>
      </div>
    `;
  }

  // Social Login
  setupSocialLogin() {
    const googleButton = document.querySelector('.google-button');
    const microsoftButton = document.querySelector('.microsoft-button');

    googleButton.addEventListener('click', () => {
      this.handleSocialRegistration('google');
    });

    microsoftButton.addEventListener('click', () => {
      this.handleSocialRegistration('microsoft');
    });
  }

  async handleSocialRegistration(provider) {
    const button = document.querySelector(`.${provider}-button`);
    const originalText = button.innerHTML;
    
    button.innerHTML = `
      <div class="button-spinner" style="display: block; width: 16px; height: 16px;"></div>
      <span>Connecting...</span>
    `;
    button.disabled = true;

    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      window.location.href = 'index.html';
    } catch (error) {
      button.innerHTML = originalText;
      button.disabled = false;
    }
  }

  // Form Enhancements
  setupFormEnhancements() {
    this.setupFloatingLabels();
    this.setupKeyboardShortcuts();
    this.setupInputAnimations();
  }

  setupFloatingLabels() {
    const inputs = document.querySelectorAll('.form-input');
    
    inputs.forEach(input => {
      const updateLabel = () => {
        const label = document.querySelector(`label[for="${input.id}"]`);
        if (label) {
          if (input.value || input === document.activeElement) {
            label.style.transform = 'translateY(-1.5rem) scale(0.85)';
            label.style.color = 'rgb(var(--brand-600))';
          } else {
            label.style.transform = 'translateY(0) scale(1)';
            label.style.color = 'rgb(var(--text))';
          }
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
        input.style.transform = 'translateY(-1px)';
      });
      
      input.addEventListener('blur', () => {
        input.style.transform = 'translateY(0)';
      });
    });
  }

  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + Enter to submit form
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        document.getElementById('registerForm').dispatchEvent(new Event('submit'));
      }
    });
  }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
  const register = new SAOGLRegister();
  
  console.log('SAOGL Registration initialized');
  console.log('Keyboard shortcuts: Ctrl+Enter (submit)');
});

// Add interactive polish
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
  const buttons = document.querySelectorAll('.login-button, .social-button');
  buttons.forEach(button => {
    button.addEventListener('click', function(e) {
      if (this.disabled) return;
      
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
});