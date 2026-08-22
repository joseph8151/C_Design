/* ==========================================================================
   CERTO DESIGN — Interactions
   Vanilla JS, no dependencies. Everything degrades: with JS off the page is
   still a complete, readable editorial layout.
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ------------------------------------------------------------------
     Stats fallback — mirrors data/site.json so the page still reads
     correctly when opened straight from disk (file://, no fetch).
     PLACEHOLDER FIGURES: replace in data/site.json before launch.
     ------------------------------------------------------------------ */
  var FALLBACK_STATS = [
    { value: "120+", label: "Projects" },
    { value: "45+", label: "Brands" },
    { value: "15+", label: "Industries" },
    { value: "10+", label: "Years Experience" }
  ];

  /* ==================================================================
     1. Text: split [data-lines] into masked lines
     ================================================================== */
  function splitLines() {
    $$("[data-lines]").forEach(function (el) {
      if (el.dataset.split === "done") return;
      var parts = el.innerHTML
        .split(/<br\s*\/?>/i)
        .map(function (s) { return s.trim(); })
        .filter(Boolean);
      el.innerHTML = parts
        .map(function (p) {
          return '<span class="line-mask"><span class="line-inner">' + p + "</span></span>";
        })
        .join("");
      el.classList.add("r-lines");
      el.dataset.split = "done";
    });
  }

  /* ==================================================================
     2. Reveal on scroll
     ================================================================== */
  function initReveal() {
    var targets = $$(".r-up, .r-lines, .reveal-media, .scale__bar, .frame");

    if (!("IntersectionObserver" in window) || reduced) {
      targets.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 }
    );

    targets.forEach(function (el) { io.observe(el); });
  }

  /* ==================================================================
     3. Parallax — cheap transform-only, rAF throttled
     ================================================================== */
  function initParallax() {
    var items = $$("[data-parallax]");
    if (!items.length || reduced) return;

    var ticking = false;
    var vh = window.innerHeight;

    function update() {
      ticking = false;
      items.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.bottom < -200 || rect.top > vh + 200) return;
        var speed = parseFloat(el.dataset.parallax) || 0;
        var center = rect.top + rect.height / 2 - vh / 2;
        var y = -center * speed;
        el.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
      });
    }

    function request() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", function () { vh = window.innerHeight; request(); });
    update();
  }

  /* ==================================================================
     4. Nav — stick, auto-hide, section highlight, mobile menu
     ================================================================== */
  function initNav() {
    var nav = $("#nav");
    var menu = $("#menu");
    var toggle = $("[data-menu-toggle]");
    if (!nav) return;

    var last = window.pageYOffset;
    var ticking = false;

    function onScroll() {
      ticking = false;
      var y = window.pageYOffset;
      nav.classList.toggle("is-stuck", y > 40);
      if (!document.body.classList.contains("is-locked")) {
        nav.classList.toggle("is-hidden", y > last && y > 320);
      }
      last = y;
    }

    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }, { passive: true });

    /* --- fullscreen menu --- */
    function setMenu(open) {
      if (!menu || !toggle) return;
      toggle.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("is-locked", open);
      nav.classList.toggle("is-open", open);
      if (open) {
        nav.classList.remove("is-hidden");
        menu.hidden = false;
        window.requestAnimationFrame(function () { menu.classList.add("is-open"); });
      } else {
        menu.classList.remove("is-open");
        window.setTimeout(function () { menu.hidden = true; }, 700);
      }
    }

    if (toggle) {
      toggle.addEventListener("click", function () {
        setMenu(toggle.getAttribute("aria-expanded") !== "true");
      });
    }
    $$("[data-menu-link]").forEach(function (a) {
      a.addEventListener("click", function () { setMenu(false); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
      }
    });

    /* --- current section --- */
    var links = $$("[data-nav]");
    var sections = links
      .map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); })
      .filter(Boolean);

    if (sections.length && "IntersectionObserver" in window) {
      var spy = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            links.forEach(function (a) {
              a.classList.toggle("is-current", a.getAttribute("href") === "#" + entry.target.id);
            });
          });
        },
        { rootMargin: "-45% 0px -50% 0px" }
      );
      sections.forEach(function (s) { spy.observe(s); });
    }
  }

  /* ==================================================================
     5. What We Create — hover preview / mobile accordion
     ================================================================== */
  function initDisciplines() {
    var root = $("[data-disciplines]");
    if (!root) return;

    var items = $$(".create__item", root);
    var previewWrap = $(".create__preview-inner", root);
    var previewImg = $("[data-preview-img]", root);
    var previewTag = $("[data-preview-tag]", root);
    if (!items.length) return;

    /* Mobile: each row carries its own image, revealed when opened. */
    items.forEach(function (item) {
      var src = item.dataset.img;
      var word = $(".create__word", item);
      if (!src || $(".create__thumb", item)) return;
      var img = document.createElement("img");
      img.className = "create__thumb";
      img.src = src;
      img.alt = "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 900;
      img.height = 1100;
      var trigger = $(".create__trigger", item);
      if (trigger) trigger.appendChild(img);
      if (word) item.dataset.name = word.textContent.trim();
    });

    var current = null;

    function activate(item) {
      if (current === item) return;
      items.forEach(function (i) {
        i.classList.toggle("is-active", i === item);
        var t = $(".create__trigger", i);
        if (t) t.setAttribute("aria-expanded", String(i === item));
      });
      current = item;

      if (!previewImg || !item) return;
      var src = item.dataset.img;
      if (!src || previewImg.getAttribute("src") === src) {
        if (previewTag) previewTag.textContent = item.dataset.name || "";
        return;
      }
      if (previewWrap) previewWrap.classList.add("is-swapping");
      var next = new Image();
      next.onload = function () {
        previewImg.src = src;
        if (previewTag) previewTag.textContent = item.dataset.name || "";
        if (previewWrap) previewWrap.classList.remove("is-swapping");
      };
      next.onerror = function () {
        if (previewWrap) previewWrap.classList.remove("is-swapping");
      };
      next.src = src;
    }

    items.forEach(function (item) {
      var trigger = $(".create__trigger", item);
      if (!trigger) return;
      item.addEventListener("mouseenter", function () {
        if (finePointer) activate(item);
      });
      trigger.addEventListener("focus", function () { activate(item); });
      trigger.addEventListener("click", function () {
        // Touch / keyboard: toggle the row open.
        if (current === item && !finePointer) {
          item.classList.remove("is-active");
          trigger.setAttribute("aria-expanded", "false");
          current = null;
        } else {
          activate(item);
        }
      });
    });

    activate(items[0]);
  }

  /* ==================================================================
     6. Ticker — duplicate content so the loop is seamless
     ================================================================== */
  function initTicker() {
    var track = $("[data-ticker]");
    if (!track || reduced) return;
    track.innerHTML = track.innerHTML + track.innerHTML;
  }

  /* ==================================================================
     7. Horizontal rail — drag to scroll
     ================================================================== */
  function initRail() {
    var track = $("[data-rail-track]");
    if (!track || !finePointer) return;

    var down = false, startX = 0, startLeft = 0, moved = 0;

    track.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "touch") return;
      down = true;
      moved = 0;
      startX = e.clientX;
      startLeft = track.scrollLeft;
    });

    track.addEventListener("pointermove", function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      moved = Math.abs(dx);
      if (moved > 6) track.classList.add("is-dragging");
      track.scrollLeft = startLeft - dx;
    });

    function end() {
      down = false;
      window.setTimeout(function () { track.classList.remove("is-dragging"); }, 30);
    }
    track.addEventListener("pointerup", end);
    track.addEventListener("pointerleave", end);
    track.addEventListener("pointercancel", end);
    track.addEventListener("click", function (e) {
      if (moved > 6) { e.preventDefault(); }
    });
  }

  /* ==================================================================
     8. Word rotator
     ================================================================== */
  function initRotator() {
    var el = $("[data-rotator]");
    if (!el) return;
    var words = (el.dataset.words || "").split("|").filter(Boolean);
    if (words.length < 2) return;

    var i = 0;

    if (reduced) return;

    window.setInterval(function () {
      el.classList.add("is-out");
      window.setTimeout(function () {
        i = (i + 1) % words.length;
        el.textContent = words[i];
        el.classList.remove("is-out");
      }, 340);
    }, 2200);
  }

  /* ==================================================================
     9. Magnetic buttons + custom cursor
     ================================================================== */
  function initMagnetic() {
    if (!finePointer || reduced) return;

    $$("[data-magnetic]").forEach(function (el) {
      var raf = null;

      el.addEventListener("pointermove", function (e) {
        var rect = el.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.22;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.32;
        if (raf) window.cancelAnimationFrame(raf);
        raf = window.requestAnimationFrame(function () {
          el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
        });
      });

      el.addEventListener("pointerleave", function () {
        if (raf) window.cancelAnimationFrame(raf);
        el.style.transition = "transform 0.5s cubic-bezier(0.22,1,0.36,1)";
        el.style.transform = "translate3d(0,0,0)";
        window.setTimeout(function () { el.style.transition = ""; }, 520);
      });
    });
  }

  function initCursor() {
    var cursor = $("[data-cursor-el]");
    if (!cursor || !finePointer || reduced) return;

    document.body.classList.add("has-cursor");
    var label = $("[data-cursor-label]", cursor);
    var x = window.innerWidth / 2, y = window.innerHeight / 2;
    var tx = x, ty = y;

    document.addEventListener("pointermove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });

    (function loop() {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      cursor.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      window.requestAnimationFrame(loop);
    })();

    $$("[data-cursor]").forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        if (label) label.textContent = el.dataset.cursor || "View";
        document.body.classList.add("cursor-view");
      });
      el.addEventListener("mouseleave", function () {
        document.body.classList.remove("cursor-view");
      });
    });

    document.addEventListener("mouseleave", function () {
      document.body.classList.add("cursor-hide");
    });
    document.addEventListener("mouseenter", function () {
      document.body.classList.remove("cursor-hide");
    });
  }

  /* ==================================================================
     10. Stats — data/site.json, with count-up
     ================================================================== */
  function paintStats(stats) {
    var list = $("[data-stats]");
    if (!list) return;
    var items = $$(".numbers__item", list);

    stats.slice(0, items.length).forEach(function (stat, i) {
      var valueEl = $("[data-stat-value]", items[i]);
      var labelEl = $("[data-stat-label]", items[i]);
      if (labelEl && stat.label) labelEl.textContent = stat.label;
      if (!valueEl) return;

      var raw = String(stat.value == null ? "" : stat.value).trim();
      if (!raw) { valueEl.textContent = "—"; return; }

      var num = parseFloat(raw.replace(/[^\d.]/g, ""));
      var suffix = raw.replace(/[\d.,]/g, "");

      if (reduced || isNaN(num) || !("IntersectionObserver" in window)) {
        valueEl.textContent = raw;
        return;
      }

      valueEl.textContent = "0" + suffix;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          io.disconnect();
          var start = null;
          var dur = 1400;
          (function step(ts) {
            if (start === null) start = ts;
            var p = Math.min((ts - start) / dur, 1);
            var eased = 1 - Math.pow(1 - p, 3);
            valueEl.textContent = Math.round(num * eased) + suffix;
            if (p < 1) window.requestAnimationFrame(step);
          })(performance.now());
        });
      }, { threshold: 0.4 });
      io.observe(valueEl);
    });
  }

  function initStats() {
    if (!$("[data-stats]")) return;

    /* A single-file build embeds the data directly — no fetch needed. */
    if (window.CERTO_SITE_DATA && window.CERTO_SITE_DATA.stats) {
      paintStats(window.CERTO_SITE_DATA.stats);
      return;
    }

    if (!window.fetch || location.protocol === "file:") {
      paintStats(FALLBACK_STATS);
      return;
    }

    fetch("data/site.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (data) {
        var stats = (data && data.stats) || [];
        if (!stats.length) throw new Error("no stats");
        if (data.statsArePlaceholders) {
          console.info(
            "[CERTO] Stats in data/site.json are still placeholders — " +
            "replace them with verified figures before launch."
          );
        }
        paintStats(stats);
      })
      .catch(function () { paintStats(FALLBACK_STATS); });
  }

  /* ==================================================================
     11. Inquiry form
     ================================================================== */
  function initForm() {
    var form = $("[data-form]");
    if (!form) return;
    var status = $("[data-form-status]", form);

    function setError(field, message) {
      var wrap = field.closest(".field");
      if (!wrap) return;
      var existing = $(".field__error", wrap);
      if (message) {
        wrap.classList.add("is-invalid");
        if (!existing) {
          var p = document.createElement("p");
          p.className = "field__error";
          p.textContent = message;
          wrap.appendChild(p);
        } else {
          existing.textContent = message;
        }
      } else {
        wrap.classList.remove("is-invalid");
        if (existing) existing.remove();
      }
    }

    function validate() {
      var ok = true;
      $$("input, select, textarea", form).forEach(function (field) {
        if (field.closest(".field--hp")) return;

        if (field.type === "checkbox") {
          var box = field.closest(".consent");
          if (box) {
            var bad = field.hasAttribute("required") && !field.checked;
            box.classList.toggle("is-invalid", bad);
            if (bad) ok = false;
          }
          return;
        }

        setError(field, "");
        var value = field.value.trim();
        if (field.hasAttribute("required") && !value) {
          setError(field, "필수 입력 항목입니다.");
          ok = false;
        } else if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          setError(field, "이메일 주소를 확인해 주세요.");
          ok = false;
        }
      });
      return ok;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (status) { status.textContent = ""; status.classList.remove("is-ok"); }

      if (!validate()) {
        var consentBad = $(".consent.is-invalid", form);
        if (status) {
          status.textContent = consentBad
            ? "개인정보 수집·이용에 동의해 주세요."
            : "입력하신 내용을 다시 확인해 주세요.";
        }
        var firstBad = $(".field.is-invalid input, .field.is-invalid select, .field.is-invalid textarea", form);
        if (firstBad) firstBad.focus();
        return;
      }

      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = value; });
      data.consent = !!$("#f-consent", form) && $("#f-consent", form).checked;

      var endpoint = form.dataset.endpoint;

      if (endpoint) {
        if (status) status.textContent = "전송 중입니다…";
        fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data)
        })
          .then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (body) {
              if (!r.ok || body.ok === false) throw new Error(body.error || "요청 실패");
              return body;
            });
          })
          .then(function () {
            form.reset();
            var box = $(".consent", form);
            if (box) box.classList.remove("is-invalid");
            if (status) {
              status.classList.add("is-ok");
              status.textContent = "문의가 접수되었습니다. 영업일 기준 2일 이내에 연락드리겠습니다.";
            }
          })
          .catch(function (err) {
            if (status) {
              status.textContent =
                (err && err.message ? err.message + " " : "전송에 실패했습니다. ") +
                "hello@certodesign.com 으로 직접 보내주세요.";
            }
          });
        return;
      }

      /* No endpoint configured yet — hand off to the mail client so the
         form is never a dead end. See README for wiring a real endpoint. */
      var lines = [
        "Company / Brand: " + (data.company || "-"),
        "Name: " + (data.name || "-"),
        "Phone: " + (data.phone || "-"),
        "Email: " + (data.email || "-"),
        "Project Type: " + (data.projectType || "-"),
        "Budget Range: " + (data.budget || "-"),
        "Project Location: " + (data.location || "-"),
        "Desired Schedule: " + (data.schedule || "-"),
        "",
        "Project Description:",
        data.description || "-"
      ].join("\n");

      window.location.href =
        "mailto:hello@certodesign.com" +
        "?subject=" + encodeURIComponent("[Project Inquiry] " + (data.company || data.name || "")) +
        "&body=" + encodeURIComponent(lines);

      if (status) {
        status.classList.add("is-ok");
        status.textContent = "메일 앱으로 내용을 전달했습니다. 전송 버튼을 눌러 문의를 완료해 주세요.";
      }
    });
  }

  /* ==================================================================
     12. Sticky mobile CTA — appear once past the hero
     ================================================================== */
  function initStickyCta() {
    var cta = $("[data-sticky-cta]");
    var hero = $(".hero");
    if (!cta || !hero || !("IntersectionObserver" in window)) return;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          cta.classList.toggle("is-visible", !entry.isIntersecting);
        });
      },
      { threshold: 0, rootMargin: "-70% 0px 0px 0px" }
    );
    io.observe(hero);

    var inquiry = $("#inquiry");
    if (inquiry) {
      var hide = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) cta.classList.remove("is-visible");
        });
      }, { threshold: 0.15 });
      hide.observe(inquiry);
    }
  }

  /* ==================================================================
     13. Anchor scrolling that clears the fixed nav
     ================================================================== */
  function initAnchors() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var target = document.querySelector(id);
      if (!target) return;

      e.preventDefault();
      var top = target.getBoundingClientRect().top + window.pageYOffset - 72;
      window.scrollTo({ top: top, behavior: reduced ? "auto" : "smooth" });
      if (history.replaceState) history.replaceState(null, "", id);
    });
  }

  /* ==================================================================
     Boot
     ================================================================== */
  function boot() {
    splitLines();
    initReveal();
    initParallax();
    initNav();
    initDisciplines();
    initTicker();
    initRail();
    initRotator();
    initMagnetic();
    initCursor();
    initStats();
    initForm();
    initStickyCta();
    initAnchors();

    var year = $("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());

    window.requestAnimationFrame(function () {
      document.body.classList.add("is-ready");
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
