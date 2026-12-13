(function () {
  "use strict";

  var WHATSAPP_NUMBER = "919610004365";

  var TRANSLATIONS = {
    en: {
      nav_services: "Services",
      nav_gallery: "Photos",
      nav_reviews: "Reviews & Trust",
      nav_book: "Book Repair",
      nav_location: "Location & Hours",
      hero_location_pill: "Ward No. 01, Didwana Road, Losal",
      hero_title:
        'Fast &amp; Trusted <span class="text-accent">AC, Air Cooler &amp; RO Water Purifier</span> Repair in Losal',
      hero_subtitle:
        "Shri Shyam Refrigeration Losal — your local appliance &amp; cooling specialists for Split &amp; Window AC, Desert &amp; Room Air Coolers, RO/UV Water Purifiers, Refrigerators, Washing Machines, Geysers &amp; Deep Freezers.",
      cta_call_now: "Call Now: 096100 04365",
      cta_book_repair: "Book Repair",
      trust_1: "Open till 12 AM · Sunday 24 Hours",
      trust_2: "4.9 ★ Rated Local Workshop",
      trust_3: "Serving Losal &amp; Nearby Sikar Areas",
      stat_rating: "Google Maps Rating",
      stat_appliances: "Appliance Categories",
      stat_hours: "Late Evening Service",
      services_eyebrow: "Our Specialized Services",
      services_title: "Complete Cooling &amp; Water Purifier Care",
      services_desc:
        "Whether your AC needs gas charging before peak Rajasthan heat, your air cooler motor stopped spinning, or your RO water purifier needs a membrane change — call our Didwana Road workshop for prompt service.",
      tab_all: "All Services",
      tab_ac: "AC Repair &amp; Service",
      tab_cooler: "Air Cooler Repair",
      tab_ro: "RO Water Purifier",
      srv_ac_title: "AC Repair &amp; Service",
      srv_ac_desc:
        "Complete diagnostics, seasonal servicing, gas refilling, and outdoor/indoor unit installation for Inverter, Split, and Window ACs.",
      srv_cooler_title: "Air Cooler &amp; Water Cooler Repair",
      srv_cooler_desc:
        "Quick repair and seasonal tune-ups for residential desert coolers, fiber coolers, and commercial water coolers.",
      srv_ro_title: "Water Purifier / RO Filter Service",
      srv_ro_desc:
        "Clean, safe drinking water maintenance for all major domestic and commercial RO filter water machines.",
      extra_title: "Also Repaired &amp; Serviced at Our Workshop",
      extra_sub: "Directly listed on Shri Shyam Refrigeration Losal’s official service profile:",
      gallery_eyebrow: "Work &amp; Workshop Showcase",
      gallery_title: "Photo Gallery",
      gallery_desc:
        "Real field installations, workshop storefront, and appliance repair photos from Shri Shyam Refrigeration Losal’s Google Maps listing.",
      reviews_eyebrow: "Verified Google Reputation",
      reviews_title: "Trusted by Families &amp; Shops in Losal",
      book_eyebrow: "Fast Callback &amp; Visit",
      book_title: "Book a Repair or Request Callback",
      book_desc:
        "Fill out your appliance details below. Once validated, you get an instant booking reference and a one-tap WhatsApp confirmation sent straight to Shri Shyam Refrigeration (096100 04365).",
      loc_eyebrow: "Visit or Call Us",
      loc_title: "Location, Hours &amp; Directions",
      loc_desc: "Find Shri Shyam Refrigeration on Didwana Road in Losal, Sikar district, Rajasthan.",
      lbl_name: 'Your Name <span class="req">*</span>',
      lbl_phone: 'Mobile Number <span class="req">*</span>',
      lbl_appliance: 'Appliance / Service <span class="req">*</span>',
      lbl_slot: "Preferred Time",
      lbl_area: 'Area / Address in Losal <span class="req">*</span>',
      lbl_issue: "Problem / Service Needed",
      btn_current_location: "Select Current Location",
      ph_name: "Enter your full name",
      ph_phone: "Enter 10-digit mobile number",
      ph_area: "Enter your address, ward, or landmark",
      ph_issue: "Describe the issue (optional)"
    },
    hi: {
      nav_services: "सेवाएं",
      nav_gallery: "फोटो गैलरी",
      nav_reviews: "रिव्यू और भरोसा",
      nav_book: "रिपेयर बुक करें",
      nav_location: "पता व समय",
      hero_location_pill: "वार्ड नं. 01, डीडवाना रोड, लोसल",
      hero_title:
        'लोसल में भरोसेमंद <span class="text-accent">AC, एयर कूलर और RO वाटर प्यूरीफायर</span> रिपेयर व सर्विस',
      hero_subtitle:
        "श्री श्याम रेफ्रिजरेशन लोसल — स्प्लिट व विंडो ए.सी., डेजर्ट व रूम एयर कूलर, आर.ओ. वाटर प्यूरीफायर, फ्रिज, वाशिंग मशीन, गीजर और डी-फ्रिज की अनुभवी सर्विस।",
      cta_call_now: "अभी कॉल करें: 096100 04365",
      cta_book_repair: "रिपेयर बुक करें",
      trust_1: "रात 12 बजे तक खुला · रविवार 24 घंटे",
      trust_2: "4.9 ★ Google Maps रेटिंग",
      trust_3: "लोसल व आसपास के सीकर क्षेत्रों में सेवा",
      stat_rating: "गूगल मैप्स रेटिंग",
      stat_appliances: "उपकरण श्रेणियां",
      stat_hours: "रात तक सेवा उपलब्ध",
      services_eyebrow: "हमारी प्रमुख सेवाएं",
      services_title: "ए.सी., कूलर और आर.ओ. की संपूर्ण सर्विस",
      services_desc:
        "ए.सी. गैस रिफिलिंग हो, कूलर मोटर रिपेयर या आर.ओ. मेंब्रेन व TDS जांच — तुरंत समाधान के लिए डीडवाना रोड स्थित हमारे वर्कशॉप पर संपर्क करें।",
      tab_all: "सभी सेवाएं",
      tab_ac: "AC रिपेयर व सर्विस",
      tab_cooler: "एयर कूलर रिपेयर",
      tab_ro: "RO वाटर प्यूरीफायर",
      srv_ac_title: "AC रिपेयर एवं सर्विस",
      srv_ac_desc: "इनवर्टर, स्प्लिट और विंडो ए.सी. की सर्विसिंग, गैस चार्जिंग, लीक जांच और इंस्टॉलेशन।",
      srv_cooler_title: "एयर कूलर एवं वाटर कूलर रिपेयर",
      srv_cooler_desc: "घरेलू डेजर्ट कूलर, फाइबर कूलर और वाटर कूलर की मोटर, पंप व पैड सर्विस।",
      srv_ro_title: "RO वाटर प्यूरीफायर / फिल्टर मशीन सर्विस",
      srv_ro_desc: "सभी घरेलू और कमर्शियल आर.ओ. मशीनों की रिपेयर, फिल्टर/मेंब्रेन बदलाव और TDS जांच।",
      extra_title: "अन्य उपकरण जिनकी सर्विस की जाती है",
      extra_sub: "श्री श्याम रेफ्रिजरेशन लोसल की Google Maps प्रोफाइल पर सूचीबद्ध:",
      gallery_eyebrow: "कार्य एवं वर्कशॉप झलक",
      gallery_title: "फोटो गैलरी",
      gallery_desc:
        "हमारे वर्कशॉप और Google Maps से वास्तविक ए.सी. इंस्टॉलेशन, फ्रिज रिपेयर और दुकान की तस्वीरें।",
      reviews_eyebrow: "गूगल मैप्स प्रतिष्ठा",
      reviews_title: "लोसल के परिवारों और दुकानों का भरोसा",
      book_eyebrow: "तुरंत कॉलबैक",
      book_title: "रिपेयर बुक करें या कॉलबैक मांगें",
      book_desc:
        "नीचे अपने उपकरण की जानकारी भरें। सबमिट करने पर तुरंत रेफरेंस नंबर और WhatsApp मैसेज तैयार हो जाएगा।",
      loc_eyebrow: "वर्कशॉप का पता",
      loc_title: "लोकेशन, समय और दिशा-निर्देश",
      loc_desc: "डीडवाना रोड, वार्ड नं. 01, लोसल, जिला सीकर (राजस्थान)।",
      lbl_name: 'आपका नाम <span class="req">*</span>',
      lbl_phone: 'मोबाइल नंबर <span class="req">*</span>',
      lbl_appliance: 'उपकरण / सेवा <span class="req">*</span>',
      lbl_slot: "पसंदीदा समय",
      lbl_area: 'लोसल में पता / वार्ड <span class="req">*</span>',
      lbl_issue: "समस्या / सर्विस विवरण",
      btn_current_location: "वर्तमान लोकेशन चुनें",
      ph_name: "अपना पूरा नाम लिखें",
      ph_phone: "10 अंकों का मोबाइल नंबर लिखें",
      ph_area: "अपना पता, वार्ड या नजदीकी पहचान लिखें",
      ph_issue: "समस्या या सर्विस का विवरण लिखें (वैकल्पिक)"
    }
  };

  function initLanguageToggle() {
    var toggleBtn = document.getElementById("lang-toggle");
    if (!toggleBtn) return;

    var currentLang = "en";
    var options = toggleBtn.querySelectorAll(".lang-option");

    toggleBtn.addEventListener("click", function () {
      currentLang = currentLang === "en" ? "hi" : "en";
      document.documentElement.lang = currentLang;

      options.forEach(function (opt) {
        opt.classList.toggle("is-active", opt.dataset.lang === currentLang);
      });

      var dict = TRANSLATIONS[currentLang];
      document.querySelectorAll("[data-i18n]").forEach(function (el) {
        var key = el.getAttribute("data-i18n");
        if (dict[key]) {
          el.innerHTML = dict[key];
        }
      });
      document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
        var key = el.getAttribute("data-i18n-placeholder");
        if (dict[key]) {
          el.setAttribute("placeholder", dict[key]);
        }
      });
    });
  }

  function initMobileMenu() {
    var menuBtn = document.getElementById("menu-toggle");
    var mobileMenu = document.getElementById("mobile-menu");
    if (!menuBtn || !mobileMenu) return;

    function setOpen(isOpen) {
      menuBtn.setAttribute("aria-expanded", String(isOpen));
      mobileMenu.hidden = !isOpen;
    }

    menuBtn.addEventListener("click", function () {
      var isExpanded = menuBtn.getAttribute("aria-expanded") === "true";
      setOpen(!isExpanded);
    });

    mobileMenu.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setOpen(false);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mobileMenu.hidden) {
        setOpen(false);
        menuBtn.focus();
      }
    });
  }

  function initServiceTabs() {
    var tabs = document.querySelectorAll(".tab-btn");
    var cards = document.querySelectorAll(".service-card");
    if (!tabs.length || !cards.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var filter = tab.dataset.filter;

        tabs.forEach(function (btn) {
          var active = btn === tab;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-selected", String(active));
        });

        cards.forEach(function (card) {
          var matches = filter === "all" || card.dataset.category === filter;
          card.classList.toggle("is-hidden", !matches);
        });
      });
    });
  }

  function initServicePrefill() {
    var buttons = document.querySelectorAll(".book-service-btn");
    var applianceSelect = document.getElementById("appliance-type");
    var bookingSection = document.getElementById("booking");
    var nameInput = document.getElementById("customer-name");
    var form = document.getElementById("booking-form");
    var confirmation = document.getElementById("booking-confirmation");

    if (!buttons.length || !applianceSelect || !bookingSection) return;

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetAppliance = btn.dataset.appliance;

        if (form && confirmation && form.hidden) {
          confirmation.hidden = true;
          form.hidden = false;
        }

        if (targetAppliance) {
          applianceSelect.value = targetAppliance;
          var group = applianceSelect.closest(".form-group");
          if (group) group.classList.remove("has-error");
          var err = document.getElementById("error-appliance");
          if (err) err.textContent = "";
        }

        bookingSection.scrollIntoView({ behavior: "smooth" });
        setTimeout(function () {
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 400);
      });
    });
  }

  function normalizeIndianPhone(raw) {
    var digits = raw.replace(/\D/g, "");
    if (digits.length === 12 && digits.indexOf("91") === 0) {
      digits = digits.slice(2);
    } else if (digits.length === 11 && digits.indexOf("0") === 0) {
      digits = digits.slice(1);
    }
    return digits;
  }

  function setFieldError(inputEl, errorEl, message) {
    var group = inputEl.closest(".form-group");
    if (message) {
      if (group) group.classList.add("has-error");
      errorEl.textContent = message;
      inputEl.setAttribute("aria-invalid", "true");
    } else {
      if (group) group.classList.remove("has-error");
      errorEl.textContent = "";
      inputEl.removeAttribute("aria-invalid");
    }
  }

  function addSummaryLine(container, label, value) {
    var row = document.createElement("div");
    var strong = document.createElement("strong");
    strong.textContent = label + ": ";
    var span = document.createElement("span");
    span.textContent = value;
    row.appendChild(strong);
    row.appendChild(span);
    container.appendChild(row);
  }

  function initBookingForm() {
    var form = document.getElementById("booking-form");
    var confirmation = document.getElementById("booking-confirmation");
    var refEl = document.getElementById("confirm-ref-id");
    var statusBadgeEl = document.getElementById("confirm-status-badge");
    var titleEl = document.getElementById("confirm-title");
    var noteEl = document.getElementById("confirm-note");
    var summaryEl = document.getElementById("confirm-summary");
    var waLinkEl = document.getElementById("confirm-whatsapp-link");
    var resetBtn = document.getElementById("reset-booking-btn");
    var submitBtn = document.getElementById("submit-booking-btn");
    var serverErrorEl = document.getElementById("form-server-error");

    if (!form || !confirmation) return;

    var nameInput = document.getElementById("customer-name");
    var phoneInput = document.getElementById("customer-phone");
    var applianceInput = document.getElementById("appliance-type");
    var slotInput = document.getElementById("preferred-slot");
    var areaInput = document.getElementById("customer-area");
    var issueInput = document.getElementById("issue-details");

    var detectLocBtn = document.getElementById("detect-location-btn");
    var detectLocText = document.getElementById("detect-location-text");
    var locStatusEl = document.getElementById("location-status");
    var locPreviewLink = document.getElementById("location-preview-link");
    var clearLocBtn = document.getElementById("clear-location-btn");
    var locFeedbackEl = document.getElementById("location-feedback");
    var currentLocationUrl = "";

    var nameErr = document.getElementById("error-name");
    var phoneErr = document.getElementById("error-phone");
    var applianceErr = document.getElementById("error-appliance");
    var areaErr = document.getElementById("error-area");

    function clearLocationState() {
      currentLocationUrl = "";
      if (locStatusEl) locStatusEl.hidden = true;
      if (locPreviewLink) locPreviewLink.href = "#";
      if (locFeedbackEl) {
        locFeedbackEl.hidden = true;
        locFeedbackEl.textContent = "";
      }
    }

    function setPinnedLocation(url) {
      currentLocationUrl = url;
      if (locFeedbackEl) {
        locFeedbackEl.hidden = true;
        locFeedbackEl.textContent = "";
      }
      if (locPreviewLink) locPreviewLink.href = url;
      if (locStatusEl) locStatusEl.hidden = false;
    }

    function showLocationFeedback(msg) {
      if (locFeedbackEl) {
        locFeedbackEl.textContent = msg;
        locFeedbackEl.hidden = false;
      }
    }

    if (clearLocBtn) {
      clearLocBtn.addEventListener("click", function () {
        clearLocationState();
      });
    }

    if (detectLocBtn) {
      detectLocBtn.addEventListener("click", function () {
        clearServerError();
        if (!navigator.geolocation) {
          showLocationFeedback("GPS location is not supported on this device. Please type your address manually.");
          return;
        }

        var lang = document.documentElement.lang === "hi" ? "hi" : "en";
        var defaultBtnLabel = TRANSLATIONS[lang].btn_current_location;
        detectLocBtn.disabled = true;
        if (detectLocText) {
          detectLocText.textContent = lang === "hi" ? "लोकेशन खोज रहे हैं..." : "Detecting location...";
        }
        if (locFeedbackEl) {
          locFeedbackEl.hidden = true;
          locFeedbackEl.textContent = "";
        }

        navigator.geolocation.getCurrentPosition(
          function (pos) {
            var lat = pos.coords.latitude;
            var lng = pos.coords.longitude;
            var mapUrl = "https://maps.google.com/?q=" + lat.toFixed(6) + "," + lng.toFixed(6);
            var fallbackArea = "GPS Location (" + lat.toFixed(5) + ", " + lng.toFixed(5) + ")";

            setPinnedLocation(mapUrl);
            setFieldError(areaInput, areaErr, "");

            var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
            var timer = controller
              ? setTimeout(function () {
                  controller.abort();
                }, 4000)
              : null;

            fetch(
              "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" +
                encodeURIComponent(lat) +
                "&lon=" +
                encodeURIComponent(lng),
              controller ? { signal: controller.signal } : undefined
            )
              .then(function (res) {
                if (!res.ok) throw new Error("Geocode failed");
                return res.json();
              })
              .then(function (data) {
                if (data && data.display_name) {
                  areaInput.value = data.display_name;
                } else {
                  areaInput.value = fallbackArea;
                }
              })
              .catch(function () {
                if (!areaInput.value.trim() || areaInput.value.indexOf("GPS Location (") === 0) {
                  areaInput.value = fallbackArea;
                } else {
                  areaInput.value = areaInput.value.trim();
                }
              })
              .finally(function () {
                if (timer) clearTimeout(timer);
                setFieldError(areaInput, areaErr, "");
                detectLocBtn.disabled = false;
                if (detectLocText) detectLocText.textContent = TRANSLATIONS[document.documentElement.lang === "hi" ? "hi" : "en"].btn_current_location;
              });
          },
          function () {
            clearLocationState();
            showLocationFeedback("Location access was denied or unavailable. Please type your address manually.");
            detectLocBtn.disabled = false;
            if (detectLocText) detectLocText.textContent = defaultBtnLabel;
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
      });
    }

    function clearServerError() {
      if (serverErrorEl) {
        serverErrorEl.hidden = true;
        serverErrorEl.textContent = "";
      }
    }

    function showServerError(msg) {
      if (serverErrorEl) {
        serverErrorEl.textContent = msg;
        serverErrorEl.hidden = false;
      }
    }

    function showConfirmationView(booking, savedToServer) {
      var refId = booking.refId || booking.id || "SSR-" + String(Math.floor(1000 + Math.random() * 9000));
      var displayPhone = normalizeIndianPhone(booking.phone || "");
      refEl.textContent = refId;

      if (statusBadgeEl) {
        statusBadgeEl.classList.toggle("is-fallback", !savedToServer);
        statusBadgeEl.textContent = savedToServer
          ? "Saved to Workshop Booking System"
          : "Offline Fallback — Ready for WhatsApp";
      }
      if (titleEl) {
        titleEl.textContent = savedToServer ? "Booking Request Saved" : "Request Ready to Send";
      }
      if (noteEl) {
        noteEl.innerHTML = savedToServer
          ? "Your repair request has been saved to Shri Shyam Refrigeration’s workshop system. For faster dispatch, tap below to send on WhatsApp or call <strong>096100 04365</strong>."
          : "Could not reach the local workshop booking server right now, so your details are ready below. Tap to send directly on WhatsApp or call <strong>096100 04365</strong>.";
      }

      summaryEl.innerHTML = "";
      addSummaryLine(summaryEl, "Name", booking.name);
      addSummaryLine(summaryEl, "Mobile", "+91 " + displayPhone);
      addSummaryLine(summaryEl, "Service", booking.appliance);
      addSummaryLine(summaryEl, "Area", booking.area);
      if (booking.locationUrl && booking.locationUrl.indexOf("https://") === 0) {
        var pinRow = document.createElement("div");
        var pinStrong = document.createElement("strong");
        pinStrong.textContent = "GPS Pin: ";
        var pinAnchor = document.createElement("a");
        pinAnchor.href = booking.locationUrl;
        pinAnchor.target = "_blank";
        pinAnchor.rel = "noopener noreferrer";
        pinAnchor.className = "summary-link";
        pinAnchor.textContent = "Open on Google Maps ↗";
        pinRow.appendChild(pinStrong);
        pinRow.appendChild(pinAnchor);
        summaryEl.appendChild(pinRow);
      }
      addSummaryLine(summaryEl, "Preferred Time", booking.slot);
      addSummaryLine(summaryEl, "Details", booking.issue);

      var waLines = [
        "Hello Shri Shyam Refrigeration Losal,",
        "Service Request (" + refId + ")",
        "Name: " + booking.name,
        "Mobile: +91 " + displayPhone,
        "Appliance: " + booking.appliance,
        "Location: " + booking.area
      ];
      if (booking.locationUrl && booking.locationUrl.indexOf("https://") === 0) {
        waLines.push("Map Pin: " + booking.locationUrl);
      }
      waLines.push("Time: " + booking.slot);
      waLines.push("Issue: " + booking.issue);

      waLinkEl.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(waLines.join("\n"));

      form.hidden = true;
      confirmation.hidden = false;
      confirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    nameInput.addEventListener("input", function () {
      clearServerError();
      if (nameInput.value.trim().length >= 2) setFieldError(nameInput, nameErr, "");
    });
    phoneInput.addEventListener("input", function () {
      clearServerError();
      var clean = normalizeIndianPhone(phoneInput.value);
      if (/^[6-9]\d{9}$/.test(clean)) setFieldError(phoneInput, phoneErr, "");
    });
    applianceInput.addEventListener("change", function () {
      clearServerError();
      if (applianceInput.value) setFieldError(applianceInput, applianceErr, "");
    });
    areaInput.addEventListener("input", function () {
      clearServerError();
      if (areaInput.value.trim().length >= 3) setFieldError(areaInput, areaErr, "");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearServerError();

      var name = nameInput.value.trim();
      var phoneDigits = normalizeIndianPhone(phoneInput.value);
      var appliance = applianceInput.value;
      var slot = slotInput.value;
      var area = areaInput.value.trim();
      var issue = issueInput.value.trim() || "General inspection / service requested";
      var lang = document.documentElement.lang === "hi" ? "hi" : "en";

      var isValid = true;

      if (name.length < 2) {
        setFieldError(nameInput, nameErr, "Please enter your name (at least 2 characters).");
        isValid = false;
      } else {
        setFieldError(nameInput, nameErr, "");
      }

      if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
        setFieldError(phoneInput, phoneErr, "Please enter a valid 10-digit Indian mobile number.");
        isValid = false;
      } else {
        setFieldError(phoneInput, phoneErr, "");
      }

      if (!appliance) {
        setFieldError(applianceInput, applianceErr, "Please select the appliance or service category.");
        isValid = false;
      } else {
        setFieldError(applianceInput, applianceErr, "");
      }

      if (area.length < 3) {
        setFieldError(areaInput, areaErr, "Please enter your ward, street, or locality in Losal.");
        isValid = false;
      } else {
        setFieldError(areaInput, areaErr, "");
      }

      if (!isValid) {
        var firstError = form.querySelector(".has-error input, .has-error select");
        if (firstError) firstError.focus();
        return;
      }

      var payload = {
        name: name,
        phone: phoneDigits,
        appliance: appliance,
        area: area,
        locationUrl: currentLocationUrl,
        slot: slot,
        issue: issue,
        lang: lang
      };

      if (window.location.protocol === "file:") {
        showConfirmationView(payload, false);
        return;
      }

      var originalBtnText = submitBtn ? submitBtn.textContent : "Confirm Repair Request";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Saving Request...";
      }

      fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return {};
            })
            .then(function (data) {
              return { status: res.status, ok: res.ok, data: data };
            });
        })
        .then(function (result) {
          if (result.ok && result.data && result.data.ok && result.data.booking) {
            showConfirmationView(result.data.booking, true);
            return;
          }
          if (result.status === 400 && result.data && result.data.error) {
            showServerError(result.data.error);
            return;
          }
          showConfirmationView(payload, false);
        })
        .catch(function () {
          showConfirmationView(payload, false);
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
          }
        });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        form.reset();
        clearServerError();
        clearLocationState();
        confirmation.hidden = true;
        form.hidden = false;
        nameInput.focus();
      });
    }
  }

  function initGalleryCarousel() {
    var carousel = document.getElementById("gallery-carousel");
    var viewport = document.getElementById("carousel-viewport");
    var track = document.getElementById("carousel-track");
    var prevBtn = document.getElementById("carousel-prev");
    var nextBtn = document.getElementById("carousel-next");
    var counterEl = document.getElementById("carousel-counter");
    var dots = document.querySelectorAll("#carousel-dots .carousel-dot");

    if (!carousel || !track) return;

    var slides = track.querySelectorAll(".carousel-slide");
    var total = slides.length;
    if (!total) return;

    var currentIndex = 0;

    function goTo(index) {
      currentIndex = (index + total) % total;
      track.style.transform = "translateX(-" + currentIndex * 100 + "%)";

      slides.forEach(function (slide, idx) {
        slide.setAttribute("aria-hidden", String(idx !== currentIndex));
      });

      dots.forEach(function (dot, idx) {
        var active = idx === currentIndex;
        dot.classList.toggle("is-active", active);
        dot.setAttribute("aria-selected", String(active));
      });

      if (counterEl) {
        counterEl.textContent = String(currentIndex + 1) + " / " + String(total);
      }
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        goTo(currentIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        goTo(currentIndex + 1);
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        var idx = Number(dot.dataset.slide);
        if (!isNaN(idx)) goTo(idx);
      });
    });

    carousel.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        goTo(currentIndex - 1);
      } else if (e.key === "ArrowRight") {
        goTo(currentIndex + 1);
      }
    });

    if (viewport) {
      var startX = 0;
      var startY = 0;
      viewport.addEventListener(
        "touchstart",
        function (e) {
          if (e.touches && e.touches.length === 1) {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
          }
        },
        { passive: true }
      );
      viewport.addEventListener(
        "touchend",
        function (e) {
          if (!e.changedTouches || !e.changedTouches.length) return;
          var dx = e.changedTouches[0].clientX - startX;
          var dy = e.changedTouches[0].clientY - startY;
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
            goTo(dx < 0 ? currentIndex + 1 : currentIndex - 1);
          }
        },
        { passive: true }
      );
    }

    goTo(0);
  }

  function initYear() {
    var yearEl = document.getElementById("current-year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  document.addEventListener("DOMContentLoaded", function () {
    initLanguageToggle();
    initMobileMenu();
    initServiceTabs();
    initServicePrefill();
    initBookingForm();
    initGalleryCarousel();
    initYear();
  });
})();
