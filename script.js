/* =========================================================
   Untuk Karin — interactions, ambient hearts, and music
   ========================================================= */

(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rand = (min, max) => min + Math.random() * (max - min);
  const onMotionChange = (callback) => {
    if (typeof reduceMotion.addEventListener === "function") {
      reduceMotion.addEventListener("change", callback);
    } else if (typeof reduceMotion.addListener === "function") {
      reduceMotion.addListener(callback);
    }
  };

  /* ---------- Header ---------- */

  const header = document.getElementById("site-header");
  if (header) {
    const updateHeader = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 22);
    };

    updateHeader();
    window.addEventListener("scroll", updateHeader, { passive: true });
  }

  /* ---------- Gentle scroll reveals ---------- */

  (() => {
    const revealItems = Array.from(document.querySelectorAll(".reveal"));
    if (!revealItems.length) return;

    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      {
        rootMargin: "0px 0px -6% 0px",
        threshold: 0.12,
      }
    );

    revealItems.forEach((item, index) => {
      item.style.setProperty("--reveal-delay", `${(index % 3) * 90}ms`);
      observer.observe(item);
    });

    onMotionChange((event) => {
      if (!event.matches) return;
      revealItems.forEach((item) => item.classList.add("is-visible"));
    });
  })();

  /* ---------- Falling hearts ---------- */

  (() => {
    const canvas = document.getElementById("heart-canvas");
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const palette = ["230, 160, 175", "207, 137, 150", "234, 190, 198", "198, 161, 91", "217, 116, 134"];
    const pickColor = () => palette[Math.floor(Math.random() * palette.length)];

    let width = 0;
    let height = 0;
    let dpr = 1;
    let ambientHearts = [];
    let celebrationHearts = [];
    let animationFrame = 0;
    let lastFrame = 0;
    let reduced = reduceMotion.matches;

    const heartCount = () => Math.max(16, Math.min(38, Math.round(width / 42)));

    const makeAmbientHeart = (seedPosition) => ({
      baseX: rand(-18, width + 18),
      x: rand(-10, width + 10),
      y: seedPosition ? rand(-20, height + 20) : rand(-90, -18),
      size: rand(6.5, 18) * (width < 600 ? 0.86 : 1),
      speed: rand(0.16, 0.44),
      sway: rand(7, 24),
      phase: rand(0, Math.PI * 2),
      swaySpeed: rand(0.0035, 0.0095),
      rotation: rand(-0.4, 0.4),
      rotationSpeed: rand(-0.0007, 0.0007),
      opacity: rand(0.1, 0.28),
      color: pickColor(),
    });

    const seedAmbient = () => {
      ambientHearts = Array.from({ length: heartCount() }, () => makeAmbientHeart(true));
    };

    const drawHeart = (heart, alpha) => {
      const scale = heart.size / 24;

      context.save();
      context.translate(heart.x, heart.y);
      context.rotate(heart.rotation);
      context.scale(scale, scale);
      context.beginPath();
      context.moveTo(0, 5.2);
      context.bezierCurveTo(-3.2, 0.8, -10, -1.2, -10, -6);
      context.bezierCurveTo(-10, -12, -2.6, -13.2, 0, -6.4);
      context.bezierCurveTo(2.6, -13.2, 10, -12, 10, -6);
      context.bezierCurveTo(10, -1.2, 3.2, 0.8, 0, 5.2);
      context.closePath();
      context.fillStyle = `rgba(${heart.color}, ${alpha})`;
      context.fill();
      context.restore();
    };

    const addBurst = (originX, originY) => {
      if (reduced) return;

      for (let index = 0; index < 44; index += 1) {
        const angle = -Math.PI / 2 + rand(-1.08, 1.08);
        const speed = rand(2.2, 7.2);

        celebrationHearts.push({
          type: "burst",
          x: originX + rand(-10, 10),
          y: originY + rand(-7, 7),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: rand(0.045, 0.075),
          size: rand(7, 17),
          rotation: rand(-0.5, 0.5),
          rotationSpeed: rand(-0.026, 0.026),
          life: 1,
          decay: rand(0.009, 0.015),
          opacity: rand(0.58, 0.98),
          color: pickColor(),
        });
      }

      for (let index = 0; index < 64; index += 1) {
        celebrationHearts.push({
          type: "fall",
          x: rand(0, width),
          y: rand(-height * 0.55, height * 0.08),
          speed: rand(1.2, 3.2),
          sway: rand(8, 30),
          phase: rand(0, Math.PI * 2),
          swaySpeed: rand(0.003, 0.008),
          size: rand(7, 20),
          rotation: rand(-0.5, 0.5),
          rotationSpeed: rand(-0.002, 0.002),
          life: 1,
          decay: rand(0.0012, 0.0028),
          opacity: rand(0.44, 0.86),
          color: pickColor(),
        });
      }

      if (celebrationHearts.length > 360) {
        celebrationHearts = celebrationHearts.slice(-360);
      }
    };

    const paintStatic = () => {
      context.clearRect(0, 0, width, height);
      ambientHearts.forEach((heart) => drawHeart(heart, heart.opacity));
    };

    const render = (time) => {
      if (reduced) {
        paintStatic();
        return;
      }

      const delta = lastFrame ? Math.min((time - lastFrame) / 16.6667, 2.4) : 1;
      lastFrame = time;

      context.clearRect(0, 0, width, height);

      ambientHearts.forEach((heart) => {
        heart.y += heart.speed * delta;
        heart.phase += heart.swaySpeed * delta;
        heart.x = heart.baseX + Math.sin(heart.phase) * heart.sway;
        heart.rotation += heart.rotationSpeed * delta;

        if (heart.y > height + 38) {
          Object.assign(heart, makeAmbientHeart(false));
        }

        drawHeart(heart, heart.opacity);
      });

      for (let index = celebrationHearts.length - 1; index >= 0; index -= 1) {
        const heart = celebrationHearts[index];

        if (heart.type === "burst") {
          heart.vy += heart.gravity * delta;
          heart.vx *= Math.pow(0.992, delta);
          heart.x += heart.vx * delta;
          heart.y += heart.vy * delta;
          heart.rotation += heart.rotationSpeed * delta;
          heart.life -= heart.decay * delta;
        } else {
          heart.y += heart.speed * delta;
          heart.phase += heart.swaySpeed * delta;
          heart.x += Math.sin(heart.phase) * 0.35 * delta;
          heart.rotation += heart.rotationSpeed * delta;
          heart.life -= heart.decay * delta;
        }

        if (heart.life <= 0 || heart.y > height + 50) {
          celebrationHearts.splice(index, 1);
          continue;
        }

        drawHeart(heart, heart.opacity * Math.min(1, heart.life * 1.7));
      }

      animationFrame = window.requestAnimationFrame(render);
    };

    const start = () => {
      window.cancelAnimationFrame(animationFrame);
      if (reduced) {
        paintStatic();
        return;
      }
      lastFrame = 0;
      animationFrame = window.requestAnimationFrame(render);
    };

    const resize = () => {
      const previousWidth = width;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!ambientHearts.length || Math.abs(width - previousWidth) > 120) {
        seedAmbient();
      }

      if (reduced) {
        paintStatic();
      }
    };

    let resizeTimer = 0;
    window.addEventListener(
      "resize",
      () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 160);
      },
      { passive: true }
    );

    window.addEventListener("love:burst", (event) => {
      const detail = event.detail || {};
      addBurst(
        typeof detail.x === "number" ? detail.x : width / 2,
        typeof detail.y === "number" ? detail.y : height * 0.65
      );
    });

    onMotionChange((event) => {
      reduced = event.matches;

      if (reduced) {
        window.cancelAnimationFrame(animationFrame);
        celebrationHearts = [];
        paintStatic();
      } else {
        seedAmbient();
        start();
      }
    });

    resize();
    start();
  })();

  /* ---------- A soft, generated romantic piano ---------- */

  class RomanticMusic {
    constructor(button, label) {
      this.button = button;
      this.label = label;
      this.context = null;
      this.master = null;
      this.bus = null;
      this.reverb = null;
      this.timer = 0;
      this.playing = false;
      this.step = 0;
      this.nextNoteTime = 0;
      this.stepDuration = (60 / 62) / 2;

      this.chords = [
        { bass: 87.31, notes: [174.61, 261.63, 349.23, 440.0] }, // F
        { bass: 82.41, notes: [164.81, 261.63, 329.63, 392.0] }, // C/E
        { bass: 73.42, notes: [146.83, 220.0, 293.66, 349.23] }, // Dm
        { bass: 116.54, notes: [233.08, 293.66, 349.23, 466.16] }, // Bb
      ];

      this.pattern = [0, 1, 2, 3, 2, 1, 2, 3];
      this.melody = [698.46, 659.25, 587.33, 698.46];

      this.button.addEventListener("click", () => {
        this.toggle();
      });
    }

    createReverb(seconds, decay) {
      const rate = this.context.sampleRate;
      const length = Math.floor(rate * seconds);
      const impulse = this.context.createBuffer(2, length, rate);

      for (let channel = 0; channel < 2; channel += 1) {
        const data = impulse.getChannelData(channel);
        for (let index = 0; index < length; index += 1) {
          data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / length, decay);
        }
      }

      return impulse;
    }

    createContext() {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;

      try {
        this.context = new AudioContextClass();
      } catch (error) {
        return false;
      }

      const context = this.context;
      this.master = context.createGain();
      this.master.gain.value = 0.0001;

      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -17;
      limiter.knee.value = 18;
      limiter.ratio.value = 5;
      limiter.attack.value = 0.015;
      limiter.release.value = 0.28;

      this.master.connect(limiter);
      limiter.connect(context.destination);

      this.reverb = context.createConvolver();
      this.reverb.buffer = this.createReverb(3.9, 2.7);

      const wet = context.createGain();
      wet.gain.value = 0.42;
      this.reverb.connect(wet);
      wet.connect(this.master);

      this.bus = context.createGain();
      this.bus.gain.value = 0.76;
      this.bus.connect(this.master);
      this.bus.connect(this.reverb);

      return true;
    }

    updateButton(isPlaying) {
      this.button.classList.toggle("is-playing", isPlaying);
      this.button.setAttribute("aria-pressed", String(isPlaying));
      this.button.setAttribute("aria-label", isPlaying ? "Jeda musik romantis" : "Putar musik romantis");
      this.label.textContent = isPlaying ? "Jeda Musik" : "Putar Musik";
    }

    unavailable() {
      this.label.textContent = "Musik tidak tersedia";
      this.button.setAttribute("aria-label", "Musik tidak tersedia di peramban ini");

      window.setTimeout(() => {
        if (!this.playing) {
          this.label.textContent = "Putar Musik";
          this.button.setAttribute("aria-label", "Putar musik romantis");
        }
      }, 2800);
    }

    playPad(frequencies, when, duration) {
      const context = this.context;
      const filter = context.createBiquadFilter();
      const envelope = context.createGain();

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1500, when);
      filter.Q.value = 0.4;

      envelope.gain.setValueAtTime(0.0001, when);
      envelope.gain.linearRampToValueAtTime(0.018, when + 1.25);
      envelope.gain.setValueAtTime(0.018, when + Math.max(1.3, duration - 1.35));
      envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);

      frequencies.forEach((frequency) => {
        const oscillator = context.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, when);
        oscillator.detune.setValueAtTime(rand(-3.5, 3.5), when);
        oscillator.connect(filter);
        oscillator.start(when);
        oscillator.stop(when + duration + 0.05);
      });

      filter.connect(envelope);
      envelope.connect(this.bus);
    }

    playNote(frequency, when, duration, volume) {
      const context = this.context;
      const envelope = context.createGain();
      const filter = context.createBiquadFilter();
      const fundamental = context.createOscillator();
      const harmonic = context.createOscillator();
      const harmonicGain = context.createGain();

      fundamental.type = "triangle";
      fundamental.frequency.setValueAtTime(frequency, when);

      harmonic.type = "sine";
      harmonic.frequency.setValueAtTime(frequency * 2.003, when);
      harmonicGain.gain.value = 0.15;

      filter.type = "lowpass";
      filter.Q.value = 0.52;
      filter.frequency.setValueAtTime(Math.min(frequency * 8.5, 5100), when);
      filter.frequency.exponentialRampToValueAtTime(Math.max(frequency * 2.6, 640), when + duration);

      envelope.gain.setValueAtTime(0.0001, when);
      envelope.gain.linearRampToValueAtTime(volume, when + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.0001, when + duration);

      fundamental.connect(filter);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(filter);
      filter.connect(envelope);
      envelope.connect(this.bus);

      fundamental.start(when);
      fundamental.stop(when + duration + 0.06);
      harmonic.start(when);
      harmonic.stop(when + duration + 0.06);
    }

    scheduleStep(step, when) {
      const bar = Math.floor(step / 8);
      const beat = step % 8;
      const chord = this.chords[bar % this.chords.length];

      if (beat === 0) {
        this.playNote(chord.bass, when, 4.25, 0.11);
        this.playPad([chord.notes[1], chord.notes[2]], when, 4.1);
      }

      const noteIndex = this.pattern[beat];
      const note = chord.notes[noteIndex];
      this.playNote(note, when, beat === 0 ? 3.1 : 2.55, beat === 0 ? 0.096 : 0.062);

      if (bar % 2 === 1 && (beat === 2 || beat === 5)) {
        const melodyNote = this.melody[Math.floor(bar / 2) % this.melody.length];
        this.playNote(melodyNote, when, 3.2, beat === 2 ? 0.038 : 0.028);
      }

      if (beat === 7 && bar % 4 === 3) {
        this.playNote(1046.5, when, 2.4, 0.018);
      }
    }

    schedule() {
      if (!this.context || !this.playing) return;

      const horizon = this.context.currentTime + 0.9;
      while (this.nextNoteTime < horizon) {
        this.scheduleStep(this.step, this.nextNoteTime);
        this.step += 1;
        this.nextNoteTime += this.stepDuration;
      }
    }

    async start() {
      if (!this.context) return;

      try {
        if (this.context.state === "suspended") {
          await this.context.resume();
        }
      } catch (error) {
        // The browser may still refuse audio after a gesture; leave the button off.
        return;
      }

      this.playing = true;
      this.step = 0;

      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(0.52, now + 1.25);

      this.nextNoteTime = now + 0.12;
      window.clearInterval(this.timer);
      this.timer = window.setInterval(() => this.schedule(), 110);
      this.schedule();
      this.updateButton(true);
    }

    stop() {
      if (!this.context || !this.playing) return;

      this.playing = false;
      window.clearInterval(this.timer);
      this.timer = 0;

      const now = this.context.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(Math.max(this.master.gain.value, 0.0001), now);
      this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);

      this.updateButton(false);
    }

    async toggle() {
      if (!this.context && !this.createContext()) {
        this.unavailable();
        return;
      }

      if (this.playing) {
        this.stop();
      } else {
        await this.start();
      }
    }
  }

  (() => {
    const musicButton = document.getElementById("music-toggle");
    const musicLabel = document.getElementById("music-label");
    if (!musicButton || !musicLabel) return;

    new RomanticMusic(musicButton, musicLabel);
  })();

  /* ---------- The love button ---------- */

  (() => {
    const button = document.getElementById("love-button");
    const message = document.getElementById("love-message");
    if (!button || !message) return;

    let scrollTimer = 0;

    button.addEventListener("click", () => {
      button.setAttribute("aria-pressed", "true");

      const rect = button.getBoundingClientRect();
      window.dispatchEvent(
        new CustomEvent("love:burst", {
          detail: {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          },
        })
      );

      message.hidden = false;
      message.classList.remove("is-visible");
      void message.offsetWidth;
      message.classList.add("is-visible");

      button.classList.remove("is-celebrating");
      void button.offsetWidth;
      button.classList.add("is-celebrating");
      window.setTimeout(() => button.classList.remove("is-celebrating"), 850);

      if (typeof navigator.vibrate === "function") {
        navigator.vibrate([18, 35, 28]);
      }

      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        const messageRect = message.getBoundingClientRect();
        const isOutOfView = messageRect.top < 92 || messageRect.bottom > window.innerHeight - 18;

        if (isOutOfView) {
          message.scrollIntoView({
            behavior: reduceMotion.matches ? "auto" : "smooth",
            block: "center",
          });
        }
      }, 420);
    });
  })();
})();
