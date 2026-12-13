(function () {
  "use strict";

  var SESSION_PIN_KEY = "ssr_admin_pin";
  var currentPin = "";
  var currentStatusFilter = "all";
  var allLoadedBookings = [];
  var pendingDeleteBooking = null;

  var STATUS_LABELS = {
    pending: "Pending",
    in_progress: "In Progress",
    completed: "Completed",
    cancelled: "Cancelled"
  };

  function getEl(id) {
    return document.getElementById(id);
  }

  function showToast(message, isError) {
    var toast = getEl("dashboard-toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle("is-error", Boolean(isError));
    toast.hidden = false;
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function () {
      toast.hidden = true;
    }, 3500);
  }

  function formatDateTime(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function normalizePhoneDigits(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.indexOf("91") === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf("0") === 0) {
      digits = digits.slice(1);
    }
    return digits;
  }

  function setAuthenticatedUI(isAuthed) {
    getEl("login-view").hidden = isAuthed;
    getEl("dashboard-view").hidden = !isAuthed;
    getEl("refresh-btn").hidden = !isAuthed;
    getEl("export-csv-btn").hidden = !isAuthed;
    getEl("logout-btn").hidden = !isAuthed;
  }

  function clearSessionAndShowLogin(message) {
    currentPin = "";
    allLoadedBookings = [];
    try {
      sessionStorage.removeItem(SESSION_PIN_KEY);
    } catch (e) {}
    setAuthenticatedUI(false);
    var errEl = getEl("login-error");
    if (errEl) errEl.textContent = message || "";
    var pinInput = getEl("admin-pin");
    if (pinInput) {
      pinInput.value = "";
      pinInput.focus();
    }
  }

  function apiFetch(url, options) {
    var opts = options || {};
    opts.headers = opts.headers || {};
    if (currentPin) {
      opts.headers["X-Admin-Pin"] = currentPin;
    }
    return fetch(url, opts).then(function (res) {
      if (res.status === 401 && url !== "/api/admin/login") {
        clearSessionAndShowLogin("Session expired or unauthorized. Please enter your PIN again.");
        throw new Error("Unauthorized");
      }
      return res;
    });
  }

  function updateKPIs(counts) {
    var c = counts || {};
    var total = Number(c.total || 0);
    var pending = Number(c.pending || 0);
    var inProgress = Number(c.in_progress || 0);
    var completed = Number(c.completed || 0);
    var cancelled = Number(c.cancelled || 0);

    getEl("kpi-total").textContent = String(total);
    getEl("kpi-pending").textContent = String(pending);
    getEl("kpi-in-progress").textContent = String(inProgress);
    getEl("kpi-completed").textContent = String(completed);

    getEl("count-tab-all").textContent = String(total);
    getEl("count-tab-pending").textContent = String(pending);
    getEl("count-tab-in-progress").textContent = String(inProgress);
    getEl("count-tab-completed").textContent = String(completed);
    getEl("count-tab-cancelled").textContent = String(cancelled);
  }

  function buildBookingRow(booking) {
    var id = booking.id || booking.refId;
    var refId = booking.refId || booking.id;
    var status = booking.status || "pending";
    var digits = normalizePhoneDigits(booking.phone);

    var row = document.createElement("article");
    row.className = "booking-row";
    row.dataset.bookingId = id;

    // 1. Ref & Time
    var cRef = document.createElement("div");
    cRef.className = "booking-cell";
    var lRef = document.createElement("span");
    lRef.className = "cell-mobile-label";
    lRef.textContent = "Reference";
    var refSpan = document.createElement("span");
    refSpan.className = "ref-code";
    refSpan.textContent = refId;
    var timeSpan = document.createElement("span");
    timeSpan.className = "created-time";
    timeSpan.textContent = formatDateTime(booking.createdAt);
    cRef.appendChild(lRef);
    cRef.appendChild(refSpan);
    cRef.appendChild(timeSpan);

    // 2. Customer
    var cCust = document.createElement("div");
    cCust.className = "booking-cell";
    var lCust = document.createElement("span");
    lCust.className = "cell-mobile-label";
    lCust.textContent = "Customer";
    var nameSpan = document.createElement("span");
    nameSpan.className = "customer-name";
    nameSpan.textContent = booking.name || "";
    var linksDiv = document.createElement("div");
    linksDiv.className = "customer-links";

    var callLink = document.createElement("a");
    callLink.className = "mini-link mini-call";
    callLink.href = "tel:+91" + digits;
    callLink.textContent = "Call " + digits;

    var waMsg =
      "Hello " +
      (booking.name || "") +
      ", this is Shri Shyam Refrigeration Losal regarding your " +
      (booking.appliance || "repair") +
      " request (" +
      refId +
      ").";
    var waLink = document.createElement("a");
    waLink.className = "mini-link mini-wa";
    waLink.href = "https://wa.me/91" + digits + "?text=" + encodeURIComponent(waMsg);
    waLink.target = "_blank";
    waLink.rel = "noopener noreferrer";
    waLink.textContent = "WhatsApp";

    linksDiv.appendChild(callLink);
    linksDiv.appendChild(waLink);
    cCust.appendChild(lCust);
    cCust.appendChild(nameSpan);
    cCust.appendChild(linksDiv);

    // 3. Appliance & Slot
    var cApp = document.createElement("div");
    cApp.className = "booking-cell";
    var lApp = document.createElement("span");
    lApp.className = "cell-mobile-label";
    lApp.textContent = "Appliance & Preferred Slot";
    var appSpan = document.createElement("span");
    appSpan.className = "appliance-title";
    appSpan.textContent = booking.appliance || "";
    var slotSpan = document.createElement("span");
    slotSpan.className = "slot-meta";
    slotSpan.textContent = "Slot: " + (booking.slot || "Anytime");
    cApp.appendChild(lApp);
    cApp.appendChild(appSpan);
    cApp.appendChild(slotSpan);

    // 4. Area & Issue
    var cLoc = document.createElement("div");
    cLoc.className = "booking-cell";
    var lLoc = document.createElement("span");
    lLoc.className = "cell-mobile-label";
    lLoc.textContent = "Area & Issue";
    var areaSpan = document.createElement("span");
    areaSpan.className = "area-text";
    areaSpan.textContent = booking.area || "";
    cLoc.appendChild(lLoc);
    cLoc.appendChild(areaSpan);

    if (booking.locationUrl && String(booking.locationUrl).indexOf("https://") === 0) {
      var gpsLink = document.createElement("a");
      gpsLink.className = "mini-link mini-map";
      gpsLink.href = booking.locationUrl;
      gpsLink.target = "_blank";
      gpsLink.rel = "noopener noreferrer";
      gpsLink.textContent = "View GPS Pin ↗";
      cLoc.appendChild(gpsLink);
    }

    var issueP = document.createElement("p");
    issueP.className = "issue-text";
    issueP.textContent = booking.issue || "";
    cLoc.appendChild(issueP);

    // 5. Status & Technician Notes
    var cStatus = document.createElement("div");
    cStatus.className = "booking-cell status-controls";
    var lStatus = document.createElement("span");
    lStatus.className = "cell-mobile-label";
    lStatus.textContent = "Status & Technician Notes";

    var selectRow = document.createElement("div");
    selectRow.className = "status-select-row";

    var badge = document.createElement("span");
    badge.className = "status-pill status-" + status;
    badge.textContent = STATUS_LABELS[status] || status;

    var select = document.createElement("select");
    select.className = "row-status-select";
    select.setAttribute("aria-label", "Status for " + refId);
    ["pending", "in_progress", "completed", "cancelled"].forEach(function (st) {
      var opt = document.createElement("option");
      opt.value = st;
      opt.textContent = STATUS_LABELS[st];
      if (st === status) opt.selected = true;
      select.appendChild(opt);
    });

    selectRow.appendChild(badge);
    selectRow.appendChild(select);

    var notesInput = document.createElement("textarea");
    notesInput.className = "row-notes-input";
    notesInput.rows = 2;
    notesInput.placeholder = "Add technician notes (parts, quote, assigned tech)...";
    notesInput.value = booking.notes || "";
    notesInput.setAttribute("aria-label", "Technician notes for " + refId);

    cStatus.appendChild(lStatus);
    cStatus.appendChild(selectRow);
    cStatus.appendChild(notesInput);

    // 6. Actions
    var cActions = document.createElement("div");
    cActions.className = "booking-cell row-actions";

    var saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "btn btn-primary btn-sm";
    saveBtn.textContent = "Save";

    var deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger-outline btn-sm";
    deleteBtn.textContent = "Delete";

    var feedback = document.createElement("span");
    feedback.className = "row-save-feedback";

    select.addEventListener("change", function () {
      var nextStatus = select.value;
      badge.className = "status-pill status-" + nextStatus;
      badge.textContent = STATUS_LABELS[nextStatus] || nextStatus;
    });

    saveBtn.addEventListener("click", function () {
      saveBtn.disabled = true;
      saveBtn.textContent = "Saving...";
      feedback.textContent = "";

      apiFetch("/api/bookings/" + encodeURIComponent(id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: select.value,
          notes: notesInput.value.trim()
        })
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data || !result.data.ok) {
            throw new Error((result.data && result.data.error) || "Failed to update booking");
          }
          feedback.textContent = "Saved";
          showToast("Updated booking " + refId + ".");
          loadBookings(true);
        })
        .catch(function (err) {
          if (err && err.message !== "Unauthorized") {
            showToast(err.message || "Could not save booking update.", true);
          }
        })
        .finally(function () {
          saveBtn.disabled = false;
          saveBtn.textContent = "Save";
        });
    });

    deleteBtn.addEventListener("click", function () {
      openDeleteModal(booking);
    });

    cActions.appendChild(saveBtn);
    cActions.appendChild(deleteBtn);
    cActions.appendChild(feedback);

    row.appendChild(cRef);
    row.appendChild(cCust);
    row.appendChild(cApp);
    row.appendChild(cLoc);
    row.appendChild(cStatus);
    row.appendChild(cActions);

    return row;
  }

  function renderBookingsList() {
    var listEl = getEl("bookings-list");
    var emptyEl = getEl("bookings-empty");
    var query = (getEl("booking-search").value || "").trim().toLowerCase();

    var filtered = allLoadedBookings.filter(function (b) {
      if (!query) return true;
      var haystack = [
        b.refId,
        b.id,
        b.name,
        b.phone,
        b.appliance,
        b.area,
        b.slot,
        b.issue,
        b.notes
      ]
        .join(" ")
        .toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    listEl.innerHTML = "";
    if (!filtered.length) {
      emptyEl.hidden = false;
      return;
    }

    emptyEl.hidden = true;
    filtered.forEach(function (booking) {
      listEl.appendChild(buildBookingRow(booking));
    });
  }

  function loadBookings(quiet) {
    var loadingEl = getEl("bookings-loading");
    var emptyEl = getEl("bookings-empty");
    if (!quiet) {
      loadingEl.hidden = false;
      emptyEl.hidden = true;
    }

    var url = "/api/bookings";
    if (currentStatusFilter && currentStatusFilter !== "all") {
      url += "?status=" + encodeURIComponent(currentStatusFilter);
    }

    return apiFetch(url)
      .then(function (res) {
        return res.json().then(function (data) {
          return { ok: res.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.data || !result.data.ok) {
          throw new Error((result.data && result.data.error) || "Failed to load bookings");
        }
        allLoadedBookings = result.data.bookings || [];
        updateKPIs(result.data.counts);
        renderBookingsList();
      })
      .catch(function (err) {
        if (err && err.message !== "Unauthorized") {
          showToast(err.message || "Unable to load bookings from server.", true);
        }
      })
      .finally(function () {
        loadingEl.hidden = true;
      });
  }

  function openDeleteModal(booking) {
    pendingDeleteBooking = booking;
    var modal = getEl("delete-modal");
    var desc = getEl("delete-modal-desc");
    var refId = booking.refId || booking.id;
    desc.textContent =
      "Permanently delete booking " +
      refId +
      " for " +
      (booking.name || "customer") +
      "? This cannot be undone.";
    modal.hidden = false;
    getEl("confirm-delete-btn").focus();
  }

  function closeDeleteModal() {
    pendingDeleteBooking = null;
    getEl("delete-modal").hidden = true;
  }

  function initDeleteModal() {
    var modal = getEl("delete-modal");
    var cancelBtn = getEl("cancel-delete-btn");
    var confirmBtn = getEl("confirm-delete-btn");
    var backdrop = getEl("delete-modal-backdrop");

    cancelBtn.addEventListener("click", closeDeleteModal);
    backdrop.addEventListener("click", closeDeleteModal);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) {
        closeDeleteModal();
      }
    });

    confirmBtn.addEventListener("click", function () {
      if (!pendingDeleteBooking) return;
      var id = pendingDeleteBooking.id || pendingDeleteBooking.refId;
      var refId = pendingDeleteBooking.refId || pendingDeleteBooking.id;
      confirmBtn.disabled = true;
      confirmBtn.textContent = "Deleting...";

      apiFetch("/api/bookings/" + encodeURIComponent(id), {
        method: "DELETE"
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data || !result.data.ok) {
            throw new Error((result.data && result.data.error) || "Failed to delete booking");
          }
          closeDeleteModal();
          showToast("Deleted booking " + refId + ".");
          loadBookings(true);
        })
        .catch(function (err) {
          if (err && err.message !== "Unauthorized") {
            showToast(err.message || "Could not delete booking.", true);
          }
        })
        .finally(function () {
          confirmBtn.disabled = false;
          confirmBtn.textContent = "Delete Booking";
        });
    });
  }

  function initLogin() {
    var form = getEl("login-form");
    var pinInput = getEl("admin-pin");
    var errEl = getEl("login-error");
    var submitBtn = getEl("login-submit-btn");

    pinInput.addEventListener("input", function () {
      errEl.textContent = "";
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var pin = pinInput.value.trim();
      if (!pin) {
        errEl.textContent = "Please enter the workshop PIN.";
        pinInput.focus();
        return;
      }

      errEl.textContent = "";
      submitBtn.disabled = true;
      submitBtn.textContent = "Verifying...";

      fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pin })
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (data) {
              return { ok: res.ok, status: res.status, data: data };
            });
        })
        .then(function (result) {
          if (!result.ok || !result.data || !result.data.ok) {
            errEl.textContent = (result.data && result.data.error) || "Invalid PIN. Please try again.";
            pinInput.focus();
            return;
          }
          currentPin = pin;
          try {
            sessionStorage.setItem(SESSION_PIN_KEY, pin);
          } catch (err) {}
          setAuthenticatedUI(true);
          loadBookings(false);
        })
        .catch(function () {
          errEl.textContent = "Could not connect to workshop backend server.";
        })
        .finally(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = "Unlock Dashboard";
        });
    });
  }

  function initToolbarAndHeader() {
    var searchInput = getEl("booking-search");
    var tabs = document.querySelectorAll(".status-tab");
    var refreshBtn = getEl("refresh-btn");
    var exportBtn = getEl("export-csv-btn");
    var logoutBtn = getEl("logout-btn");

    searchInput.addEventListener("input", renderBookingsList);

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        currentStatusFilter = tab.dataset.status || "all";
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        loadBookings(false);
      });
    });

    refreshBtn.addEventListener("click", function () {
      loadBookings(false).then(function () {
        showToast("Bookings refreshed.");
      });
    });

    exportBtn.addEventListener("click", function () {
      exportBtn.disabled = true;
      exportBtn.textContent = "Exporting...";

      apiFetch("/api/bookings/export.csv")
        .then(function (res) {
          if (!res.ok) throw new Error("Failed to export CSV");
          return res.blob();
        })
        .then(function (blob) {
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url;
          a.download = "shri-shyam-bookings.csv";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () {
            URL.revokeObjectURL(url);
          }, 1000);
          showToast("CSV downloaded.");
        })
        .catch(function (err) {
          if (err && err.message !== "Unauthorized") {
            showToast(err.message || "Could not export CSV.", true);
          }
        })
        .finally(function () {
          exportBtn.disabled = false;
          exportBtn.textContent = "Export CSV";
        });
    });

    logoutBtn.addEventListener("click", function () {
      clearSessionAndShowLogin("");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initLogin();
    initToolbarAndHeader();
    initDeleteModal();

    var savedPin = "";
    try {
      savedPin = sessionStorage.getItem(SESSION_PIN_KEY) || "";
    } catch (e) {}

    if (savedPin) {
      currentPin = savedPin;
      setAuthenticatedUI(true);
      loadBookings(false);
    } else {
      setAuthenticatedUI(false);
    }
  });
})();
