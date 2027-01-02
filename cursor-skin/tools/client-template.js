/*
 * Crystal Ice app cursors — DSH Client-only bundle.
 *
 * Part 1 replaces the four browser-only pointer types (col-resize, grab,
 * grabbing, zoom-in) with the exported Crystal Ice cursor PNGs.
 * Part 2 is a lightweight, pointer-events:none canvas layer: moving leaves
 * fading crystal afterimages and a blue-white star trail that gets shorter
 * as pointer speed rises (high-speed length is about one third of slow);
 * once the pointer rests, crystal afterimages fade out within ~0.37 s;
 * raw pointer events and coalesced samples keep the trail on the real path,
 * and suspicious coordinate jumps are never bridged with a straight line;
 * a completely still pointer continuously emits tiny
 * twinkling crystal stars.
 *
 * Both parts use ctx.effect so disabling/HMR removes every listener and node.
 */
window.__ModuleLoader__.load({
  id: '@local/crystal-ice-cursors',
  factory() {
    const ATTR = 'data-dsh-crystal-cursor';
    const CURSOR_KINDS = new Set(['col-resize', 'grab', 'grabbing', 'zoom-in']);
    // The all-desktop tray experiment has been withdrawn because its external
    // layered window slowed the pointer and interfered with screen capture.
    // Keep the responsive, self-contained DSH in-page canvas enabled again.
    const ENABLE_IN_PAGE_MOTION = true;
    const STYLE_TEXT = `
        [${ATTR}="col-resize"] { cursor: url("__COL_RESIZE__") __COL_RESIZE_HOT__, col-resize !important; }
        [${ATTR}="grab"] { cursor: url("__GRAB__") __GRAB_HOT__, grab !important; }
        [${ATTR}="grabbing"] { cursor: url("__GRABBING__") __GRABBING_HOT__, grabbing !important; }
        [${ATTR}="zoom-in"] { cursor: url("__ZOOM_IN__") __ZOOM_IN_HOT__, zoom-in !important; }
    `;

    // 64 px cursor frames (five-resolution exports include matching hotspots).
    const SPRITE_DATA = __SPRITE_DATA__;
    const KIND_TO_SPRITE = Object.freeze({
      auto: 'default', default: 'default', pointer: 'pointer', text: 'text', help: 'help',
      'col-resize': 'col-resize', move: 'move', 'all-scroll': 'move',
      'nwse-resize': 'nwse-resize', 'nesw-resize': 'nesw-resize',
      'ew-resize': 'ew-resize', 'ns-resize': 'ns-resize', 'row-resize': 'ns-resize',
      'zoom-in': 'zoom-in', grab: 'grab', grabbing: 'grabbing',
      crosshair: 'crosshair', 'not-allowed': 'not-allowed',
      progress: 'progress', wait: 'wait',
    });

    const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
    const rand = (lo, hi) => lo + Math.random() * (hi - lo);

    function normalizeSprite(value) {
      const raw = value || '';
      const last = raw.split(',').pop().trim().split(/\s+/)[0];
      return KIND_TO_SPRITE[raw] || KIND_TO_SPRITE[last] || 'default';
    }

    function eventTarget(event) {
      if (typeof event.composedPath === 'function') {
        const path = event.composedPath();
        if (path.length > 0 && path[0] instanceof Element) return path[0];
      }
      return event.target instanceof Element ? event.target : null;
    }

    function spriteFromEvent(event) {
      const target = eventTarget(event);
      if (target === null) return 'default';
      // The cursor-override effect runs first on the same pointer event.
      if (target.hasAttribute(ATTR)) return normalizeSprite(target.getAttribute(ATTR));
      return normalizeSprite(getComputedStyle(target).cursor);
    }

    // Pre-render crisp luminous sprites once per plugin activation. The additive
    // canvas drawing then just scales/rotates these small bitmaps per particle.
    function makeSparkle(variant) {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const p = canvas.getContext('2d');
      if (!p) return canvas;
      p.translate(64, 64);
      p.globalCompositeOperation = 'lighter';

      // Broad icy-blue halo.
      const halo = p.createRadialGradient(0, 0, 0, 0, 0, 44);
      halo.addColorStop(0, 'rgba(242, 254, 255, .98)');
      halo.addColorStop(0.16, 'rgba(202, 247, 255, .82)');
      halo.addColorStop(0.42, 'rgba(112, 225, 255, .40)');
      halo.addColorStop(0.75, 'rgba(60, 185, 255, .11)');
      halo.addColorStop(1, 'rgba(40, 148, 255, 0)');
      p.fillStyle = halo;
      p.beginPath();
      p.arc(0, 0, 44, 0, Math.PI * 2);
      p.fill();

      const ray = (angle, length, width, opacity) => {
        p.save();
        p.rotate(angle);
        const grad = p.createLinearGradient(0, 0, 0, -length);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.22, 'rgba(247, 254, 255, 1)');
        grad.addColorStop(0.52, 'rgba(198, 245, 255, .92)');
        grad.addColorStop(0.8, 'rgba(116, 225, 255, .52)');
        grad.addColorStop(1, 'rgba(84, 202, 255, 0)');
        p.fillStyle = grad;
        p.globalAlpha = opacity;
        p.beginPath();
        p.moveTo(0, -length);
        p.quadraticCurveTo(width * 0.5, -length * 0.28, width, -length * 0.045);
        p.lineTo(0, 0);
        p.lineTo(-width, -length * 0.045);
        p.quadraticCurveTo(-width * 0.5, -length * 0.28, 0, -length);
        p.closePath();
        p.fill();
        p.restore();
      };

      if (variant === 0) {
        // Long four-point cross sparkle with two small diagonal glints.
        ray(0, 62, 9.2, 1);
        ray(Math.PI / 2, 62, 9.2, 1);
        ray(Math.PI, 62, 9.2, 1);
        ray(Math.PI * 1.5, 62, 9.2, 1);
        ray(Math.PI / 4, 28, 4.5, 0.8);
        ray(Math.PI * 0.75, 28, 4.5, 0.8);
        ray(Math.PI * 1.25, 28, 4.5, 0.8);
        ray(Math.PI * 1.75, 28, 4.5, 0.8);
      } else {
        // Slimmer eight-point twinkle, used for variety in trails and idle dust.
        ray(0, 56, 7.5, 1);
        ray(Math.PI / 2, 56, 7.5, 1);
        ray(Math.PI, 56, 7.5, 1);
        ray(Math.PI * 1.5, 56, 7.5, 1);
        ray(Math.PI / 4, 48, 6.0, 1);
        ray(Math.PI * 0.75, 48, 6.0, 1);
        ray(Math.PI * 1.25, 48, 6.0, 1);
        ray(Math.PI * 1.75, 48, 6.0, 1);
      }

      // White-hot centre.
      const core = p.createRadialGradient(0, 0, 0, 0, 0, 16);
      core.addColorStop(0, 'rgba(255, 255, 255, 1)');
      core.addColorStop(0.32, 'rgba(247, 254, 255, .98)');
      core.addColorStop(0.68, 'rgba(209, 247, 255, .48)');
      core.addColorStop(1, 'rgba(164, 236, 255, 0)');
      p.fillStyle = core;
      p.beginPath();
      p.arc(0, 0, 16, 0, Math.PI * 2);
      p.fill();
      return canvas;
    }

    return {
      apply(ctx) {
        ctx.effect(() => {
          const style = document.createElement('style');
          style.setAttribute('data-crystal-ice-app-cursors', '');
          style.textContent = STYLE_TEXT;
          document.head.appendChild(style);
          return () => { style.remove(); };
        });

        ctx.effect(() => {
          let active = null;
          let lastEvent = null;
          let frame = 0;

          const clearActive = () => {
            if (active !== null) active.removeAttribute(ATTR);
            active = null;
          };

          const sync = (event) => {
            if (event === null) return;
            const target = eventTarget(event);
            // Re-read the page's own cursor with the override absent.
            clearActive();
            if (!(target instanceof Element)) return;
            const original = getComputedStyle(target).cursor;
            if (CURSOR_KINDS.has(original)) {
              target.setAttribute(ATTR, original);
              active = target;
            }
          };

          const onPointer = (event) => {
            lastEvent = event;
            sync(event);
            // React can change a cursor class in the same input turn (for example
            // grab → grabbing on pointerdown). Re-check after that render commits.
            if (frame === 0) {
              frame = requestAnimationFrame(() => {
                frame = 0;
                sync(lastEvent);
              });
            }
          };

          const types = ['pointerover', 'pointermove', 'pointerdown', 'pointerup', 'pointercancel', 'dragstart', 'dragend'];
          for (const type of types) window.addEventListener(type, onPointer, true);
          window.addEventListener('wheel', onPointer, { capture: true, passive: true });
          window.addEventListener('scroll', onPointer, { capture: true, passive: true });

          return () => {
            if (frame !== 0) cancelAnimationFrame(frame);
            clearActive();
            for (const type of types) window.removeEventListener(type, onPointer, true);
            window.removeEventListener('wheel', onPointer, true);
            window.removeEventListener('scroll', onPointer, true);
          };
        });

        // Motion trail + idle stardust overlay.
        if (ENABLE_IN_PAGE_MOTION) ctx.effect(() => {
          const canvas = document.createElement('canvas');
          canvas.setAttribute('data-crystal-ice-fx', '');
          canvas.setAttribute('aria-hidden', 'true');
          canvas.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483647;contain:strict;';
          const host = document.body || document.documentElement;
          host.appendChild(canvas);
          const paint = canvas.getContext('2d');
          if (!paint) {
            canvas.remove();
            return () => {};
          }
          paint.imageSmoothingEnabled = true;
          paint.imageSmoothingQuality = 'high';

          const sprites = new Map();
          for (const [name, info] of Object.entries(SPRITE_DATA)) {
            const image = new Image();
            image.decoding = 'async';
            image.src = info.src;
            sprites.set(name, { image, hx: info.hx, hy: info.hy });
          }
          const sparkles = [makeSparkle(0), makeSparkle(1)];

          const GHOST_SIZE = 32;        // CSS pixels: same footprint as the live cursor
          const SPRITE_SIZE = 64;       // px in the embedded frames
          const IDLE_DELAY = 135;       // ms without pointer movement before sparkles begin
          const REST_GRACE_MS = 45;     // pause long enough to count as resting
          const REST_FADE_MS = 320;     // fast wall-clock fade-out once movement stops
          const IDLE_CANVAS_SIZE = 192; // CSS px: resting sparkles only need a small local surface
          const IDLE_FRAME_INTERVAL = 1000 / 30; // resting sparkles render at 30 fps instead of every rAF
          const ghosts = [];
          const stars = [];
          let inside = false;              // pointer is over this page
          let pageActive = true;           // page is focused and visible
          let posX = 0, posY = 0;
          let lastX = 0, lastY = 0;
          let lastEventAt = 0, lastMoveAt = -1e9;
          let speed = 0;                // smoothed px/ms
          let ghostCarry = 0, starCarry = 0;
          let curSprite = 'default';
          let nextIdleAt = 0;
          let raf = 0, lastFrameAt = 0;
          let width = 1, height = 1, dpr = 1;
          let compact = false, originX = 0, originY = 0;
          let prevDirty = null, lastPaintAt = 0;

          const configureSurface = (surfaceWidth, surfaceHeight) => {
            canvas.width = Math.round(surfaceWidth * dpr);
            canvas.height = Math.round(surfaceHeight * dpr);
            paint.setTransform(dpr, 0, 0, dpr, -originX * dpr, -originY * dpr);
            paint.imageSmoothingEnabled = true;
            paint.imageSmoothingQuality = 'high';
            // Assigning width/height clears the backing store.
            prevDirty = null;
          };

          const resize = () => {
            width = Math.max(1, window.innerWidth);
            height = Math.max(1, window.innerHeight);
            dpr = clamp(window.devicePixelRatio || 1, 1, 3);
            if (compact) {
              const size = Math.min(IDLE_CANVAS_SIZE, width, height);
              originX = clamp(Math.round(posX - size / 2), 0, Math.max(0, width - size));
              originY = clamp(Math.round(posY - size / 2), 0, Math.max(0, height - size));
              canvas.style.left = originX + 'px';
              canvas.style.top = originY + 'px';
              canvas.style.width = size + 'px';
              canvas.style.height = size + 'px';
              configureSurface(size, size);
            } else {
              originX = 0; originY = 0;
              canvas.style.left = '0';
              canvas.style.top = '0';
              canvas.style.width = '100vw';
              canvas.style.height = '100vh';
              configureSurface(width, height);
            }
          };
          resize();

          // While resting, switch the overlay from the full viewport to a
          // 192×192 local surface around the pointer. Idle sparkles stay
          // inside that area, so clearing/compositing a full-screen transparent
          // canvas every frame is no longer necessary.
          const setCompact = (next) => {
            if (compact === next) return;
            compact = next;
            if (next) {
              const size = Math.min(IDLE_CANVAS_SIZE, width, height);
              originX = clamp(Math.round(posX - size / 2), 0, Math.max(0, width - size));
              originY = clamp(Math.round(posY - size / 2), 0, Math.max(0, height - size));
              canvas.style.left = originX + 'px';
              canvas.style.top = originY + 'px';
              canvas.style.width = size + 'px';
              canvas.style.height = size + 'px';
              configureSurface(size, size);
            } else {
              originX = 0; originY = 0;
              canvas.style.left = '0';
              canvas.style.top = '0';
              canvas.style.width = '100vw';
              canvas.style.height = '100vh';
              configureSurface(width, height);
            }
            lastFrameAt = performance.now();
            lastPaintAt = 0;
          };

          const pushGhost = (x, y, sprite, born, life) => {
            if (ghosts.length > 240) ghosts.splice(0, ghosts.length - 240);
            ghosts.push({ x, y, sprite, born, life, peak: 0.46, restLeft: null });
          };

          const pushStar = (x, y, vx, vy, size, life, alpha, now, extra) => {
            if (stars.length > 620) stars.splice(0, stars.length - 620);
            stars.push({
              x, y, vx, vy, size, life, alpha, born: now,
              rot: extra.rot, spin: extra.spin, variant: extra.variant,
              phase: extra.phase, twinkleRate: extra.twinkleRate, fade: extra.fade,
              idle: !!extra.idle,
            });
          };

          const addTrailStar = (x, y, dirX, dirY, fast, tailBudget, speed, now) => {
            const lateral = rand(-1, 1) * (1.6 + fast * 5.0);
            const back = rand(0, 2.5 + fast * 4.5);
            const sx = x - dirX * back - dirY * lateral;
            const sy = y - dirY * back + dirX * lateral;
            const size = rand(1.8, 3.3) + fast * rand(1.5, 3.2);
            // Spatial tail budget shrinks with speed, so residence time is
            // budget / speed. Very fast motion leaves a short, brief wake.
            const life = clamp(tailBudget / Math.max(speed, 0.12) * rand(0.86, 1.08), 34, 1550);
            const alpha = rand(0.72, 1);
            const drift = (14 + fast * 118) * rand(0.55, 1.25);
            const jitter = 18 + fast * 22;
            pushStar(
              sx, sy,
              -dirX * drift + rand(-jitter, jitter),
              -dirY * drift + rand(-jitter, jitter),
              size, life, alpha, now,
              {
                rot: rand(0, Math.PI * 2),
                spin: rand(-1.5, 1.5),
                variant: Math.random() < 0.32 ? 1 : 0,
                phase: rand(0, Math.PI * 2),
                twinkleRate: rand(0.010, 0.022),
                fade: 1.25,
              },
            );
          };

          const addIdleStar = (now) => {
            const angle = rand(0, Math.PI * 2);
            const radius = 4 + Math.pow(Math.random(), 0.72) * 31;
            const x = posX + Math.cos(angle) * radius;
            const y = posY + Math.sin(angle) * radius * 0.92;
            const size = rand(2.5, 4.3) + Math.pow(Math.random(), 2) * 2.0;
            const life = rand(640, 980) + Math.random() * 320;
            const drift = rand(3, 11);
            pushStar(
              x, y,
              Math.cos(angle) * drift + rand(-4, 4),
              Math.sin(angle) * drift * 0.6 - rand(2, 9),
              size, life, rand(0.86, 1), now,
              {
                rot: rand(0, Math.PI * 2),
                spin: rand(-0.8, 0.8),
                variant: Math.random() < 0.45 ? 1 : 0,
                phase: rand(0, Math.PI * 2),
                twinkleRate: rand(0.009, 0.021),
                fade: 0.8,
                idle: true,
              },
            );
          };

          const enterPointer = (event, now) => {
            curSprite = spriteFromEvent(event);
            if (inside) return;
            inside = true;
            if (compact) setCompact(false);
            posX = lastX = event.clientX;
            posY = lastY = event.clientY;
            lastEventAt = now;
            lastMoveAt = now;
            speed = 0;
            ghostCarry = 0;
            starCarry = 0;
            nextIdleAt = 0;
            ensureLoop();
          };

          const onPointerOver = (event) => {
            if (event.pointerType && event.pointerType !== 'mouse') return;
            enterPointer(event, performance.now());
          };

          // Never connect two samples across a suspicious jump. A 80+ px
          // single-sample jump is a dropped/merged input, not a stretch we can
          // honestly draw: the true path between those points is unknown.
          const MAX_SAMPLE_STEP_PX = 80;
          const PAUSE_RESET_MS = 120;

          const sampleTime = (event, fallback) => {
            const ts = Number(event.timeStamp);
            return Number.isFinite(ts) && Math.abs(ts - fallback) < 2000 ? ts : fallback;
          };

          const processPointerSample = (event, now) => {
            if (!event) return;
            curSprite = spriteFromEvent(event);
            if (!inside) {
              enterPointer(event, now);
              return;
            }
            const nx = Number(event.clientX), ny = Number(event.clientY);
            if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
            const dx = nx - posX, dy = ny - posY;
            const dist = Math.hypot(dx, dy);
            if (dist < 0.05) return;
            if (compact) setCompact(false);

            // A fresh stroke after a pause starts with fresh speed/tail state.
            if (now - lastEventAt > PAUSE_RESET_MS) {
              speed = 0;
              ghostCarry = 0;
              starCarry = 0;
              lastEventAt = now - 16;
            }

            if (dist > MAX_SAMPLE_STEP_PX) {
              posX = lastX = nx;
              posY = lastY = ny;
              lastEventAt = now;
              lastMoveAt = now;
              nextIdleAt = 0;
              speed = 0;
              ghostCarry = 0;
              starCarry = 0;
              ensureLoop();
              return;
            }

            const dt = clamp(now - lastEventAt, 1, 80);
            const instant = dist / dt;
            speed = speed === 0 ? instant : speed * 0.70 + instant * 0.30;
            const fast = clamp((speed - 0.07) / 1.8, 0, 1);
            lastEventAt = now;
            lastMoveAt = now;
            nextIdleAt = 0;

            const dirX = dx / dist, dirY = dy / dist;

            // Tail length is measured in pointer-travel distance, not time.
            // The slow-speed budget is ~300 px; the fast-speed budget is ~58 px
            // of travel plus the fixed 32 px cursor footprint, which keeps the
            // *visible* high-speed streak at about one third of the slow one.
            // Converting the budget to a lifetime makes a fast streak brief
            // instead of letting it span the whole screen.
            const tailSpeed = clamp((speed - 0.15) / 1.7, 0, 1);
            const tailBudget = 300 - (300 - 58) * tailSpeed;
            const ghostLife = clamp(tailBudget / Math.max(speed, 0.08), 34, 1500);
            const ghostGap = 14 - fast * 4;
            ghostCarry += dist;
            let at = ghostGap - (ghostCarry - dist);
            while (at <= dist) {
              const f = at / dist;
              pushGhost(posX + dx * f, posY + dy * f, curSprite, now, ghostLife);
              at += ghostGap;
            }
            ghostCarry = dist - (at - ghostGap);

            // Stardust trail: fast stars stay large and dense, but share the
            // same inverse spatial budget as the afterimages; the visible total
            // (ghosts + stars + fixed cursor footprint) lands near one third.
            const starGap = 10.5 - fast * 5.0;
            starCarry += dist;
            let sat = starGap - (starCarry - dist);
            while (sat <= dist) {
              const f = sat / dist;
              addTrailStar(posX + dx * f, posY + dy * f, dirX, dirY, fast, tailBudget, speed, now);
              sat += starGap;
            }
            starCarry = dist - (sat - starGap);

            posX = lastX = nx;
            posY = lastY = ny;
            ensureLoop();
          };

          // Chromium exposes pointerrawupdate at the input-device cadence (often
          // 125-1000 Hz), before animation-frame coalescing. Using those samples
          // keeps the traced trail on the real curved hand path. pointermove is
          // kept as the fallback (and its coalesced list is expanded when it is
          // the only stream available).
          let sawRawPointerUpdate = false;
          const onRawPointerMove = (event) => {
            if (event.pointerType && event.pointerType !== 'mouse') return;
            sawRawPointerUpdate = true;
            processPointerSample(event, sampleTime(event, performance.now()));
          };

          const onPointerMove = (event) => {
            if (event.pointerType && event.pointerType !== 'mouse') return;
            if (sawRawPointerUpdate) return;
            const fallbackTime = performance.now();
            let samples = [];
            try {
              if (typeof event.getCoalescedEvents === 'function') samples = event.getCoalescedEvents() || [];
            } catch {}
            if (samples.length === 0) samples = [event];
            for (const sample of samples) {
              processPointerSample(sample, sampleTime(sample, fallbackTime));
            }
          };

          const onLeave = (event) => {
            if (event.pointerType && event.pointerType !== 'mouse') return;
            if (event.type === 'pointerout' && event.relatedTarget !== null) return;
            inside = false;
            nextIdleAt = 0;
          };
          // Keep pointer presence separate from window focus. Leaving the
          // DSH window must stop births immediately, while returning via
          // Alt+Tab (with a stationary pointer already over the page) must
          // resume the idle loop without waiting for another mouse move.
          const onBlur = () => {
            pageActive = false;
            nextIdleAt = 0;
          };
          const onFocus = () => {
            pageActive = !document.hidden;
            nextIdleAt = 0;
            if (pageActive && inside) ensureLoop();
          };
          const onVisibility = () => {
            pageActive = !document.hidden;
            nextIdleAt = 0;
            if (pageActive && inside) ensureLoop();
          };
          const onResize = () => resize();

          const draw = (now) => {
            // Only the region touched by the previous frame is cleared. During
            // movement this avoids forcing a full-viewport transparent layer
            // update on every animation frame; while resting, the canvas itself
            // is already reduced to the small local idle surface.
            if (prevDirty) {
              paint.clearRect(
                prevDirty.x0, prevDirty.y0,
                prevDirty.x1 - prevDirty.x0, prevDirty.y1 - prevDirty.y0,
              );
            }
            let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;

            // Fading afterimages of the exact cursor shape at past positions.
            paint.globalCompositeOperation = 'source-over';
            for (const ghost of ghosts) {
              const t = clamp((now - ghost.born) / ghost.life, 0, 1);
              const sprite = sprites.get(ghost.sprite);
              if (!sprite || !sprite.image.complete || sprite.image.naturalWidth === 0) continue;
              const restFactor = ghost.restLeft === null ? 1 : clamp(ghost.restLeft / REST_FADE_MS, 0, 1);
              paint.globalAlpha = ghost.peak * Math.pow(1 - t, 1.65) * restFactor;
              const k = GHOST_SIZE / SPRITE_SIZE;
              paint.drawImage(
                sprite.image,
                ghost.x - sprite.hx * k, ghost.y - sprite.hy * k,
                GHOST_SIZE, GHOST_SIZE,
              );
              x0 = Math.min(x0, ghost.x - 36);
              y0 = Math.min(y0, ghost.y - 36);
              x1 = Math.max(x1, ghost.x + 36);
              y1 = Math.max(y1, ghost.y + 36);
            }

            // Additive blue-white star particles.
            paint.globalCompositeOperation = 'lighter';
            for (const star of stars) {
              const t = clamp((now - star.born) / star.life, 0, 1);
              const rise = Math.min(1, t / 0.13);
              const fall = Math.pow(1 - t, star.fade);
              const twinkle = 0.86 + 0.14 * Math.sin(star.phase + now * star.twinkleRate);
              paint.globalAlpha = clamp(star.alpha * rise * fall * twinkle, 0, 1);
              paint.save();
              paint.translate(star.x, star.y);
              paint.rotate(star.rot + star.spin * (now - star.born) / 1000);
              const r = star.size * (0.78 + 0.22 * Math.min(1, t / 0.16));
              paint.drawImage(sparkles[star.variant], -r, -r, r * 2, r * 2);
              paint.restore();
              const extent = r * 1.5 + 2;
              x0 = Math.min(x0, star.x - extent);
              y0 = Math.min(y0, star.y - extent);
              x1 = Math.max(x1, star.x + extent);
              y1 = Math.max(y1, star.y + extent);
            }
            paint.globalAlpha = 1;
            paint.globalCompositeOperation = 'source-over';
            prevDirty = Number.isFinite(x0) ? { x0, y0, x1, y1 } : null;
          };

          const tick = () => {
            raf = 0;
            if ((!inside || !pageActive) && ghosts.length === 0 && stars.length === 0) return;
            // Use one clock for rAF ticks and pointer timestamps. (Ignoring the
            // rAF argument also keeps this correct under virtual-time test tools.)
            const now = performance.now();
            // Idle sparkles are tiny and slow; 30 fps looks the same while
            // cutting main-thread/compositor work in half. Movement still uses
            // the normal display refresh rate.
            if (compact && now - lastPaintAt < IDLE_FRAME_INTERVAL) {
              raf = requestAnimationFrame(tick);
              return;
            }
            lastPaintAt = now;
            const elapsedSec = Math.max(0, Math.min(0.5, (now - (lastFrameAt || now)) / 1000));
            const dt = clamp(elapsedSec, 0, 0.05);
            lastFrameAt = now;

            const resting = now - lastMoveAt >= REST_GRACE_MS;
            for (let i = ghosts.length - 1; i >= 0; i--) {
              const ghost = ghosts[i];
              if (now - ghost.born >= ghost.life) {
                ghosts.splice(i, 1);
                continue;
              }
              // While the pointer is moving, the distance-derived life controls
              // the spatial tail. Once it rests, fade every crystal afterimage
              // out in ~0.37 s wall-clock time instead of lingering up to ~1.25 s.
              if (resting) {
                if (ghost.restLeft === null) ghost.restLeft = REST_FADE_MS;
                ghost.restLeft -= elapsedSec * 1000;
                if (ghost.restLeft <= 0) ghosts.splice(i, 1);
              }
            }
            for (let i = stars.length - 1; i >= 0; i--) {
              const s = stars[i];
              if (now - s.born >= s.life) {
                stars.splice(i, 1);
                continue;
              }
              s.x += s.vx * dt;
              s.y += s.vy * dt;
              s.vx *= (1 - 0.22 * dt);
              s.vy *= (1 - 0.22 * dt);
            }

            // When movement truly stops, continuously birth tiny random stars around the pointer.
            if (pageActive && inside && now - lastMoveAt >= IDLE_DELAY) {
              if (nextIdleAt === 0) nextIdleAt = now + 20;
              // Catch up when a busy page lowers the rAF rate: birth timestamps
              // stay on the steady schedule, so idle sparkle density does not
              // depend on rendering at a perfect 60 fps.
              let catchUp = 0;
              while (now >= nextIdleAt && catchUp < 14) {
                addIdleStar(nextIdleAt);
                if (Math.random() < 0.3) addIdleStar(nextIdleAt);
                nextIdleAt += rand(60, 125);
                catchUp++;
              }
            } else {
              nextIdleAt = 0;
            }

            // Once every trail ghost and trail star has gone, shrink the
            // backing store to a local 192×192 CSS surface around the pointer.
            if (!compact && pageActive && inside && now - lastMoveAt >= IDLE_DELAY
                && ghosts.length === 0 && stars.every((star) => star.idle)) {
              setCompact(true);
              lastPaintAt = now;
            }
            draw(now);
            raf = requestAnimationFrame(tick);
          };

          const ensureLoop = () => {
            if (raf !== 0) return;
            lastFrameAt = performance.now();
            raf = requestAnimationFrame(tick);
          };

          window.addEventListener('pointerover', onPointerOver, true);
          window.addEventListener('pointermove', onPointerMove, true);
          window.addEventListener('pointerrawupdate', onRawPointerMove, true);
          window.addEventListener('pointerout', onLeave, true);
          window.addEventListener('blur', onBlur);
          window.addEventListener('focus', onFocus);
          document.addEventListener('visibilitychange', onVisibility);
          window.addEventListener('resize', onResize);

          return () => {
            if (raf !== 0) cancelAnimationFrame(raf);
            window.removeEventListener('pointerover', onPointerOver, true);
            window.removeEventListener('pointermove', onPointerMove, true);
            window.removeEventListener('pointerrawupdate', onRawPointerMove, true);
            window.removeEventListener('pointerout', onLeave, true);
            window.removeEventListener('blur', onBlur);
            window.removeEventListener('focus', onFocus);
            document.removeEventListener('visibilitychange', onVisibility);
            window.removeEventListener('resize', onResize);
            canvas.remove();
          };
        });
      },
    };
  },
});
