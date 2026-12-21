/**
 * contact.js
 * ---------------------------------------------------------------------------
 * Contact form for contact.html.
 *
 *  - Validates required fields and the phone number format.
 *  - Shows an error message under each invalid field and focuses the first one.
 *  - Builds the WhatsApp message with the exact structure requested.
 *  - Opens WhatsApp in a new tab. NOTHING is sent to a server or stored.
 *
 * The WhatsApp number comes from WHATSAPP_NUMBER in main.js.
 * ---------------------------------------------------------------------------
 */

/**
 * Accepts an optional leading "+" and 7 to 15 digits after spaces, dashes and
 * brackets are removed. Examples: 9823383138, +977 98XXXXXXXX, (01) 555-1234.
 */
const PHONE_PATTERN = /^\+?\d{7,15}$/;

/**
 * Removes spaces, dashes and brackets from a phone number before validation.
 * @param {string} rawPhone - The number as typed.
 * @returns {string} Cleaned number.
 */
function normalisePhoneNumber(rawPhone) {
  return rawPhone.replace(/[\s\-()]/g, '');
}

/**
 * Reads the current values from the form controls.
 * @param {HTMLFormElement} form
 * @returns {{name: string, phone: string, interestedIn: string, message: string}}
 */
function readContactFormValues(form) {
  const data = new FormData(form);
  return {
    name: String(data.get('name') ?? ''),
    phone: String(data.get('phone') ?? ''),
    interestedIn: String(data.get('interestedIn') ?? ''),
    message: String(data.get('message') ?? '')
  };
}

/**
 * Validates every field. Returns an object with one message per invalid field.
 * An empty object means the form is valid.
 * @param {{name: string, phone: string, interestedIn: string, message: string}} values
 * @returns {Record<string, string>} Error messages keyed by field name.
 */
function validateContactValues(values) {
  const errors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = 'Please enter your full name.';
  } else if (name.length < 2) {
    errors.name = 'Your name should be at least 2 characters.';
  }

  const phone = normalisePhoneNumber(values.phone.trim());
  if (!phone) {
    errors.phone = 'Please enter your phone number.';
  } else if (!PHONE_PATTERN.test(phone)) {
    errors.phone = 'Enter a valid phone number, for example 98XXXXXXXX or +977 98XXXXXXXX.';
  }

  if (!values.interestedIn) {
    errors.interestedIn = 'Please choose what you are interested in.';
  }

  const message = values.message.trim();
  if (!message) {
    errors.message = 'Please write a short message.';
  } else if (message.length < 10) {
    errors.message = 'Your message should be at least 10 characters.';
  }

  return errors;
}

/**
 * Builds the WhatsApp text using the required structure.
 * Keep the template at column 0 so the line breaks match the spec exactly.
 * @param {{name: string, phone: string, interestedIn: string, message: string}} values
 * @returns {string} Message text.
 */
function buildInquiryMessage(values) {
  return `Hello, I would like to inquire about your driving center.

Name: ${values.name.trim()}
Phone: ${values.phone.trim()}
Interested In: ${values.interestedIn}

Message: ${values.message.trim()}`;
}

/**
 * Shows or clears the error message for one field.
 * @param {HTMLFormElement} form
 * @param {string} fieldName - The field's name attribute.
 * @param {string} [message] - Error text. Empty or undefined clears it.
 */
function setFieldError(form, fieldName, message) {
  const field = form.elements.namedItem(fieldName);
  const errorElement = form.querySelector(`[data-error-for="${fieldName}"]`);
  if (field) {
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    field.classList.toggle('border-red-500', Boolean(message));
    field.classList.toggle('border-slate-200', !message);
  }
  if (errorElement) {
    errorElement.textContent = message || '';
    errorElement.classList.toggle('hidden', !message);
  }
}

/**
 * Sets the status message shown under the form.
 * @param {HTMLElement} statusElement
 * @param {string} text
 * @param {'info'|'error'|'success'} tone - Changes the colour and the role of the message.
 */
function setStatus(statusElement, text, tone) {
  statusElement.textContent = text;
  statusElement.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  statusElement.classList.remove('text-red-600', 'text-emerald-700', 'text-muted');
  statusElement.classList.add(tone === 'error' ? 'text-red-600' : tone === 'success' ? 'text-emerald-700' : 'text-muted');
}

/**
 * Wires the contact form: live error clearing, validation on submit, and the
 * WhatsApp hand-off.
 */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const statusElement = document.getElementById('contact-status');
  const fallbackLink = document.getElementById('whatsapp-fallback');

  // Clear a field's error as soon as the visitor edits it.
  form.querySelectorAll('input, select, textarea').forEach((field) => {
    field.addEventListener('input', () => setFieldError(form, field.name, ''));
    field.addEventListener('change', () => setFieldError(form, field.name, ''));
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const values = readContactFormValues(form);
    const errors = validateContactValues(values);
    const errorFields = Object.keys(errors);

    // Reset all errors, then show the current ones.
    ['name', 'phone', 'interestedIn', 'message'].forEach((fieldName) => {
      setFieldError(form, fieldName, errors[fieldName]);
    });

    if (errorFields.length > 0) {
      setStatus(statusElement, 'Please fix the highlighted fields and try again.', 'error');
      fallbackLink?.classList.add('hidden');
      form.elements.namedItem(errorFields[0])?.focus();
      return;
    }

    // Build the WhatsApp URL with the exact pattern from the brief.
    const text = buildInquiryMessage(values);
    const url = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(text);

    window.open(url, '_blank', 'noopener,noreferrer');

    // Browsers can block pop-ups, so also offer a direct link.
    if (fallbackLink) {
      fallbackLink.href = url;
      fallbackLink.classList.remove('hidden');
    }
    setStatus(
      statusElement,
      'WhatsApp should open in a new tab with your message. Please press send there. Your details are not stored on this website.',
      'success'
    );
  });
}

document.addEventListener('DOMContentLoaded', initContactForm);
