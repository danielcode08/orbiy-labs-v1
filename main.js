/**
 * Orbit Labs — Shared UI & Contact Form Script
 */

/* Configure form endpoint:
   - Leave empty ("") to fall back to opening the visitor's email app to orbitlabs20@gmail.com
   - Set to a Formspree URL (e.g. "https://formspree.io/f/yourFormId")
   - Or set to "netlify" for Netlify Forms */
var FORM_ENDPOINT = "";
var CONTACT_EMAIL = "orbitlabs20@gmail.com";
var DEMO_PREFILL_MESSAGE = "I would like a demo of Orbit Schools.";

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function validateContactForm(fields) {
  var name = String(fields && fields.name ? fields.name : "").trim();
  var email = String(fields && fields.email ? fields.email : "").trim();
  var message = String(fields && fields.message ? fields.message : "").trim();
  var honeypot = String(fields && fields.honeypot ? fields.honeypot : "").trim();

  var errors = {};

  if (!name) {
    errors.name = "Please enter your name.";
  }

  if (!email) {
    errors.email = "Please enter your email address.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (message.length < 10) {
    errors.message = "Please enter a message of at least 10 characters.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    isSpam: honeypot.length > 0,
    errors: errors,
    values: {
      name: name,
      email: email,
      message: message
    }
  };
}

function getDemoPrefillMessage(search) {
  var params = new URLSearchParams(search || "");
  if (params.get("topic") === "demo") {
    return DEMO_PREFILL_MESSAGE;
  }
  return "";
}

function buildMailtoUrl(values) {
  var subject = "Orbit Labs inquiry from " + values.name;
  var body =
    "Name: " +
    values.name +
    "\nEmail: " +
    values.email +
    "\n\nMessage:\n" +
    values.message;
  return (
    "mailto:" +
    CONTACT_EMAIL +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body)
  );
}

function initStickyHeader() {
  var header = document.querySelector(".site-header");
  if (!header) {
    return;
  }

  function updateHeaderScroll() {
    if (window.scrollY > 4) {
      header.classList.add("is-scrolled");
    } else {
      header.classList.remove("is-scrolled");
    }
  }

  updateHeaderScroll();
  window.addEventListener("scroll", updateHeaderScroll, { passive: true });
}

function initMobileMenu() {
  var toggle = document.getElementById("nav-toggle");
  var menu = document.getElementById("mobile-menu");
  if (!toggle || !menu) {
    return;
  }

  function setMenuOpen(open) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.classList.toggle("is-open", open);
    menu.hidden = !open;
  }

  toggle.addEventListener("click", function () {
    var currentlyOpen = toggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!currentlyOpen);
  });

  menu.addEventListener("click", function (event) {
    if (event.target && event.target.closest("a")) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      toggle.focus();
    }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 640 && toggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
    }
  });
}

function initContactForm() {
  var form = document.getElementById("contact-form");
  if (!form) {
    return;
  }

  var nameInput = document.getElementById("contact-name");
  var emailInput = document.getElementById("contact-email");
  var messageInput = document.getElementById("contact-message");
  var honeypotInput = document.getElementById("contact-company");
  var submitButton = document.getElementById("contact-submit");
  var statusBox = document.getElementById("form-status");

  var nameError = document.getElementById("name-error");
  var emailError = document.getElementById("email-error");
  var messageError = document.getElementById("message-error");

  // Prefill demo inquiry if ?topic=demo is present
  if (messageInput && !messageInput.value.trim()) {
    var prefill = getDemoPrefillMessage(window.location.search);
    if (prefill) {
      messageInput.value = prefill;
    }
  }

  function setFieldError(input, errorEl, message) {
    if (!input || !errorEl) {
      return;
    }
    if (message) {
      input.setAttribute("aria-invalid", "true");
      errorEl.textContent = message;
    } else {
      input.removeAttribute("aria-invalid");
      errorEl.textContent = "";
    }
  }

  function clearStatus() {
    if (!statusBox) {
      return;
    }
    statusBox.textContent = "";
    statusBox.className = "form-status";
  }

  function showStatus(type, text) {
    if (!statusBox) {
      return;
    }
    statusBox.textContent = text;
    statusBox.className = "form-status " + (type === "success" ? "is-success" : "is-error");
  }

  function setSubmitting(submitting) {
    if (!submitButton) {
      return;
    }
    submitButton.disabled = submitting;
    submitButton.textContent = submitting ? "Sending..." : "Send message";
    form.setAttribute("aria-busy", submitting ? "true" : "false");
  }

  [
    [nameInput, nameError],
    [emailInput, emailError],
    [messageInput, messageError]
  ].forEach(function (pair) {
    if (pair[0]) {
      pair[0].addEventListener("input", function () {
        setFieldError(pair[0], pair[1], "");
        clearStatus();
      });
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    clearStatus();

    var result = validateContactForm({
      name: nameInput ? nameInput.value : "",
      email: emailInput ? emailInput.value : "",
      message: messageInput ? messageInput.value : "",
      honeypot: honeypotInput ? honeypotInput.value : ""
    });

    setFieldError(nameInput, nameError, result.errors.name || "");
    setFieldError(emailInput, emailError, result.errors.email || "");
    setFieldError(messageInput, messageError, result.errors.message || "");

    if (!result.valid) {
      if (result.errors.name && nameInput) {
        nameInput.focus();
      } else if (result.errors.email && emailInput) {
        emailInput.focus();
      } else if (result.errors.message && messageInput) {
        messageInput.focus();
      }
      return;
    }

    if (result.isSpam) {
      form.reset();
      showStatus("success", "Thank you. Your message has been received.");
      return;
    }

    if (!FORM_ENDPOINT) {
      setSubmitting(true);
      var mailtoUrl = buildMailtoUrl(result.values);
      showStatus(
        "success",
        "Your email app is opening with your message to " + CONTACT_EMAIL + "."
      );
      form.reset();
      setSubmitting(false);
      window.location.href = mailtoUrl;
      return;
    }

    setSubmitting(true);

    var requestPromise;
    if (FORM_ENDPOINT === "netlify") {
      var netlifyParams = new URLSearchParams();
      netlifyParams.append("form-name", form.getAttribute("name") || "contact");
      netlifyParams.append("name", result.values.name);
      netlifyParams.append("email", result.values.email);
      netlifyParams.append("message", result.values.message);

      requestPromise = fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: netlifyParams.toString()
      });
    } else {
      var payload = new FormData();
      payload.append("name", result.values.name);
      payload.append("email", result.values.email);
      payload.append("message", result.values.message);

      requestPromise = fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: payload
      });
    }

    requestPromise
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Request failed");
        }
        form.reset();
        showStatus("success", "Thank you. Your message has been sent.");
      })
      .catch(function () {
        showStatus(
          "error",
          "Could not send your message right now. Please email " +
            CONTACT_EMAIL +
            " or message us on WhatsApp."
        );
      })
      .finally(function () {
        setSubmitting(false);
      });
  });
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", function () {
    initStickyHeader();
    initMobileMenu();
    initContactForm();
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    isValidEmail: isValidEmail,
    validateContactForm: validateContactForm,
    getDemoPrefillMessage: getDemoPrefillMessage,
    buildMailtoUrl: buildMailtoUrl
  };
}
