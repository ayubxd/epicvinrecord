(function () {
  'use strict';

  if (window.__epicvinproPaymentFlowLoaded) return;
  window.__epicvinproPaymentFlowLoaded = true;

  var state = window.__epicvinproPayment || (window.__epicvinproPayment = {
    currentOrder: null,
    acceptedTerms: false,
    checkoutLoading: false
  });

  var modalStyles = {
    overlay: {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100%',
      height: '100%',
      backgroundColor: 'rgba(15, 23, 42, 0.55)',
      zIndex: '100001',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '16px',
      boxSizing: 'border-box'
    },
    modal: {
      background: '#fff',
      borderRadius: '10px',
      padding: '30px',
      maxWidth: '500px',
      width: '100%',
      position: 'relative',
      boxShadow: '0 5px 30px rgba(0,0,0,0.3)',
      maxHeight: '90vh',
      overflowY: 'auto'
    },
    closeButton: {
      position: 'absolute',
      top: '10px',
      right: '15px',
      background: 'none',
      border: 'none',
      fontSize: '28px',
      cursor: 'pointer',
      color: '#666',
      lineHeight: '1'
    },
    proceedButton: {
      width: '100%',
      padding: '15px',
      background: '#2563eb',
      color: 'white',
      border: 'none',
      borderRadius: '5px',
      fontSize: '16px',
      fontWeight: '600',
      cursor: 'pointer',
      marginBottom: '10px'
    },
    cancelButton: {
      width: '100%',
      padding: '15px',
      background: '#6b7280',
      color: 'white',
      border: 'none',
      borderRadius: '5px',
      fontSize: '16px',
      fontWeight: '600',
      cursor: 'pointer'
    },
    loadingSpinner: {
      border: '4px solid rgba(0, 0, 0, 0.1)',
      borderRadius: '50%',
      borderTop: '4px solid #2563eb',
      width: '30px',
      height: '30px',
      animation: 'epicvinpro-spin 1s linear infinite',
      margin: '10px auto'
    }
  };

  function injectStyles() {
    if (document.getElementById('epicvinpro-payment-styles')) return;
    var style = document.createElement('style');
    style.id = 'epicvinpro-payment-styles';
    style.textContent = '@keyframes epicvinpro-spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }';
    document.head.appendChild(style);
  }

  function applyStyles(el, styles) {
    Object.keys(styles).forEach(function (key) {
      el.style[key] = styles[key];
    });
  }

  function getEl(id) {
    return document.getElementById(id);
  }

  function injectModals() {
    if (getEl('epicvinpro-checkout-overlay')) return;

    var checkoutOverlay = document.createElement('div');
    checkoutOverlay.id = 'epicvinpro-checkout-overlay';
    applyStyles(checkoutOverlay, modalStyles.overlay);
    checkoutOverlay.style.display = 'none';
    checkoutOverlay.setAttribute('aria-hidden', 'true');
    checkoutOverlay.style.backdropFilter = 'blur(6px)';
    checkoutOverlay.innerHTML =
      '<div id="epicvinpro-checkout-modal" class="checkout-modal-dialog" style="background:#fff;border-radius:24px;padding:28px;max-width:480px;width:100%;position:relative;box-shadow:0 24px 60px rgba(15,23,42,0.25);max-height:90vh;overflow-y:auto;font-family:inherit">' +
      '<button type="button" id="epicvinpro-checkout-close" style="position:absolute;top:14px;right:14px;width:34px;height:34px;border-radius:50%;background:#f1f5f9;border:none;font-size:20px;cursor:pointer;color:#64748b;line-height:1">&times;</button>' +
      '<h3 style="margin:0 40px 18px 0;color:#0f172a;font-size:22px;font-weight:700;letter-spacing:-0.02em">Complete Your Purchase</h3>' +
      '<div id="epicvinpro-checkout-summary" style="margin-bottom:16px;padding:6px 18px;background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:16px;font-size:14px;color:#334155"></div>' +
      '<p style="margin:0 0 14px;color:#94a3b8;font-size:11.5px;line-height:1.55">I confirm that I am voluntarily purchasing a vehicle inspection report from EpicVinPro. The report will be delivered within the stated timeframe, and once delivered, it is non-refundable.</p>' +
      '<label style="display:flex;align-items:center;gap:10px;margin-bottom:18px;font-size:13.5px;color:#475569;cursor:pointer">' +
      '<input type="checkbox" id="epicvinpro-terms-checkbox" style="width:18px;height:18px;accent-color:#2563eb;cursor:pointer">' +
      '<span>I have read and agree to the purchase confirmation above.</span></label>' +
      '<p style="margin:0 0 12px;text-align:center;color:#0f172a;font-size:12.5px;font-weight:700;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:9px 12px">Payments are securely processed through our payment partner <strong style="color:#2563eb;font-weight:800">Hunza</strong>.</p>' +
      '<div id="epicvinpro-checkout-buttons"></div>' +
      '</div>';

    document.body.appendChild(checkoutOverlay);

    var checkoutModal = getEl('epicvinpro-checkout-modal');
    if (checkoutModal) {
      checkoutModal.addEventListener('click', function (e) { e.stopPropagation(); });
    }

    checkoutOverlay.addEventListener('click', function (e) {
      if (e.target === checkoutOverlay) closeCheckoutModal();
    });

    getEl('epicvinpro-checkout-close').addEventListener('click', closeCheckoutModal);
    getEl('epicvinpro-terms-checkbox').addEventListener('change', function (e) {
      state.acceptedTerms = e.target.checked;
      renderCheckoutButtons();
    });
  }

  function renderCheckoutSummary() {
    var summary = getEl('epicvinpro-checkout-summary');
    if (!summary || !state.currentOrder) return;
    var idLabel = state.currentOrder.vin ? 'VIN' : 'Plate';
    var idValue = state.currentOrder.vin || state.currentOrder.plate || 'N/A';
    var row = function (label, value, last) {
      return '<div style="display:flex;justify-content:space-between;gap:16px;padding:11px 0;' + (last ? '' : 'border-bottom:1px solid #e2e8f0;') + '"><span style="color:#64748b;font-weight:600">' + label + '</span><span style="color:#0f172a;font-weight:600;text-align:right;word-break:break-all">' + value + '</span></div>';
    };
    summary.innerHTML =
      row(idLabel, idValue) +
      row('Email', state.currentOrder.email || 'N/A') +
      (state.currentOrder.carModel ? row('Model', state.currentOrder.carModel) : '') +
      (state.currentOrder.year ? row('Year', state.currentOrder.year) : '') +
      (state.currentOrder.vehicleCategory ? row('Vehicle Type', state.currentOrder.vehicleCategory) : '') +
      row('Report Type', (state.currentOrder.tierName || 'Premium') + ' - ' + formatGbpPrice(state.currentOrder.tierPriceGbp || CARD_PRICE_GBP), true);
  }

  function renderCheckoutButtons() {
    var container = getEl('epicvinpro-checkout-buttons');
    if (!container) return;

    if (state.checkoutLoading) {
      container.innerHTML =
        '<div style="text-align:center;margin-top:15px">' +
        '<div style="border:4px solid rgba(0,0,0,0.1);border-radius:50%;border-top:4px solid #2563eb;width:30px;height:30px;animation:epicvinpro-spin 1s linear infinite;margin:10px auto"></div>' +
        '<p>Opening checkout...</p></div>';
      return;
    }

    var disabled = !state.acceptedTerms;
    var opacity = disabled ? '0.6' : '1';
    var cursor = disabled ? 'not-allowed' : 'pointer';

    container.innerHTML =
      '<button type="button" id="epicvinpro-pay-card" style="width:100%;padding:16px;background:linear-gradient(135deg,#2563eb,#1d4ed8);color:white;border:none;border-radius:14px;font-size:16px;font-weight:700;cursor:' + cursor + ';opacity:' + opacity + ';margin-bottom:10px;box-shadow:0 10px 24px rgba(37,99,235,0.35)" ' + (disabled ? 'disabled' : '') + '>Pay via Card \u2014 ' + formatGbpPrice((state.currentOrder && state.currentOrder.tierPriceGbp) || CARD_PRICE_GBP) + '</button>' +
      '<button type="button" id="epicvinpro-pay-cancel" style="width:100%;padding:15px;background:#f1f5f9;color:#475569;border:none;border-radius:14px;font-size:15px;font-weight:600;cursor:pointer">Cancel</button>';

    getEl('epicvinpro-pay-card').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      payViaCard();
    });
    getEl('epicvinpro-pay-cancel').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeCheckoutModal();
    });
  }

  window.closeCheckoutModal = function () {
    var overlay = getEl('epicvinpro-checkout-overlay');
    if (overlay) {
      overlay.style.display = 'none';
      overlay.setAttribute('aria-hidden', 'true');
    }
    state.checkoutLoading = false;
    state.acceptedTerms = false;
    var checkbox = getEl('epicvinpro-terms-checkbox');
    if (checkbox) checkbox.checked = false;
    renderCheckoutButtons();
  };

  window.openCheckoutModal = function (orderData) {
    injectModals();
    state.currentOrder = orderData;
    state.acceptedTerms = false;
    state.checkoutLoading = false;
    var checkbox = getEl('epicvinpro-terms-checkbox');
    if (checkbox) checkbox.checked = false;
    renderCheckoutSummary();
    renderCheckoutButtons();
    var checkoutOverlay = getEl('epicvinpro-checkout-overlay');
    checkoutOverlay.style.display = 'flex';
    checkoutOverlay.setAttribute('aria-hidden', 'false');
  };

  window.payViaCard = function () {
    if (!state.acceptedTerms) return;
    var tierGbp = (state.currentOrder && state.currentOrder.tierPriceGbp) || CARD_PRICE_GBP;
    try {
      var existing = localStorage.getItem('vinReport');
      var report = existing ? JSON.parse(existing) : (state.currentOrder || {});
      localStorage.setItem('vinReport', JSON.stringify(Object.assign({}, report, state.currentOrder, {
        paymentMethod: 'freemius',
        amountPaid: tierGbp,
        currency: (window.__epicCurrency && window.__epicCurrency.currency) || 'GBP',
        currencySymbol: (window.__epicCurrency && window.__epicCurrency.symbol) || '\u00A3'
      })));
    } catch (e) { /* continue */ }
    state.checkoutLoading = true;
    renderCheckoutButtons();
    window.location.href = FREEMIUS_CHECKOUT_URL;
  };

  window.EPICVINPRO_USE_PAYMENT_MODAL = true;

  function epicvinproHandleFormSubmit(form, e) {
    if (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    var btn = form.querySelector('button[type="submit"]');
    if (typeof window.startSubmit === 'function' && btn) {
      window.startSubmit(e || { preventDefault: function () {} }, btn);
      return;
    }
    var vinInput = form.querySelector('input[name="vin"]');
    var plateInput = form.querySelector('input[name="plate"]');
    var vin = vinInput ? vinInput.value.trim() : '';
    var plate = plateInput ? plateInput.value.trim() : '';
    if (!vin && !plate) return;
    var emailInput = form.querySelector('input[name="customer_email"]');
    var customerEmail = emailInput ? emailInput.value.trim() : '';
    var vehicleTypeSelect = form.querySelector('select[name="vehicle_type"]');
    var vehicleType = vehicleTypeSelect ? vehicleTypeSelect.value : 'basic';
    var modelYear =
      typeof readModelYearFromForm === 'function'
        ? readModelYearFromForm(form)
        : { carModel: '', year: '' };
    var carModel = modelYear.carModel || '';
    var year = modelYear.year || '';
    var vehicleCategory =
      typeof readVehicleCategoryFromForm === 'function'
        ? readVehicleCategoryFromForm(form)
        : '';
    var searchType = vin ? 'vin' : 'plate';
    var done = function () {
      if (typeof window.openPaymentCheckout === 'function') {
        window.openPaymentCheckout(vin, plate, vehicleType, customerEmail, carModel, year, vehicleCategory);
      }
    };
    if (typeof window.sendFormDataToEmail === 'function') {
      Promise.resolve(window.sendFormDataToEmail(vin, plate, null, vehicleType, searchType, customerEmail, carModel, year)).then(done);
    } else {
      done();
    }
  }

  function bindEpicVinProForms() {
    var forms = document.querySelectorAll('.find-vin__form--vin, .find-vin__form--plate');
    forms.forEach(function (form) {
      form.setAttribute('action', '#');
      if (form.dataset.epicvinproBound === '1') return;
      form.dataset.epicvinproBound = '1';
      form.addEventListener('submit', function (e) {
        if (!window.EPICVINPRO_USE_PAYMENT_MODAL) return;
        epicvinproHandleFormSubmit(form, e);
      }, true);
    });
  }

  function blockLegacyCheckoutRedirects() {
    try {
      var nativeAssign = window.location.assign.bind(window.location);
      window.location.assign = function (url) {
        if (window.EPICVINPRO_USE_PAYMENT_MODAL && typeof url === 'string' && url.indexOf('/checkout/') !== -1) {
          return;
        }
        return nativeAssign(url);
      };
    } catch (e) { /* ignore */ }
  }

  blockLegacyCheckoutRedirects();

  function initPaymentForms() {
    injectModals();
    bindEpicVinProForms();
  }

  injectStyles();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initPaymentForms();
      setTimeout(bindEpicVinProForms, 100);
    });
  } else {
    initPaymentForms();
    setTimeout(bindEpicVinProForms, 100);
  }
})();
