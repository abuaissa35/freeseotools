/**
 * Google Play Store Download Website - Main JavaScript
 * Author: Claude
 * Description: Comprehensive functionality for Arabic RTL website
 */

// =====================================================
// Utility Functions
// =====================================================

/**
 * Get element(s) from DOM
 */
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

/**
 * Add event listener to elements
 */
const on = (selector, event, handler) => {
  const elements = typeof selector === 'string' ? $$(selector) : [selector];
  elements.forEach(el => el && el.addEventListener(event, handler));
};

/**
 * Toggle class on element
 */
const toggleClass = (element, className) => {
  element && element.classList.toggle(className);
};

/**
 * Add class to element
 */
const addClass = (element, className) => {
  element && element.classList.add(className);
};

/**
 * Remove class from element
 */
const removeClass = (element, className) => {
  element && element.classList.remove(className);
};

/**
 * Check if element has class
 */
const hasClass = (element, className) => {
  return element && element.classList.contains(className);
};

/**
 * LocalStorage helpers
 */
const storage = {
  get: (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return localStorage.getItem(key);
    }
  },
  set: (key, value) => {
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  },
  remove: (key) => {
    localStorage.removeItem(key);
  }
};

/**
 * Debounce function
 */
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// =====================================================
// Theme Management
// =====================================================

class ThemeManager {
  constructor() {
    this.themeToggleBtn = $('.theme-toggle');
    this.currentTheme = storage.get('theme') || 'light';
    this.init();
  }

  init() {
    this.applyTheme(this.currentTheme);
    this.themeToggleBtn && on(this.themeToggleBtn, 'click', () => this.toggleTheme());
  }

  applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    this.currentTheme = theme;
    storage.set('theme', theme);
    this.updateIcon();
  }

  toggleTheme() {
    const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
    this.applyTheme(newTheme);
  }

  updateIcon() {
    if (this.themeToggleBtn) {
      this.themeToggleBtn.innerHTML = this.currentTheme === 'light'
        ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>'
        : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
    }
  }
}

// =====================================================
// Mobile Menu
// =====================================================

class MobileMenu {
  constructor() {
    this.menuToggle = $('.mobile-menu-toggle');
    this.navMenu = $('.nav-menu');
    this.init();
  }

  init() {
    this.menuToggle && on(this.menuToggle, 'click', () => this.toggle());

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (this.navMenu && hasClass(this.navMenu, 'active')) {
        if (!this.navMenu.contains(e.target) && !this.menuToggle.contains(e.target)) {
          this.close();
        }
      }
    });

    // Close menu when clicking on a link
    if (this.navMenu) {
      $$('.nav-menu a').forEach(link => {
        on(link, 'click', () => this.close());
      });
    }
  }

  toggle() {
    toggleClass(this.navMenu, 'active');
    this.updateIcon();
  }

  close() {
    removeClass(this.navMenu, 'active');
    this.updateIcon();
  }

  updateIcon() {
    if (this.menuToggle) {
      this.menuToggle.innerHTML = hasClass(this.navMenu, 'active')
        ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
        : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';
    }
  }
}

// =====================================================
// Scroll Effects
// =====================================================

class ScrollEffects {
  constructor() {
    this.header = $('.header');
    this.backToTopBtn = $('.back-to-top');
    this.init();
  }

  init() {
    window.addEventListener('scroll', debounce(() => {
      this.handleHeaderScroll();
      this.handleBackToTop();
    }, 100));

    this.backToTopBtn && on(this.backToTopBtn, 'click', () => this.scrollToTop());
  }

  handleHeaderScroll() {
    if (this.header) {
      if (window.scrollY > 50) {
        addClass(this.header, 'scrolled');
      } else {
        removeClass(this.header, 'scrolled');
      }
    }
  }

  handleBackToTop() {
    if (this.backToTopBtn) {
      if (window.scrollY > 300) {
        addClass(this.backToTopBtn, 'visible');
      } else {
        removeClass(this.backToTopBtn, 'visible');
      }
    }
  }

  scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }
}

// =====================================================
// Smooth Scroll Navigation
// =====================================================

class SmoothScroll {
  constructor() {
    this.init();
  }

  init() {
    $$('a[href^="#"]').forEach(anchor => {
      on(anchor, 'click', (e) => {
        const href = anchor.getAttribute('href');
        if (href === '#') return;

        e.preventDefault();
        const target = $(href);
        if (target) {
          const headerOffset = 100;
          const elementPosition = target.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      });
    });
  }
}

// =====================================================
// Counter Animation
// =====================================================

class CounterAnimation {
  constructor() {
    this.counters = $$('.stat-number[data-count]');
    this.animated = new Set();
    this.init();
  }

  init() {
    if (this.counters.length === 0) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !this.animated.has(entry.target)) {
          this.animateCounter(entry.target);
          this.animated.add(entry.target);
        }
      });
    }, { threshold: 0.5 });

    this.counters.forEach(counter => observer.observe(counter));
  }

  animateCounter(element) {
    const target = parseInt(element.getAttribute('data-count'));
    const duration = 2000;
    const increment = target / (duration / 16);
    let current = 0;

    const updateCounter = () => {
      current += increment;
      if (current < target) {
        element.textContent = Math.ceil(current).toLocaleString('ar-EG');
        requestAnimationFrame(updateCounter);
      } else {
        element.textContent = target.toLocaleString('ar-EG');
      }
    };

    updateCounter();
  }
}

// =====================================================
// FAQ Accordion
// =====================================================

class FAQAccordion {
  constructor() {
    this.faqItems = $$('.faq-item');
    this.init();
  }

  init() {
    this.faqItems.forEach(item => {
      const question = item.querySelector('.faq-question');
      on(question, 'click', () => this.toggle(item));
    });
  }

  toggle(item) {
    const isActive = hasClass(item, 'active');

    // Close all items
    this.faqItems.forEach(faqItem => {
      removeClass(faqItem, 'active');
      const answer = faqItem.querySelector('.faq-answer');
      if (answer) answer.style.maxHeight = null;
    });

    // Open clicked item if it wasn't active
    if (!isActive) {
      addClass(item, 'active');
      const answer = item.querySelector('.faq-answer');
      if (answer) {
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    }
  }
}

// =====================================================
// Form Validation
// =====================================================

class FormValidator {
  constructor(formSelector) {
    this.form = $(formSelector);
    this.init();
  }

  init() {
    if (!this.form) return;

    on(this.form, 'submit', (e) => {
      e.preventDefault();
      if (this.validate()) {
        this.submit();
      }
    });

    // Real-time validation
    const inputs = this.form.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
      on(input, 'blur', () => this.validateField(input));
      on(input, 'input', () => this.clearError(input));
    });
  }

  validate() {
    let isValid = true;
    const inputs = this.form.querySelectorAll('[required]');

    inputs.forEach(input => {
      if (!this.validateField(input)) {
        isValid = false;
      }
    });

    return isValid;
  }

  validateField(input) {
    const value = input.value.trim();
    const type = input.type;
    let isValid = true;
    let message = '';

    // Clear previous errors
    this.clearError(input);

    // Required validation
    if (input.hasAttribute('required') && !value) {
      isValid = false;
      message = 'هذا الحقل مطلوب';
    }

    // Email validation
    if (type === 'email' && value) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        isValid = false;
        message = 'يرجى إدخال بريد إلكتروني صحيح';
      }
    }

    // Phone validation
    if (input.name === 'phone' && value) {
      const phoneRegex = /^[0-9+\-\s()]+$/;
      if (!phoneRegex.test(value)) {
        isValid = false;
        message = 'يرجى إدخال رقم هاتف صحيح';
      }
    }

    // Min length validation
    const minLength = input.getAttribute('minlength');
    if (minLength && value.length < minLength) {
      isValid = false;
      message = `يجب أن يحتوي على ${minLength} أحرف على الأقل`;
    }

    if (!isValid) {
      this.showError(input, message);
    }

    return isValid;
  }

  showError(input, message) {
    const formGroup = input.closest('.form-group');
    if (!formGroup) return;

    let errorElement = formGroup.querySelector('.form-error');
    if (!errorElement) {
      errorElement = document.createElement('div');
      errorElement.className = 'form-error';
      formGroup.appendChild(errorElement);
    }

    errorElement.textContent = message;
    input.style.borderColor = 'var(--danger-color)';
  }

  clearError(input) {
    const formGroup = input.closest('.form-group');
    if (!formGroup) return;

    const errorElement = formGroup.querySelector('.form-error');
    if (errorElement) {
      errorElement.remove();
    }
    input.style.borderColor = '';
  }

  async submit() {
    const formData = new FormData(this.form);
    const data = Object.fromEntries(formData);

    // Show loading state
    const submitBtn = this.form.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading"></span> جاري الإرسال...';

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Show success message
      this.showSuccess('تم إرسال الرسالة بنجاح! سنتواصل معك قريباً.');
      this.form.reset();
    } catch (error) {
      this.showSuccess('حدث خطأ أثناء الإرسال. يرجى المحاولة مرة أخرى.');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  showSuccess(message) {
    let successElement = this.form.querySelector('.form-success');
    if (!successElement) {
      successElement = document.createElement('div');
      successElement.className = 'form-success';
      this.form.insertBefore(successElement, this.form.firstChild);
    }

    successElement.textContent = message;

    setTimeout(() => {
      successElement.remove();
    }, 5000);
  }
}

// =====================================================
// Search Functionality
// =====================================================

class SearchFilter {
  constructor() {
    this.searchInput = $('.search-input');
    this.items = $$('.blog-card, .alternative-card');
    this.init();
  }

  init() {
    if (!this.searchInput) return;

    on(this.searchInput, 'input', debounce((e) => {
      this.filter(e.target.value);
    }, 300));
  }

  filter(query) {
    const searchTerm = query.trim().toLowerCase();

    this.items.forEach(item => {
      const title = item.querySelector('.blog-title, .alternative-info h3');
      const description = item.querySelector('.blog-excerpt, .alternative-info p');

      const titleText = title ? title.textContent.toLowerCase() : '';
      const descText = description ? description.textContent.toLowerCase() : '';

      if (titleText.includes(searchTerm) || descText.includes(searchTerm) || searchTerm === '') {
        item.style.display = '';
        addClass(item, 'fade-in');
      } else {
        item.style.display = 'none';
      }
    });

    // Show "no results" message
    const visibleItems = Array.from(this.items).filter(item => item.style.display !== 'none');
    this.showNoResults(visibleItems.length === 0);
  }

  showNoResults(show) {
    let noResultsMsg = $('.no-results-message');

    if (show && !noResultsMsg) {
      noResultsMsg = document.createElement('div');
      noResultsMsg.className = 'no-results-message text-center py-5';
      noResultsMsg.innerHTML = '<h3>لم يتم العثور على نتائج</h3><p>حاول البحث بكلمات مختلفة</p>';
      const container = $('.blog-grid, .alternative-cards');
      if (container) {
        container.parentElement.appendChild(noResultsMsg);
      }
    } else if (!show && noResultsMsg) {
      noResultsMsg.remove();
    }
  }
}

// =====================================================
// Category Filter
// =====================================================

class CategoryFilter {
  constructor() {
    this.categoryPills = $$('.category-pill');
    this.blogCards = $$('.blog-card');
    this.init();
  }

  init() {
    this.categoryPills.forEach(pill => {
      on(pill, 'click', () => this.filter(pill));
    });
  }

  filter(selectedPill) {
    const category = selectedPill.getAttribute('data-category');

    // Update active state
    this.categoryPills.forEach(pill => removeClass(pill, 'active'));
    addClass(selectedPill, 'active');

    // Filter cards
    this.blogCards.forEach(card => {
      const cardCategory = card.getAttribute('data-category');

      if (category === 'all' || cardCategory === category) {
        card.style.display = '';
        addClass(card, 'fade-in');
      } else {
        card.style.display = 'none';
      }
    });
  }
}

// =====================================================
// Download Button Handler
// =====================================================

class DownloadHandler {
  constructor() {
    this.downloadBtns = $$('.download-btn, .btn-download');
    this.init();
  }

  init() {
    this.downloadBtns.forEach(btn => {
      on(btn, 'click', (e) => this.handleDownload(e, btn));
    });
  }

  handleDownload(e, btn) {
    e.preventDefault();

    // Get download info
    const version = btn.getAttribute('data-version') || 'أحدث إصدار';
    const deviceType = btn.getAttribute('data-device') || 'Android';

    // Show confirmation modal
    this.showConfirmation(version, deviceType, btn);
  }

  showConfirmation(version, deviceType, btn) {
    const modal = this.createModal(version, deviceType);
    document.body.appendChild(modal);

    // Add event listeners
    const confirmBtn = modal.querySelector('.modal-confirm');
    const cancelBtn = modal.querySelector('.modal-cancel');
    const closeBtn = modal.querySelector('.modal-close');

    on(confirmBtn, 'click', () => {
      this.startDownload(btn);
      this.closeModal(modal);
    });

    on(cancelBtn, 'click', () => this.closeModal(modal));
    on(closeBtn, 'click', () => this.closeModal(modal));
    on(modal, 'click', (e) => {
      if (e.target === modal) this.closeModal(modal);
    });

    // Animate modal
    setTimeout(() => addClass(modal, 'active'), 10);
  }

  createModal(version, deviceType) {
    const modal = document.createElement('div');
    modal.className = 'download-modal';
    modal.innerHTML = `
      <div class="modal-content">
        <button class="modal-close">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        <div class="modal-icon">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
        </div>
        <h2>تأكيد التحميل</h2>
        <p>أنت على وشك تحميل Google Play Store</p>
        <div class="modal-details">
          <p><strong>الإصدار:</strong> ${version}</p>
          <p><strong>الجهاز:</strong> ${deviceType}</p>
        </div>
        <div class="modal-warning">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          <span>تأكد من تحميل التطبيق من مصادر موثوقة فقط</span>
        </div>
        <div class="modal-actions">
          <button class="btn btn-primary modal-confirm">تأكيد التحميل</button>
          <button class="btn btn-secondary modal-cancel">إلغاء</button>
        </div>
      </div>
    `;

    // Add styles
    const style = document.createElement('style');
    style.textContent = `
      .download-modal {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        opacity: 0;
        transition: opacity 0.3s ease;
        padding: var(--spacing-lg);
      }
      .download-modal.active {
        opacity: 1;
      }
      .modal-content {
        background: var(--bg-primary);
        border-radius: var(--radius-xl);
        padding: var(--spacing-2xl);
        max-width: 500px;
        width: 100%;
        position: relative;
        box-shadow: var(--shadow-xl);
        text-align: center;
      }
      .modal-close {
        position: absolute;
        top: var(--spacing-md);
        left: var(--spacing-md);
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-muted);
        padding: var(--spacing-sm);
        transition: color var(--transition-fast);
      }
      .modal-close:hover {
        color: var(--danger-color);
      }
      .modal-icon {
        width: 80px;
        height: 80px;
        margin: 0 auto var(--spacing-lg);
        background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
        border-radius: var(--radius-full);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
      }
      .modal-details {
        background: var(--bg-secondary);
        padding: var(--spacing-lg);
        border-radius: var(--radius-lg);
        margin: var(--spacing-lg) 0;
      }
      .modal-warning {
        display: flex;
        align-items: center;
        gap: var(--spacing-sm);
        background: #fff3cd;
        color: #856404;
        padding: var(--spacing-md);
        border-radius: var(--radius-lg);
        margin: var(--spacing-lg) 0;
        font-size: var(--font-size-sm);
      }
      [data-theme="dark"] .modal-warning {
        background: #664d03;
        color: #ffecb3;
      }
      .modal-actions {
        display: flex;
        gap: var(--spacing-md);
        margin-top: var(--spacing-xl);
      }
      .modal-actions .btn {
        flex: 1;
      }
    `;
    modal.appendChild(style);

    return modal;
  }

  closeModal(modal) {
    removeClass(modal, 'active');
    setTimeout(() => modal.remove(), 300);
  }

  startDownload(btn) {
    // Update download counter
    this.updateDownloadCounter();

    // Show download progress (simulated)
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="loading"></span> جاري التحميل...';

    setTimeout(() => {
      btn.disabled = false;
      btn.innerHTML = originalHTML;

      // Show success notification
      this.showNotification('تم بدء التحميل بنجاح!', 'success');
    }, 2000);
  }

  updateDownloadCounter() {
    const counterElement = $('.stat-number[data-type="downloads"]');
    if (counterElement) {
      const currentCount = parseInt(counterElement.textContent.replace(/,/g, ''));
      counterElement.textContent = (currentCount + 1).toLocaleString('ar-EG');
    }
  }

  showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;

    const style = document.createElement('style');
    style.textContent = `
      .notification {
        position: fixed;
        top: calc(var(--header-height) + var(--spacing-md));
        right: var(--spacing-md);
        background: var(--primary-color);
        color: white;
        padding: var(--spacing-md) var(--spacing-lg);
        border-radius: var(--radius-lg);
        box-shadow: var(--shadow-lg);
        z-index: 9998;
        animation: slideInRight 0.3s ease;
      }
      .notification-success {
        background: var(--secondary-color);
      }
      @keyframes slideInRight {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
    `;

    notification.appendChild(style);
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideInRight 0.3s ease reverse';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }
}

// =====================================================
// Version Selector
// =====================================================

class VersionSelector {
  constructor() {
    this.selector = $('.version-selector');
    this.downloadBtn = $('.download-btn');
    this.init();
  }

  init() {
    if (!this.selector) return;

    on(this.selector, 'change', (e) => {
      const selectedVersion = e.target.value;
      this.updateDownloadInfo(selectedVersion);
    });
  }

  updateDownloadInfo(version) {
    // Update download button
    if (this.downloadBtn) {
      this.downloadBtn.setAttribute('data-version', version);
    }

    // Update version display
    const versionDisplay = $('.current-version');
    if (versionDisplay) {
      versionDisplay.textContent = version;
    }
  }
}

// =====================================================
// Copy to Clipboard
// =====================================================

class ClipboardManager {
  constructor() {
    this.copyBtns = $$('[data-copy]');
    this.init();
  }

  init() {
    this.copyBtns.forEach(btn => {
      on(btn, 'click', () => this.copy(btn));
    });
  }

  async copy(btn) {
    const text = btn.getAttribute('data-copy');

    try {
      await navigator.clipboard.writeText(text);
      this.showSuccess(btn);
    } catch (err) {
      this.fallbackCopy(text);
      this.showSuccess(btn);
    }
  }

  fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }

  showSuccess(btn) {
    const originalText = btn.textContent;
    btn.textContent = 'تم النسخ!';
    btn.style.background = 'var(--secondary-color)';

    setTimeout(() => {
      btn.textContent = originalText;
      btn.style.background = '';
    }, 2000);
  }
}

// =====================================================
// Lazy Loading Images
// =====================================================

class LazyLoader {
  constructor() {
    this.images = $$('img[data-src]');
    this.init();
  }

  init() {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.loadImage(entry.target);
            observer.unobserve(entry.target);
          }
        });
      });

      this.images.forEach(img => observer.observe(img));
    } else {
      // Fallback for older browsers
      this.images.forEach(img => this.loadImage(img));
    }
  }

  loadImage(img) {
    const src = img.getAttribute('data-src');
    if (src) {
      img.src = src;
      img.removeAttribute('data-src');
      addClass(img, 'fade-in');
    }
  }
}

// =====================================================
// Table of Contents Generator
// =====================================================

class TableOfContents {
  constructor() {
    this.content = $('.post-content');
    this.tocContainer = $('.table-of-contents');
    this.init();
  }

  init() {
    if (!this.content || !this.tocContainer) return;

    const headings = this.content.querySelectorAll('h2, h3');
    if (headings.length === 0) return;

    const tocList = this.generateTOC(headings);
    this.tocContainer.appendChild(tocList);
    this.addScrollSpy(headings);
  }

  generateTOC(headings) {
    const list = document.createElement('ul');
    list.className = 'toc-list';

    headings.forEach((heading, index) => {
      // Add ID to heading if it doesn't have one
      if (!heading.id) {
        heading.id = `section-${index}`;
      }

      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${heading.id}`;
      a.textContent = heading.textContent;

      if (heading.tagName === 'H3') {
        li.style.paddingRight = 'var(--spacing-md)';
      }

      li.appendChild(a);
      list.appendChild(li);
    });

    return list;
  }

  addScrollSpy(headings) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const id = entry.target.id;
        const tocLink = this.tocContainer.querySelector(`a[href="#${id}"]`);

        if (tocLink) {
          if (entry.isIntersecting) {
            $$('.toc-list a').forEach(a => removeClass(a, 'active'));
            addClass(tocLink, 'active');
          }
        }
      });
    }, { rootMargin: '-20% 0px -70% 0px' });

    headings.forEach(heading => observer.observe(heading));
  }
}

// =====================================================
// Newsletter Form
// =====================================================

class NewsletterForm {
  constructor() {
    this.forms = $$('.newsletter-form');
    this.init();
  }

  init() {
    this.forms.forEach(form => {
      on(form, 'submit', (e) => this.handleSubmit(e, form));
    });
  }

  async handleSubmit(e, form) {
    e.preventDefault();

    const emailInput = form.querySelector('input[type="email"]');
    const submitBtn = form.querySelector('button[type="submit"]');
    const email = emailInput.value.trim();

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      this.showMessage(form, 'يرجى إدخال بريد إلكتروني صحيح', 'error');
      return;
    }

    // Show loading
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="loading"></span> جاري الاشتراك...';

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      this.showMessage(form, 'تم الاشتراك بنجاح! شكراً لانضمامك.', 'success');
      form.reset();
    } catch (error) {
      this.showMessage(form, 'حدث خطأ. يرجى المحاولة مرة أخرى.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  }

  showMessage(form, message, type) {
    let messageElement = form.parentElement.querySelector('.newsletter-message');

    if (!messageElement) {
      messageElement = document.createElement('div');
      messageElement.className = 'newsletter-message';
      form.parentElement.insertBefore(messageElement, form.nextSibling);
    }

    messageElement.textContent = message;
    messageElement.style.marginTop = 'var(--spacing-md)';
    messageElement.style.padding = 'var(--spacing-md)';
    messageElement.style.borderRadius = 'var(--radius-lg)';
    messageElement.style.textAlign = 'center';
    messageElement.style.fontWeight = '600';

    if (type === 'success') {
      messageElement.style.background = 'var(--secondary-color)';
      messageElement.style.color = 'white';
    } else {
      messageElement.style.background = 'var(--danger-color)';
      messageElement.style.color = 'white';
    }

    setTimeout(() => {
      messageElement.remove();
    }, 5000);
  }
}

// =====================================================
// Active Navigation Link
// =====================================================

class ActiveNavigation {
  constructor() {
    this.init();
  }

  init() {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = $$('.nav-menu a');

    navLinks.forEach(link => {
      const linkPage = link.getAttribute('href');
      if (linkPage === currentPage || (currentPage === '' && linkPage === 'index.html')) {
        addClass(link, 'active');
      }
    });
  }
}

// =====================================================
// Pagination
// =====================================================

class Pagination {
  constructor() {
    this.paginationContainer = $('.pagination');
    this.itemsPerPage = 9;
    this.currentPage = 1;
    this.items = $$('.blog-card');
    this.init();
  }

  init() {
    if (this.items.length === 0) return;

    this.totalPages = Math.ceil(this.items.length / this.itemsPerPage);
    this.render();
    this.showPage(1);
  }

  render() {
    if (!this.paginationContainer || this.totalPages <= 1) return;

    let html = `
      <button class="pagination-btn" data-page="prev" ${this.currentPage === 1 ? 'disabled' : ''}>
        السابق
      </button>
    `;

    for (let i = 1; i <= this.totalPages; i++) {
      html += `
        <button class="pagination-btn ${i === this.currentPage ? 'active' : ''}" data-page="${i}">
          ${i}
        </button>
      `;
    }

    html += `
      <button class="pagination-btn" data-page="next" ${this.currentPage === this.totalPages ? 'disabled' : ''}>
        التالي
      </button>
    `;

    this.paginationContainer.innerHTML = html;

    // Add event listeners
    $$('.pagination-btn').forEach(btn => {
      on(btn, 'click', (e) => this.handlePageChange(e.target.getAttribute('data-page')));
    });
  }

  handlePageChange(page) {
    if (page === 'prev' && this.currentPage > 1) {
      this.currentPage--;
    } else if (page === 'next' && this.currentPage < this.totalPages) {
      this.currentPage++;
    } else if (page !== 'prev' && page !== 'next') {
      this.currentPage = parseInt(page);
    }

    this.showPage(this.currentPage);
    this.render();

    // Scroll to top of content
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  showPage(page) {
    const start = (page - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;

    this.items.forEach((item, index) => {
      if (index >= start && index < end) {
        item.style.display = '';
      } else {
        item.style.display = 'none';
      }
    });
  }
}

// =====================================================
// Initialize All Components
// =====================================================

document.addEventListener('DOMContentLoaded', () => {
  // Core functionality
  new ThemeManager();
  new MobileMenu();
  new ScrollEffects();
  new SmoothScroll();
  new ActiveNavigation();

  // Interactive components
  new CounterAnimation();
  new FAQAccordion();
  new SearchFilter();
  new CategoryFilter();
  new DownloadHandler();
  new VersionSelector();
  new ClipboardManager();
  new LazyLoader();
  new TableOfContents();
  new NewsletterForm();
  new Pagination();

  // Form validation
  if ($('.contact-form')) {
    new FormValidator('.contact-form');
  }

  // Add fade-in animation to elements
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const fadeInObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        addClass(entry.target, 'fade-in');
        fadeInObserver.unobserve(entry.target);
      }
    });
  }, observerOptions);

  $$('.feature-card, .device-card, .blog-card, .step').forEach(el => {
    fadeInObserver.observe(el);
  });
});

// =====================================================
// Service Worker Registration (Optional)
// =====================================================

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Uncomment to enable service worker
    // navigator.serviceWorker.register('/sw.js')
    //   .then(reg => console.log('Service Worker registered'))
    //   .catch(err => console.log('Service Worker registration failed'));
  });
}

// Export for potential module use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    ThemeManager,
    MobileMenu,
    ScrollEffects,
    FormValidator,
    DownloadHandler
  };
}
