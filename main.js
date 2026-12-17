/**
 * Marketify AI — Google Ads & GTM Conversion Tracking Configuration
 * -------------------------------------------------------------------
 * IMPORTANT: Replace empty strings below with your verified production IDs
 * before publishing Google Ads traffic.
 *
 * Reference from live marketifyai.in homepage:
 *   - Existing GTM container on main WordPress site: GTM-NSXDBCN6
 *   - Existing Google Tag on main WordPress site:    GT-P85KS92J
 *
 * Add your actual IDs here (do NOT use placeholder values in production):
 *   gtmContainerId:           e.g. 'GTM-NSXDBCN6'
 *   ga4MeasurementId:         e.g. 'G-XXXXXXXXXX'
 *   googleAdsConversionId:    e.g. 'AW-XXXXXXXXXX'
 *   googleAdsConversionLabel: e.g. 'AbCdEfGhIjKlMnOpQrSt'
 */
(function (window, document) {
  'use strict';

  window.MARKETIFY_TRACKING_CONFIG = {
    gtmContainerId: '',
    ga4MeasurementId: '',
    googleAdsConversionId: '',
    googleAdsConversionLabel: '',
    whatsappNumber: '919899592588',
    formSubmitEndpoint: 'https://formsubmit.co/ajax/marketifyai@gmail.com',
    debug: false,
  };

  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      window.dataLayer.push(arguments);
    };

  var cfg = window.MARKETIFY_TRACKING_CONFIG;

  if (cfg.gtmContainerId) {
    (function (w, d, s, l, i) {
      w[l] = w[l] || [];
      w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0];
      var j = d.createElement(s);
      var dl = l !== 'dataLayer' ? '&l=' + l : '';
      j.async = true;
      j.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(i) + dl;
      if (f && f.parentNode) {
        f.parentNode.insertBefore(j, f);
      } else {
        d.head.appendChild(j);
      }
    })(window, document, 'script', 'dataLayer', cfg.gtmContainerId);
  }

  var directTagId = cfg.googleAdsConversionId || cfg.ga4MeasurementId;
  if (directTagId) {
    var gtagScript = document.createElement('script');
    gtagScript.async = true;
    gtagScript.src =
      'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(directTagId);
    document.head.appendChild(gtagScript);

    window.gtag('js', new Date());
    if (cfg.ga4MeasurementId) {
      window.gtag('config', cfg.ga4MeasurementId);
    }
    if (cfg.googleAdsConversionId) {
      window.gtag('config', cfg.googleAdsConversionId);
    }
  }

  var SESSION_DUP_KEY = 'mkt_recent_lead_sig';
  var SESSION_ATTR_KEY = 'mkt_ad_attribution';
  var isSubmitting = false;
  var firedLeadIds = new Set();

  function trackEvent(eventName, params) {
    var payload = Object.assign({ event: eventName }, params || {});
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);

    var activeCfg = window.MARKETIFY_TRACKING_CONFIG || {};
    if (activeCfg.debug && window.console) {
      window.console.info('[Marketify Tracking]', payload);
    }
    if (typeof window.gtag === 'function' && activeCfg.ga4MeasurementId) {
      window.gtag('event', eventName, params || {});
    }
  }

  function firePrimaryLeadConversion(leadId, metadata) {
    if (!leadId || firedLeadIds.has(leadId)) return;
    firedLeadIds.add(leadId);

    var activeCfg = window.MARKETIFY_TRACKING_CONFIG || {};

    // Push unified lead event to GTM dataLayer
    trackEvent('generate_lead', {
      event_category: 'Google Ads Landing Page',
      event_label: metadata.campaignRequirement || '',
      lead_id: leadId,
      transaction_id: leadId,
      budget_tier: metadata.monthlyBudget || 'Not specified',
      business_location: metadata.businessLocation || '',
    });

    // Fire Google Ads conversion tag directly if conversion ID & label are configured
    if (
      typeof window.gtag === 'function' &&
      activeCfg.googleAdsConversionId &&
      activeCfg.googleAdsConversionLabel
    ) {
      window.gtag('event', 'conversion', {
        send_to: activeCfg.googleAdsConversionId + '/' + activeCfg.googleAdsConversionLabel,
        transaction_id: leadId,
      });
    }
  }

  function initMobileMenu() {
    var toggleBtn = document.getElementById('mobile-menu-toggle');
    var drawer = document.getElementById('mobile-nav-drawer');
    if (!toggleBtn || !drawer) return;

    function setOpen(open) {
      toggleBtn.setAttribute('aria-expanded', String(open));
      drawer.classList.toggle('is-open', open);
    }

    toggleBtn.addEventListener('click', function () {
      var expanded = toggleBtn.getAttribute('aria-expanded') === 'true';
      setOpen(!expanded);
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggleBtn.focus();
      }
    });
  }

  function initFaqAccordion() {
    var items = document.querySelectorAll('.faq-item');
    items.forEach(function (item) {
      var btn = item.querySelector('.faq-trigger');
      var panel = item.querySelector('.faq-panel');
      var icon = item.querySelector('.faq-icon');
      if (!btn || !panel) return;

      btn.addEventListener('click', function () {
        var isOpen = btn.getAttribute('aria-expanded') === 'true';
        var nextState = !isOpen;
        btn.setAttribute('aria-expanded', String(nextState));
        panel.hidden = !nextState;
        item.classList.toggle('is-open', nextState);
        if (icon) {
          icon.textContent = nextState ? '−' : '+';
        }
      });
    });
  }

  function initPrivacyModal() {
    var modal = document.getElementById('privacy-modal');
    var closeBtn = document.getElementById('privacy-modal-close');
    var openButtons = document.querySelectorAll('[data-open-privacy]');
    if (!modal || !closeBtn) return;

    var lastTrigger = null;

    function openModal(trigger) {
      lastTrigger = trigger || null;
      modal.hidden = false;
      closeBtn.focus();
    }

    function closeModal() {
      modal.hidden = true;
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    }

    openButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        openModal(btn);
      });
    });

    closeBtn.addEventListener('click', closeModal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) {
        closeModal();
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        closeModal();
      }
    });
  }

  function initSecondaryTracking() {
    document.querySelectorAll('[data-track-event]').forEach(function (el) {
      el.addEventListener('click', function () {
        var evtName = el.getAttribute('data-track-event');
        var label = el.getAttribute('data-track-label') || el.textContent.trim();
        var location = el.getAttribute('data-track-location') || 'page';
        if (evtName) {
          trackEvent(evtName, {
            event_label: label,
            cta_location: location,
          });
        }
      });
    });

    document.querySelectorAll('a[data-focus-field]').forEach(function (link) {
      link.addEventListener('click', function () {
        var targetId = link.getAttribute('data-focus-field');
        var field = targetId ? document.getElementById(targetId) : null;
        if (field) {
          window.setTimeout(function () {
            field.focus({ preventScroll: true });
          }, 420);
        }
      });
    });
  }

  function getAttributionData() {
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid'];
    var stored = {};
    try {
      stored = JSON.parse(window.sessionStorage.getItem(SESSION_ATTR_KEY) || '{}') || {};
    } catch {
      stored = {};
    }

    var params = new URLSearchParams(window.location.search);
    var updated = false;
    keys.forEach(function (k) {
      var val = params.get(k);
      if (val) {
        stored[k] = val.slice(0, 150);
        updated = true;
      }
    });

    if (updated) {
      try {
        window.sessionStorage.setItem(SESSION_ATTR_KEY, JSON.stringify(stored));
      } catch {
        // Ignore storage errors in private browsing
      }
    }

    return {
      pageUrl: window.location.href.slice(0, 400),
      utmSource: stored.utm_source || '',
      utmMedium: stored.utm_medium || '',
      utmCampaign: stored.utm_campaign || '',
      utmTerm: stored.utm_term || '',
      utmContent: stored.utm_content || '',
      gclid: stored.gclid || '',
    };
  }

  function initLeadForm() {
    var form = document.getElementById('google-ads-lead-form');
    if (!form) return;

    var loadedAtInput = document.getElementById('formLoadedAt');
    if (loadedAtInput) {
      loadedAtInput.value = String(Date.now());
    }

    var submitBtn = document.getElementById('lead-submit-btn');
    var whatsappFormBtn = document.getElementById('whatsapp-form-btn');
    var statusBox = document.getElementById('form-status');
    var defaultBtnText = submitBtn ? submitBtn.textContent.trim() : 'Get My Free Consultation';

    function collectPayload() {
      var attr = getAttributionData();
      return {
        fullName: (form.elements.fullName.value || '').trim(),
        businessName: (form.elements.businessName.value || '').trim(),
        workEmail: (form.elements.workEmail.value || '').trim(),
        phoneNumber: (form.elements.phoneNumber.value || '').trim(),
        websiteUrl: (form.elements.websiteUrl.value || '').trim(),
        businessLocation: (form.elements.businessLocation.value || '').trim(),
        monthlyBudget: (form.elements.monthlyBudget.value || '').trim(),
        campaignRequirement: (form.elements.campaignRequirement.value || '').trim(),
        message: (form.elements.message.value || '').trim(),
        privacyConsent: Boolean(form.elements.privacyConsent.checked),
        companyWebsite: (form.elements.companyWebsite.value || '').trim(),
        formLoadedAt: loadedAtInput ? loadedAtInput.value : '',
        pageUrl: attr.pageUrl,
        utmSource: attr.utmSource,
        utmMedium: attr.utmMedium,
        utmCampaign: attr.utmCampaign,
        utmTerm: attr.utmTerm,
        utmContent: attr.utmContent,
        gclid: attr.gclid,
      };
    }

    function buildWhatsAppUrl(payload) {
      var phone = (window.MARKETIFY_TRACKING_CONFIG && window.MARKETIFY_TRACKING_CONFIG.whatsappNumber) || '919899592588';
      var lines = ['Hi Marketify AI, I would like a Google Ads consultation.'];
      if (payload.fullName) lines.push('Name: ' + payload.fullName);
      if (payload.businessName) lines.push('Business: ' + payload.businessName);
      if (payload.phoneNumber) lines.push('Phone: ' + payload.phoneNumber);
      if (payload.workEmail) lines.push('Email: ' + payload.workEmail);
      if (payload.businessLocation) lines.push('Location: ' + payload.businessLocation);
      if (payload.websiteUrl) lines.push('Website: ' + payload.websiteUrl);
      if (payload.monthlyBudget) lines.push('Monthly Budget: ' + payload.monthlyBudget);
      if (payload.campaignRequirement) lines.push('Campaign: ' + payload.campaignRequirement);
      if (payload.message) lines.push('Notes: ' + payload.message);
      if (payload.utmCampaign) lines.push('Campaign Tag: ' + payload.utmCampaign);
      return 'https://wa.me/' + encodeURIComponent(phone) + '?text=' + encodeURIComponent(lines.join('\n'));
    }

    function clearErrors() {
      form.querySelectorAll('.is-invalid').forEach(function (el) {
        el.classList.remove('is-invalid');
      });
      form.querySelectorAll('.field-error').forEach(function (el) {
        el.textContent = '';
      });
    }

    function setFieldError(name, message) {
      var input = form.elements[name];
      var errEl = document.getElementById('error-' + name);
      if (input && input.classList) {
        input.classList.add('is-invalid');
      }
      if (errEl) {
        errEl.textContent = message;
      }
    }

    function showStatus(type, message, waPayload, waLabel) {
      if (!statusBox) return;
      statusBox.hidden = false;
      statusBox.className = 'form-status ' + (type === 'success' ? 'form-status--success' : 'form-status--error');
      statusBox.textContent = '';

      var textNode = document.createElement('p');
      textNode.style.margin = '0';
      textNode.textContent = message;
      statusBox.appendChild(textNode);

      if (waPayload) {
        var actionsWrap = document.createElement('div');
        actionsWrap.className = 'form-status-actions';
        var waLink = document.createElement('a');
        waLink.href = buildWhatsAppUrl(waPayload);
        waLink.target = '_blank';
        waLink.rel = 'noopener noreferrer';
        waLink.className = 'btn btn--whatsapp btn--sm';
        waLink.textContent = waLabel || 'Send These Details on WhatsApp';
        waLink.addEventListener('click', function () {
          trackEvent('whatsapp_click', {
            event_label: waLabel || 'Form Status WhatsApp',
            cta_location: 'form_status',
          });
        });
        actionsWrap.appendChild(waLink);
        statusBox.appendChild(actionsWrap);
      }
    }

    if (whatsappFormBtn) {
      whatsappFormBtn.addEventListener('click', function () {
        var currentPayload = collectPayload();
        var waUrl = buildWhatsAppUrl(currentPayload);
        trackEvent('whatsapp_click', {
          event_label: currentPayload.campaignRequirement || 'Direct Form WhatsApp',
          cta_location: 'hero_form',
        });
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      });
    }

    function validateClient(payload) {
      var errs = {};
      if (!payload.fullName || payload.fullName.length < 2) {
        errs.fullName = 'Please enter your full name.';
      }
      if (!payload.businessName || payload.businessName.length < 2) {
        errs.businessName = 'Please enter your business name.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.workEmail)) {
        errs.workEmail = 'Please enter a valid work email address.';
      }
      var digits = payload.phoneNumber.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        errs.phoneNumber = 'Please enter a valid phone number.';
      }
      if (!payload.businessLocation || payload.businessLocation.length < 2) {
        errs.businessLocation = 'Please enter your business location.';
      }
      if (payload.websiteUrl) {
        var candidate = /^https?:\/\//i.test(payload.websiteUrl)
          ? payload.websiteUrl
          : 'https://' + payload.websiteUrl;
        try {
          var parsed = new URL(candidate);
          if (!parsed.hostname || !parsed.hostname.includes('.')) {
            errs.websiteUrl = 'Please enter a valid website URL.';
          }
        } catch {
          errs.websiteUrl = 'Please enter a valid website URL.';
        }
      }
      if (!payload.campaignRequirement) {
        errs.campaignRequirement = 'Please select a campaign requirement.';
      }
      if (!payload.privacyConsent) {
        errs.privacyConsent = 'Please confirm privacy consent to submit your enquiry.';
      }
      return errs;
    }

    form.querySelectorAll('input, select, textarea').forEach(function (field) {
      var evtType = field.type === 'checkbox' || field.tagName === 'SELECT' ? 'change' : 'input';
      field.addEventListener(evtType, function () {
        field.classList.remove('is-invalid');
        var errEl = document.getElementById('error-' + field.name);
        if (errEl) errEl.textContent = '';
      });
    });

    async function submitViaFormSubmitFallback(payload) {
      var endpoint =
        (window.MARKETIFY_TRACKING_CONFIG && window.MARKETIFY_TRACKING_CONFIG.formSubmitEndpoint) ||
        '';
      if (!endpoint) {
        return { ok: false, error: 'No fallback email endpoint configured.' };
      }

      var fsPayload = {
        _subject: '[Google Ads Lead] ' + payload.businessName + ' — ' + payload.campaignRequirement,
        _template: 'table',
        _captcha: 'false',
        _honey: payload.companyWebsite || '',
        _replyto: payload.workEmail,
        'Full Name': payload.fullName,
        'Business Name': payload.businessName,
        'Work Email': payload.workEmail,
        'Phone Number': payload.phoneNumber,
        'Business Location': payload.businessLocation,
        'Website URL': payload.websiteUrl || 'Not provided',
        'Monthly Ad Budget': payload.monthlyBudget || 'Not specified',
        'Campaign Requirement': payload.campaignRequirement,
        Message: payload.message || 'Not provided',
        'Landing Page URL': payload.pageUrl,
        'UTM Source': payload.utmSource || 'Direct',
        'UTM Medium': payload.utmMedium || '',
        'UTM Campaign': payload.utmCampaign || '',
        GCLID: payload.gclid || '',
      };

      var fsRes = await window.fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(fsPayload),
      });

      var fsData = {};
      try {
        fsData = await fsRes.json();
      } catch {
        fsData = {};
      }

      if (fsRes.ok && (fsData.success === true || fsData.success === 'true')) {
        var refId = 'MKT-' + Date.now().toString(36).toUpperCase();
        return {
          ok: true,
          leadId: refId,
          message:
            'Thank you. Your Google Ads consultation enquiry has been sent to Marketify AI.',
        };
      }

      var msg = String(fsData.message || '');
      if (/activate|activation|confirm/i.test(msg)) {
        return {
          ok: false,
          needsActivation: true,
          error:
            'One-time email activation sent to marketifyai@gmail.com. Open your Gmail inbox and click "Activate Form" once to enable automatic email leads (or use WhatsApp below right now).',
        };
      }

      return {
        ok: false,
        error:
          msg ||
          'Email delivery is not activated yet. Please send your enquiry directly on WhatsApp below.',
      };
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (isSubmitting) return;

      clearErrors();
      if (statusBox) statusBox.hidden = true;

      var payload = collectPayload();

      var clientErrors = validateClient(payload);
      var errorKeys = Object.keys(clientErrors);
      if (errorKeys.length > 0) {
        errorKeys.forEach(function (k) {
          setFieldError(k, clientErrors[k]);
        });
        var firstBad = form.elements[errorKeys[0]];
        if (firstBad && typeof firstBad.focus === 'function') {
          firstBad.focus();
        }
        showStatus('error', 'Please complete the required fields highlighted above.');
        return;
      }

      var sig = [
        payload.workEmail.toLowerCase(),
        payload.phoneNumber.replace(/\D/g, ''),
        payload.campaignRequirement,
      ].join('|');

      try {
        var prevSig = window.sessionStorage.getItem(SESSION_DUP_KEY);
        if (prevSig === sig) {
          showStatus(
            'error',
            'Your consultation request has already been submitted. You can also send an update on WhatsApp or call +91 9899592588.',
            payload,
            'Continue on WhatsApp'
          );
          return;
        }
      } catch {
        // Ignore sessionStorage read failure
      }

      if (window.location.protocol === 'file:') {
        showStatus(
          'error',
          'Local file preview detected (file://). Form validation works! Email delivery works once hosted on Vercel/HTTP, or you can send these details right now on WhatsApp:',
          payload,
          'Send Enquiry on WhatsApp Now'
        );
        return;
      }

      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        var response = await window.fetch('/api/submit-lead', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(payload),
        });

        var result = {};
        try {
          result = await response.json();
        } catch {
          result = {};
        }

        // If Vercel SMTP/Resend isn't configured yet (503) or static host lacks /api (404/405), use FormSubmit fallback
        if (
          !response.ok &&
          (response.status === 404 ||
            response.status === 405 ||
            result.code === 'EMAIL_NOT_CONFIGURED')
        ) {
          result = await submitViaFormSubmitFallback(payload);
        }

        if (!result || result.ok !== true) {
          if (result && result.fields && typeof result.fields === 'object') {
            Object.keys(result.fields).forEach(function (k) {
              setFieldError(k, result.fields[k]);
            });
          }
          showStatus(
            'error',
            (result && result.error) ||
              'Unable to submit your enquiry via email right now. Please send it directly on WhatsApp below or call +91 9899592588.',
            payload,
            'Send Enquiry on WhatsApp Now'
          );
          return;
        }

        try {
          window.sessionStorage.setItem(SESSION_DUP_KEY, sig);
        } catch {
          // Ignore storage error
        }

        // Fire primary Google Ads conversion ONLY after confirmed email delivery
        firePrimaryLeadConversion(result.leadId, {
          campaignRequirement: payload.campaignRequirement,
          monthlyBudget: payload.monthlyBudget,
          businessLocation: payload.businessLocation,
        });

        var submittedSnapshot = Object.assign({}, payload);
        form.reset();
        if (loadedAtInput) {
          loadedAtInput.value = String(Date.now());
        }
        showStatus(
          'success',
          (result.message || 'Thank you! Your enquiry has been submitted.') +
            (result.leadId ? ' Reference ID: ' + result.leadId + '.' : ''),
          submittedSnapshot,
          'Also Chat on WhatsApp Now'
        );
      } catch {
        showStatus(
          'error',
          'Network error while submitting via email. You can send these exact details directly on WhatsApp right now:',
          payload,
          'Send Enquiry on WhatsApp Now'
        );
      } finally {
        isSubmitting = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = defaultBtnText;
        }
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initMobileMenu();
    initFaqAccordion();
    initPrivacyModal();
    initSecondaryTracking();
    initLeadForm();
  });
})(window, document);
