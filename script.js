// Small vanilla-JS replacements for interactions that depended on React
// state in the live Lovable app and can't work as static HTML alone.

(function () {
  "use strict";

  // 1. Header blur backdrop: fades in once the user scrolls past the top.
  var headerBlur = document.getElementById("header-blur");

  function updateHeaderOnScroll() {
    if (!headerBlur) return;
    if (window.scrollY > 24) {
      headerBlur.classList.add("header-blur-visible");
    } else {
      headerBlur.classList.remove("header-blur-visible");
    }
  }
  window.addEventListener("scroll", updateHeaderOnScroll, { passive: true });
  updateHeaderOnScroll();

  // 2. Mobile nav dropdown: opens on hamburger tap, closes automatically on
  // an outside click/tap or on scroll (no dedicated close button).
  var menuToggle = document.getElementById("mobile-menu-toggle");
  var mobileNav = document.getElementById("mobile-nav");
  var isOpen = false;

  function openMobileNav() {
    if (!mobileNav) return;
    mobileNav.classList.add("is-open");
    isOpen = true;
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "true");
  }

  function closeMobileNav() {
    if (!mobileNav || !isOpen) return;
    mobileNav.classList.remove("is-open");
    isOpen = false;
    if (menuToggle) menuToggle.setAttribute("aria-expanded", "false");
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function (e) {
      e.stopPropagation();
      if (isOpen) {
        closeMobileNav();
      } else {
        openMobileNav();
      }
    });
  }

  // Close on any click/tap outside the dropdown itself.
  document.addEventListener("click", function (e) {
    if (!isOpen || !mobileNav) return;
    if (mobileNav.contains(e.target)) return;
    closeMobileNav();
  });

  // Close automatically as soon as the user scrolls.
  window.addEventListener(
    "scroll",
    function () {
      if (isOpen) closeMobileNav();
    },
    { passive: true }
  );

  // Close on Escape for keyboard users.
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeMobileNav();
  });

  // Close the menu whenever a nav link inside it is tapped.
  if (mobileNav) {
    mobileNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMobileNav);
    });
  }

  // 3. Hero H1: split into words and reveal each one individually with a
  // blur-to-focus + fade-in animation on load. Plain text splits into plain
  // word spans; an element child (the gradient "shimmer" span) is split
  // word-by-word too, but each resulting word keeps the shimmer element's
  // own classes so the gradient text-clip effect still renders per word.
  var heroHeading = document.getElementById("hero-heading");
  if (heroHeading && !heroHeading.dataset.split) {
    var wordIndex = 0;
    var STAGGER = 0.085; // seconds between each word starting its reveal

    function splitTextIntoWords(text, extraClasses) {
      var parts = text.split(/(\s+)/);
      var frag = document.createDocumentFragment();
      parts.forEach(function (part) {
        if (part.trim().length === 0) {
          frag.appendChild(document.createTextNode(part));
        } else {
          var span = document.createElement("span");
          span.className = extraClasses ? "word-reveal " + extraClasses : "word-reveal";
          span.textContent = part;
          span.style.transitionDelay = (wordIndex * STAGGER) + "s";
          wordIndex++;
          frag.appendChild(span);
        }
      });
      return frag;
    }

    var childNodes = Array.prototype.slice.call(heroHeading.childNodes);
    childNodes.forEach(function (child) {
      if (child.nodeType === Node.TEXT_NODE) {
        child.parentNode.replaceChild(splitTextIntoWords(child.textContent), child);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
        // Split this element's own text into words, each word keeping the
        // element's original classes (e.g. font-script text-shimmer) so
        // the gradient effect still renders correctly per word.
        var originalClasses = child.className;
        var innerText = child.textContent;
        child.textContent = "";
        child.appendChild(splitTextIntoWords(innerText, originalClasses));
        // The wrapper span itself no longer needs its own shimmer classes
        // since each inner word now carries them individually.
        child.className = originalClasses
          .split(/\s+/)
          .filter(function (c) { return c !== "text-shimmer"; })
          .join(" ");
      }
    });

    heroHeading.dataset.split = "true";

    // Trigger the animation on the next frame so the initial (hidden)
    // state actually paints first.
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        heroHeading.classList.add("words-revealed");
      });
    });
  }
  // 4. "Inquire on WhatsApp" button: pulls whatever the visitor has typed
  // into the contact form so far and opens a WhatsApp chat with it
  // pre-filled as a message (WhatsApp itself requires the person to hit
  // send — there's no way to submit on their behalf from a web page).
  var whatsappBtn = document.getElementById("whatsapp-inquire");
  var WHATSAPP_NUMBER = "923194411489"; // 0319 4411489 in international format

  if (whatsappBtn) {
    whatsappBtn.addEventListener("click", function () {
      var name = (document.getElementById("contact-name") || {}).value || "";
      var email = (document.getElementById("contact-email") || {}).value || "";
      var project = (document.getElementById("contact-project") || {}).value || "";
      var message = (document.getElementById("contact-message") || {}).value || "";

      var lines = ["Hi HCY Digital, I'd like to inquire about a project."];
      if (name) lines.push("Name: " + name);
      if (email) lines.push("Email: " + email);
      if (project) lines.push("Project type: " + project);
      if (message) lines.push("Details: " + message);

      var text = encodeURIComponent(lines.join("\n"));
      window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + text, "_blank", "noopener,noreferrer");
    });
  }
  // 5. Branding portfolio popup: tapping a branding card shows its full
  // branding image in a modal, closable via the X button, backdrop click,
  // or Escape.
  var modal = document.getElementById("portfolio-modal");
  var modalImage = document.getElementById("portfolio-modal-image");
  var modalClose = document.getElementById("portfolio-modal-close");

  function openPortfolioModal(src, alt) {
    if (!modal || !modalImage) return;
    modalImage.src = src;
    modalImage.alt = alt || "";
    modal.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  function closePortfolioModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-popup-image]").forEach(function (card) {
    card.addEventListener("click", function () {
      openPortfolioModal(card.getAttribute("data-popup-image"), card.getAttribute("data-popup-alt"));
    });
  });

  if (modalClose) modalClose.addEventListener("click", closePortfolioModal);
  if (modal) {
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closePortfolioModal();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePortfolioModal();
  });

  // 6. Reviews carousel: pause the auto-scroll while the user is touching,
  // holding, or swiping the strip, and resume a moment after they let go.
  var reviewsTrack = document.getElementById("reviews-marquee-track");
  if (reviewsTrack) {
    var resumeTimer = null;

    function pauseReviewsScroll() {
      reviewsTrack.classList.add("is-paused");
      if (resumeTimer) {
        clearTimeout(resumeTimer);
        resumeTimer = null;
      }
    }

    function scheduleResumeReviewsScroll() {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(function () {
        reviewsTrack.classList.remove("is-paused");
      }, 1500);
    }

    reviewsTrack.addEventListener("touchstart", pauseReviewsScroll, { passive: true });
    reviewsTrack.addEventListener("touchend", scheduleResumeReviewsScroll, { passive: true });
    reviewsTrack.addEventListener("touchcancel", scheduleResumeReviewsScroll, { passive: true });
  }
})();

// 7. Hero: project screenshots drifting along a 3D curve behind the headline.
(function () {
  var stage = document.getElementById("hero-stage");
  if (!stage) return;
  var shots = ["fourier-enterprises", "majestic-creations", "lakas-retail", "pawsmana", "gfrp-engineers"];
  var list = shots.concat(shots); // 10 cards keep the curve filled
  var cards = list.map(function (name) {
    var el = document.createElement("div");
    el.className = "cc";
    var img = document.createElement("img");
    img.src = "images/website-" + name + ".jpg";
    img.alt = "";
    img.draggable = false;
    el.appendChild(img);
    stage.appendChild(el);
    return el;
  });
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var visible = true, t = 0, last = performance.now(), W = 0, H = 0, cw = 0, ch = 0;
  function measure() {
    W = stage.clientWidth; H = stage.clientHeight;
    cw = Math.max(190, Math.min(340, W * 0.3)); ch = cw * 0.62;
    cards.forEach(function (c) { c.style.width = cw + "px"; c.style.height = ch + "px"; c.style.marginLeft = -cw / 2 + "px"; c.style.marginTop = -ch / 2 + "px"; });
  }
  function frame(now) {
    var dt = Math.min(now - last, 60); last = now;
    if (visible && !reduce) t += dt * 0.000035; // one lap in about 29 seconds
    var n = cards.length;
    cards.forEach(function (c, i) {
      var u = (((i / n + t) % 1) + 1) % 1 * 2 - 1; // -1 (left) .. 1 (right)
      var a = Math.abs(u);
      var x = u * W * 0.62;
      var y = Math.sin(u * Math.PI * 1.15 + 0.6) * H * 0.2 + H * 0.02;
      var z = -120 - a * 420;
      var ry = -u * 38, rx = 8 + Math.cos(u * Math.PI) * 4;
      c.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px," + z.toFixed(1) + "px) rotateY(" + ry.toFixed(1) + "deg) rotateX(" + rx.toFixed(1) + "deg)";
      c.style.opacity = Math.max(0, 0.75 - Math.pow(a, 2.4) * 0.75).toFixed(2);
      c.style.zIndex = Math.round((1 - a) * 100);
    });
    requestAnimationFrame(frame);
  }
  measure();
  window.addEventListener("resize", measure);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(stage);
  }
  requestAnimationFrame(frame);
})();

// 8. Reviews: pick a review from the list, or let it advance on its own.
(function () {
  var root = document.getElementById("rv");
  if (!root) return;
  var slides = root.querySelectorAll(".rv-slide"), tabs = root.querySelectorAll(".rv-tab");
  var bar = root.querySelector(".rv-bar"), MS = 8000, i = 0, timer = null, auto = true;
  function show(n) {
    i = (n + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
    tabs.forEach(function (t, k) { t.classList.toggle("is-active", k === i); });
    var active = tabs[i];
    if (active && active.parentNode.scrollWidth > active.parentNode.clientWidth) {
      active.parentNode.scrollTo({ left: active.offsetLeft - 12, behavior: "smooth" });
    }
    bar.classList.remove("run"); void bar.offsetWidth;
    if (auto) bar.classList.add("run");
    clearTimeout(timer);
    if (auto) timer = setTimeout(function () { show(i + 1); }, MS);
  }
  tabs.forEach(function (t, k) {
    t.addEventListener("click", function () { auto = false; show(k); });
  });
  root.addEventListener("mouseenter", function () { clearTimeout(timer); bar.classList.remove("run"); });
  root.addEventListener("mouseleave", function () { if (auto) show(i); });
  show(0);
})();
