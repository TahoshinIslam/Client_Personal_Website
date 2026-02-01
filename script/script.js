document.addEventListener("DOMContentLoaded", () => {
  // --- Utilities ----------------------------------------------------------
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  // --- Custom Cursor -------------------------------------------------------
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorOutline = document.querySelector(".cursor-outline");
  window.addEventListener("mousemove", (e) => {
    const { clientX: posX, clientY: posY } = e;
    gsap.to(cursorDot, { duration: 0.3, left: posX, top: posY });
    gsap.to(cursorOutline, {
      duration: 0.7,
      left: posX,
      top: posY,
      ease: "power2.out",
    });
  });

  // --- Parallax: mouse & scroll-driven layers ----------------------------
  const layers = Array.from(
    document.querySelectorAll(".parallax [data-depth]")
  );
  let vw = window.innerWidth;

  function handleMouseParallax(e) {
    const cx = e.clientX - vw / 2;
    layers.forEach((el) => {
      const d = parseFloat(el.dataset.depth || "0");
      const tx = cx * -0.015 * d;
      el.style.transform = `translateX(${tx}px)`;
    });
  }

  // --- Update Nav Height on resize -----------------------------------------
  function updateNavHeight() {
    const header = document.querySelector(".site-header");
    const h = header ? header.offsetHeight : 0;
    document.documentElement.style.setProperty("--nav-h", h + 12 + "px");
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.refresh();
    }
  }

  // --- Event Listeners -----------------------------------------------------
  window.addEventListener("mousemove", handleMouseParallax);
  window.addEventListener("resize", () => {
    vw = innerWidth;
    updateNavHeight();
  });
  updateNavHeight();

  // --- Glowing stars generator ---
  function createGlowingStars(count) {
    const container = document.getElementById("glowing-stars-container");
    if (!container) return;
    for (let i = 0; i < count; i++) {
      const star = document.createElement("div");
      star.className = "glowing-star";
      const size = Math.random() * 2.5 + 1; // size between 1px and 3.5px
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.top = `${Math.random() * 100}%`;
      star.style.left = `${Math.random() * 100}%`;
      star.style.animationDuration = `${Math.random() * 4 + 3}s`; // 3s to 7s
      star.style.animationDelay = `${Math.random() * 3}s`;
      container.appendChild(star);
    }
  }
  createGlowingStars(70);

  // --- Shooting stars (fast, smooth, forced-on) ----------------------------
  function setupShootingStars({
    containers = 3,
    starsPerContainer = 1, // plenty of activity without being too heavy
    minDur = 10000, // seconds
    maxDur = 100,
    initialSpread = 40, // seconds of negative delay spread at boot
    loopReseedSpread = 0, // seconds of negative delay on each loop
  } = {}) {
    const sky = document.querySelector(".sky-layer");
    if (!sky) return;

    for (let j = 0; j < containers; j++) {
      const cont = document.createElement("div");
      cont.className = "shootingStarContainer";
      cont.style.setProperty("--rot", 35 + Math.random() * 10 + "deg");
      sky.appendChild(cont);

      for (let i = 0; i < starsPerContainer; i++) {
        const s = document.createElement("div");
        s.className = "shootingStar";
        cont.appendChild(s);
        randomizeStar(s, true);
        s.addEventListener("animationiteration", () => randomizeStar(s, false));
      }
    }

    function randomizeStar(el, initial) {
      // position
      el.style.left = (Math.random() * 55).toFixed(2) + "%";
      el.style.top = (1 + Math.random() * 98).toFixed(2) + "%";
      // intensity
      el.style.opacity = (0.35 + Math.random() * 0.55).toFixed(2);
      // timing
      const dur = (minDur + Math.random() * (maxDur - minDur)).toFixed(2);
      const delay = initial
        ? (-Math.random() * initialSpread).toFixed(2)
        : (-(Math.random() * loopReseedSpread)).toFixed(2);
      // Force the animation even if a stylesheet tried to disable it:
      el.style.setProperty(
        "animation",
        `shootingFrames ${dur}s cubic-bezier(0.16,1,0.3,1) ${delay}s infinite`,
        "important"
      );
    }
  }

  // You're already inside DOMContentLoaded, so just call it:
  setupShootingStars(5);

  /* Random, smooth meteors via Web Animations API (no CSS keyframes needed) */
  function startMeteorShow({
    // spawn timing (ms)
    minInterval = 1200,
    maxInterval = 4000,
    // flight duration (s)
    minDur = 1.0,
    maxDur = 2.2,
    // cap concurrent meteors
    maxConcurrent = 6,
    // direction variety (deg)
    angleMin = -35,
    angleMax = 65,
    // spawn area (% of viewport)
    leftMin = -10,
    leftMax = 50,
    topMin = 5,
    topMax = 95,
    // occasional quick pair
    burstChance = 0.08,
  } = {}) {
    const sky = document.querySelector(".sky-layer") || document.body;
    let live = 0;

    const rand = (a, b) => Math.random() * (b - a) + a;
    const randi = (a, b) => Math.floor(rand(a, b));

    function spawnOne() {
      if (live >= maxConcurrent) return;

      const cont = document.createElement("div");
      cont.className = "shootingStarContainer";

      // pick a random angle and ensure some tilt so it doesn't look vertical/slow
      let angle = rand(angleMin, angleMax);
      const minTilt = 18;
      if (Math.abs(angle) < minTilt) angle = angle >= 0 ? minTilt : -minTilt;

      cont.style.setProperty("--rot", angle.toFixed(2) + "deg");
      sky.appendChild(cont);

      const star = document.createElement("div");
      star.className = "shootingStar";
      star.style.left = rand(leftMin, leftMax).toFixed(2) + "%";
      star.style.top = rand(topMin, topMax).toFixed(2) + "%";
      const op = (0.45 + Math.random() * 0.45).toFixed(2);
      star.style.opacity = op;
      cont.appendChild(star);
      live++;

      // duration + distance
      const dur = rand(minDur, maxDur) * 1000; // ms
      const dist = randi(800, 1100); // px along path
      const travelX = angle < 0 ? -dist : dist; // go left if angle < 0

      // *** HEAD/TAIL GRADIENT DIRECTION ***
      const head = "rgba(165,243,252,1)"; // bright head
      const tail = "rgba(165,243,252,0)"; // fading tail
      // if moving right -> head on the RIGHT; moving left -> head on the LEFT
      star.style.background =
        travelX > 0
          ? `linear-gradient(90deg, ${tail}, ${head})`
          : `linear-gradient(90deg, ${head}, ${tail})`;

      // smooth animation with WAAPI
      const anim = star.animate(
        [
          { transform: "translateX(0px)", width: "0px", opacity: 0 },
          {
            transform: "translateX(0px)",
            width: "220px",
            opacity: op,
            offset: 0.3,
          },
          { transform: `translateX(${travelX}px)`, width: "0px", opacity: 0 },
        ],
        { duration: dur, easing: "cubic-bezier(0.16,1,0.3,1)", fill: "both" }
      );

      anim.addEventListener(
        "finish",
        () => {
          live = Math.max(0, live - 1);
          cont.remove();
        },
        { once: true }
      );
    }

    function scheduleNext() {
      const delay = randi(minInterval, maxInterval);
      setTimeout(() => {
        if (Math.random() < burstChance && live < maxConcurrent - 1) {
          spawnOne();
          setTimeout(spawnOne, randi(120, 400)); // quick pair
        } else {
          spawnOne();
        }
        scheduleNext();
      }, delay);
    }

    // kick off with a couple right away so you see it instantly
    spawnOne();
    setTimeout(spawnOne, randi(200, 800));
    scheduleNext();
  }

  // call it (tweak numbers to taste)
  startMeteorShow({
    minInterval: 1500,
    maxInterval: 5000,
    minDur: 1.0,
    maxDur: 2.2,
    maxConcurrent: 5,
    angleMin: 60, // allow both sides…
    angleMax: 75, // …but we'll flip direction when negative
    burstChance: 0.1,
  });

  // --- Update current year ------------------------------------------------
  document
    .querySelectorAll("[data-year]")
    .forEach((el) => (el.textContent = new Date().getFullYear()));

  // --- GSAP Animations ----------------------------------------------------
  if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
    gsap.registerPlugin(ScrollTrigger);

    // Animate-in sections
    document.querySelectorAll(".panel .inner").forEach((box) => {
      const els = box.querySelectorAll(
        ".overline, h1, h2, h3, p, .grid, .badges, .stat-grid, .cta-row, .form, .gallery, .name-mask-container"
      );
      gsap.from(els, {
        opacity: 0,
        y: 30,
        duration: 1,
        ease: "power3.out",
        stagger: 0.1,
        scrollTrigger: {
          trigger: box,
          start: "top 80%",
          toggleActions: "play none none reverse",
        },
      });
    });

    // Stat counter animation
    gsap.utils.toArray(".stat .num").forEach((numEl) => {
      gsap.from(numEl, {
        textContent: 0,
        duration: 1.5,
        ease: "power2.out",
        snap: { textContent: 1 },
        scrollTrigger: { trigger: numEl, start: "top 85%" },
        onUpdate: function () {
          this.targets()[0].innerHTML = Math.ceil(
            this.targets()[0].textContent
          );
        },
      });
    });

    // Name mask tilt effect
    const mask = document.querySelector(".name-mask-svg");
    if (mask) {
      const maskContainer = document.querySelector(".name-mask-container");
      maskContainer.addEventListener("mousemove", (e) => {
        const { left, top, width, height } =
          maskContainer.getBoundingClientRect();
        const x = e.clientX - left;
        const y = e.clientY - top;
        const rotateX = gsap.utils.mapRange(0, height, -8, 8, y);
        const rotateY = gsap.utils.mapRange(0, width, 8, -8, x);
        gsap.to(mask, {
          rotateX,
          rotateY,
          transformPerspective: 1000,
          ease: "power1.out",
          duration: 0.8,
        });
      });
      maskContainer.addEventListener("mouseleave", () => {
        gsap.to(mask, {
          rotateX: 0,
          rotateY: 0,
          ease: "power2.out",
          duration: 1,
        });
      });
    }
  }

  // --- Navigation Logic ---------------------------------------------------
  const navEl = document.getElementById("primary-nav");
  const navToggleBtn = document.querySelector(".nav-toggle");
  const navLinks = Array.from(navEl.querySelectorAll("a"));
  const sections = document.querySelectorAll("section.panel");
  let isManualNavigation = false;

  navToggleBtn.addEventListener("click", () => {
    const isOpen = navEl.classList.toggle("open");
    navToggleBtn.setAttribute("aria-expanded", isOpen.toString());
  });

  // Close mobile nav on outside click
  document.addEventListener("click", (e) => {
    const isNavOpen = navEl.classList.contains("open");
    const isClickInsideNav = navEl.contains(e.target);
    const isClickOnToggle = navToggleBtn.contains(e.target);
    if (isNavOpen && !isClickInsideNav && !isClickOnToggle) {
      navEl.classList.remove("open");
      navToggleBtn.setAttribute("aria-expanded", "false");
    }
  });

  // Active nav link on scroll using Intersection Observer
  const observerOptions = {
    root: null,
    rootMargin: `-${
      document.querySelector(".site-header").offsetHeight + 20
    }px 0px 0px 0px`,
    threshold: 0.4,
  };

  const observer = new IntersectionObserver((entries) => {
    if (isManualNavigation) return; // Don't trigger while smooth scrolling from a click
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((a) => {
          const match = a.getAttribute("href").slice(1) === id;
          a.classList.toggle("active", match);
          if (match) a.setAttribute("aria-current", "page");
          else a.removeAttribute("aria-current");
        });
      }
    });
  }, observerOptions);

  sections.forEach((section) => observer.observe(section));

  // Smooth scroll for nav links
  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const targetId = link.getAttribute("href").substring(1);
      const targetElement = document.getElementById(targetId);
      if (targetElement) {
        isManualNavigation = true; // Set flag

        navLinks.forEach((l) => {
          l.classList.remove("active");
          l.removeAttribute("aria-current");
        });
        link.classList.add("active");
        link.setAttribute("aria-current", "page");

        if (navEl.classList.contains("open")) {
          navEl.classList.remove("open");
          navToggleBtn.setAttribute("aria-expanded", "false");
        }
        window.scrollTo({
          top:
            targetElement.offsetTop -
            document.querySelector(".site-header").offsetHeight,
          behavior: "smooth",
        });
        // Unset flag after scroll is likely finished
        setTimeout(() => {
          isManualNavigation = false;
        }, 800);
      }
    });
  });

  // --- Contact Form Logic -------------------------------------------------
  const form = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");
  const nameInput = document.getElementById("form-name");
  const emailInput = document.getElementById("form-email");
  const messageInput = document.getElementById("form-message");

  if (form) {
    const validateEmail = (email) => {
      return String(email)
        .toLowerCase()
        .match(
          /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
        );
    };

    const showError = (input, message) => {
      const formControl = input.parentElement;
      const errorEl = formControl.querySelector(".error-message");
      errorEl.textContent = message;
      input.classList.add("invalid");
    };

    const clearError = (input) => {
      const formControl = input.parentElement;
      const errorEl = formControl.querySelector(".error-message");
      errorEl.textContent = "";
      input.classList.remove("invalid");
    };

    const validateForm = () => {
      let isValid = true;
      const nameValue = nameInput.value.trim();
      const emailValue = emailInput.value.trim();
      const messageValue = messageInput.value.trim();

      clearError(nameInput);
      if (nameValue === "") {
        showError(nameInput, "Full name is required.");
        isValid = false;
      } else if (nameValue.length < 3) {
        showError(nameInput, "Name must be at least 3 characters.");
        isValid = false;
      }

      clearError(emailInput);
      if (emailValue === "") {
        showError(emailInput, "Email is required.");
        isValid = false;
      } else if (!validateEmail(emailValue)) {
        showError(emailInput, "Please provide a valid email address.");
        isValid = false;
      }

      clearError(messageInput);
      if (messageValue === "") {
        showError(messageInput, "Message is required.");
        isValid = false;
      } else if (messageValue.length < 10) {
        showError(messageInput, "Message must be at least 10 characters.");
        isValid = false;
      }

      return isValid;
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      if (validateForm()) {
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = "Sending...";

        formStatus.textContent = "";
        formStatus.style.color = "var(--muted)";

        // Simulate form submission
        setTimeout(() => {
          const name = nameInput.value.trim();
          formStatus.textContent = `Thank you, ${name}! Your message has been received.`;
          formStatus.style.color = "var(--accent-2)";
          form.reset();
          btn.disabled = false;
          btn.textContent = "Send Message";
          // Clear all inputs of invalid state after successful submission
          [nameInput, emailInput, messageInput].forEach(clearError);
        }, 1500);
      }
    });

    // Real-time validation feedback as user types
    [nameInput, emailInput, messageInput].forEach((input) => {
      input.addEventListener("input", () => {
        if (input.classList.contains("invalid")) {
          clearError(input);
        }
      });
    });
  }
});
