(function () {
  'use strict';

  function showToast(message, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type ? 'toast-' + type : ''}`;
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 4200);
  }

  // Mobile Menu Toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const isOpen = mobileDrawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Emergency Modal
  const modal = document.getElementById('emergencyModal');
  const openModalBtns = document.querySelectorAll('[data-open-emergency]');
  const closeModalBtns = document.querySelectorAll('[data-close-emergency]');
  const emergencyForm = document.getElementById('emergencyDispatchForm');
  const emergencyResult = document.getElementById('emergencyDispatchResult');
  const emergencyError = document.getElementById('emergencyDispatchError');

  function openEmergencyModal(presetType) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    if (presetType && emergencyForm) {
      const select = emergencyForm.querySelector('[name="emergencyType"]');
      if (select) {
        for (const opt of select.options) {
          if (opt.value.toLowerCase().includes(presetType.toLowerCase())) {
            select.value = opt.value;
            break;
          }
        }
      }
    }
    const firstInput = modal.querySelector('input, select, button');
    if (firstInput) firstInput.focus();
  }

  function closeEmergencyModal() {
    if (!modal) return;
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  openModalBtns.forEach((btn) => {
    btn.addEventListener('click', () => openEmergencyModal(btn.getAttribute('data-preset-type')));
  });

  closeModalBtns.forEach((btn) => {
    btn.addEventListener('click', closeEmergencyModal);
  });

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeEmergencyModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeEmergencyModal();
      }
    });
  }

  if (emergencyForm) {
    emergencyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (emergencyError) emergencyError.classList.add('hidden');
      const submitBtn = emergencyForm.querySelector('button[type="submit"]');
      const originalLabel = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Dispatching Team...';
      }

      const payload = Object.fromEntries(new FormData(emergencyForm).entries());
      try {
        const res = await fetch('/emergency/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Unable to submit request. Call 1066 immediately.');
        }

        emergencyForm.classList.add('hidden');
        if (emergencyResult) {
          emergencyResult.classList.remove('hidden');
          const refEl = document.getElementById('dispatchRefCode');
          const etaEl = document.getElementById('dispatchEta');
          if (refEl) refEl.textContent = data.request.referenceCode;
          if (etaEl) etaEl.textContent = data.request.estimatedArrival;
        }
        showToast('Emergency dispatch request received!', 'success');
      } catch (err) {
        if (emergencyError) {
          emergencyError.textContent = err.message;
          emergencyError.classList.remove('hidden');
        }
        showToast(err.message, 'error');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
      }
    });
  }

  const resetEmergencyBtn = document.getElementById('resetEmergencyFormBtn');
  if (resetEmergencyBtn && emergencyForm && emergencyResult) {
    resetEmergencyBtn.addEventListener('click', () => {
      emergencyForm.reset();
      emergencyResult.classList.add('hidden');
      emergencyForm.classList.remove('hidden');
    });
  }

  // Password Visibility Toggle
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });

  // Signup Role-dependent Specialty Field
  const specialtyWrap = document.getElementById('doctorSpecialtyWrap');
  document.querySelectorAll('input[name="role"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      if (specialtyWrap) {
        specialtyWrap.classList.toggle('hidden', radio.value !== 'doctor' || !radio.checked);
      }
    });
  });

  // Landing Page Doctor Directory Filter
  const doctorSearch = document.getElementById('doctorSearchInput');
  const doctorSpecialty = document.getElementById('doctorSpecialtyFilter');
  const doctorEmergencyBtn = document.getElementById('doctorEmergencyToggle');
  const doctorCards = document.querySelectorAll('[data-doctor-card]');
  const doctorEmptyState = document.getElementById('doctorEmptyState');
  const doctorCountLabel = document.getElementById('doctorCountLabel');

  let emergencyOnly = false;
  function filterDoctors() {
    if (!doctorCards.length) return;
    const q = doctorSearch ? doctorSearch.value.trim().toLowerCase() : '';
    const spec = doctorSpecialty ? doctorSpecialty.value.toLowerCase() : 'all';
    let visible = 0;

    doctorCards.forEach((card) => {
      const name = (card.getAttribute('data-name') || '').toLowerCase();
      const cardSpec = (card.getAttribute('data-specialty') || '').toLowerCase();
      const hospital = (card.getAttribute('data-hospital') || '').toLowerCase();
      const isEr = card.getAttribute('data-emergency') === 'true';

      const matchesQ = !q || name.includes(q) || cardSpec.includes(q) || hospital.includes(q);
      const matchesSpec = spec === 'all' || cardSpec === spec;
      const matchesEr = !emergencyOnly || isEr;
      const show = matchesQ && matchesSpec && matchesEr;

      card.classList.toggle('hidden', !show);
      if (show) visible += 1;
    });

    if (doctorEmptyState) doctorEmptyState.classList.toggle('hidden', visible > 0);
    if (doctorCountLabel) doctorCountLabel.textContent = `${visible} specialist${visible === 1 ? '' : 's'} shown`;
  }

  if (doctorSearch) doctorSearch.addEventListener('input', filterDoctors);
  if (doctorSpecialty) doctorSpecialty.addEventListener('change', filterDoctors);
  if (doctorEmergencyBtn) {
    doctorEmergencyBtn.addEventListener('click', () => {
      emergencyOnly = !emergencyOnly;
      doctorEmergencyBtn.classList.toggle('active', emergencyOnly);
      doctorEmergencyBtn.setAttribute('aria-pressed', String(emergencyOnly));
      filterDoctors();
    });
  }

  // Booking Page Live Summary & Slot Selection
  const bookingForm = document.getElementById('bookingForm');
  if (bookingForm) {
    const doctorSelect = document.getElementById('doctorName');
    const deptSelect = document.getElementById('department');
    const dateInput = document.getElementById('appointmentDate');
    const patientInput = document.getElementById('patientName');

    const sumPatient = document.getElementById('sumPatient');
    const sumDoctor = document.getElementById('sumDoctor');
    const sumDept = document.getElementById('sumDept');
    const sumDate = document.getElementById('sumDate');
    const sumUrgency = document.getElementById('sumUrgency');

    function updateSummary() {
      if (sumPatient) sumPatient.textContent = (patientInput && patientInput.value.trim()) || '—';
      if (sumDoctor) sumDoctor.textContent = (doctorSelect && doctorSelect.value) || 'Select a specialist';
      if (sumDept) sumDept.textContent = (deptSelect && deptSelect.value) || 'General Medicine';
      if (sumDate) {
        sumDate.textContent =
          dateInput && dateInput.value ? new Date(dateInput.value).toLocaleString() : 'Choose date & time';
      }
      const checkedUrgency = bookingForm.querySelector('input[name="urgency"]:checked');
      if (sumUrgency && checkedUrgency) {
        const label = checkedUrgency.value.charAt(0).toUpperCase() + checkedUrgency.value.slice(1);
        sumUrgency.textContent = label;
      }
    }

    if (doctorSelect) {
      doctorSelect.addEventListener('change', () => {
        const selected = doctorSelect.options[doctorSelect.selectedIndex];
        const spec = selected ? selected.getAttribute('data-specialty') : '';
        if (spec && deptSelect) deptSelect.value = spec;
        updateSummary();
      });
    }

    [deptSelect, dateInput, patientInput].forEach((el) => {
      if (el) el.addEventListener('input', updateSummary);
      if (el) el.addEventListener('change', updateSummary);
    });
    bookingForm.querySelectorAll('input[name="urgency"]').forEach((r) => {
      r.addEventListener('change', updateSummary);
    });

    document.querySelectorAll('[data-quick-slot]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const offsetDays = parseInt(chip.getAttribute('data-day-offset') || '0', 10);
        const timeStr = chip.getAttribute('data-time') || '10:00';
        const target = new Date();
        target.setDate(target.getDate() + offsetDays);
        const [hh, mm] = timeStr.split(':');
        target.setHours(parseInt(hh, 10), parseInt(mm, 10), 0, 0);
        const pad = (n) => String(n).padStart(2, '0');
        const localVal = `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}T${pad(target.getHours())}:${pad(target.getMinutes())}`;
        if (dateInput) dateInput.value = localVal;
        document.querySelectorAll('[data-quick-slot]').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        updateSummary();
      });
    });

    updateSummary();
  }

  // Dashboard Table Search & Filter + Subtle Initial Skeleton Fade
  const apptSearch = document.getElementById('appointmentSearch');
  const apptUrgency = document.getElementById('appointmentUrgencyFilter');
  const apptRows = document.querySelectorAll('[data-appointment-row]');
  const apptEmptyFilter = document.getElementById('appointmentFilterEmpty');

  function filterAppointments() {
    if (!apptRows.length) return;
    const q = apptSearch ? apptSearch.value.trim().toLowerCase() : '';
    const urg = apptUrgency ? apptUrgency.value.toLowerCase() : 'all';
    let shown = 0;

    apptRows.forEach((row) => {
      const text = (row.getAttribute('data-search') || '').toLowerCase();
      const rowUrg = (row.getAttribute('data-urgency') || 'routine').toLowerCase();
      const ok = (!q || text.includes(q)) && (urg === 'all' || rowUrg === urg);
      row.classList.toggle('hidden', !ok);
      if (ok) shown += 1;
    });

    if (apptEmptyFilter) apptEmptyFilter.classList.toggle('hidden', shown > 0);
  }

  if (apptSearch) apptSearch.addEventListener('input', filterAppointments);
  if (apptUrgency) apptUrgency.addEventListener('change', filterAppointments);

  // Dashboard Tabs
  document.querySelectorAll('[data-tab-group]').forEach((group) => {
    const buttons = group.querySelectorAll('[data-tab-target]');
    const groupName = group.getAttribute('data-tab-group');
    const panels = document.querySelectorAll(`[data-tab-panel-group="${groupName}"]`);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab-target');
        buttons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        panels.forEach((p) => {
          p.classList.toggle('hidden', p.getAttribute('data-tab-panel') !== target);
        });
      });
    });
  });

  // Print Summary Button
  document.querySelectorAll('[data-print-page]').forEach((btn) => {
    btn.addEventListener('click', () => window.print());
  });

  // Loading button feedback for standard forms
  document.querySelectorAll('form[data-submit-loading]').forEach((form) => {
    form.addEventListener('submit', () => {
      const btn = form.querySelector('button[type="submit"]');
      if (btn && !btn.disabled) {
        btn.disabled = true;
        btn.textContent = btn.getAttribute('data-loading-text') || 'Please wait...';
      }
    });
  });

  // Animate stat numbers cleanly on About Us page
  const statEls = document.querySelectorAll('[data-count-target]');
  if (statEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const raw = el.getAttribute('data-count-target') || '';
          const numeric = parseInt(raw.replace(/[^\d]/g, ''), 10);
          if (!numeric) return;
          const suffix = raw.replace(/[\d,]/g, '');
          const start = performance.now();
          const duration = 900;

          function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = `${Math.round(numeric * eased).toLocaleString()}${suffix}`;
            if (progress < 1) requestAnimationFrame(step);
            else el.textContent = raw;
          }
          requestAnimationFrame(step);
          observer.unobserve(el);
        });
      },
      { threshold: 0.3 }
    );
    statEls.forEach((el) => observer.observe(el));
  }
})();
