// Responsive High-Definition Hexagonal Micro-Dot Portrait (Zero Solid Image)
// + Sleek Minimalist Constellation Background + Romantic Music + Visit Email Alert

// ============================================================================
// 0. PAGE-VISIT EMAIL NOTIFICATION CONFIG
// ============================================================================
const NOTIFY_CONFIG = {
  // Email address to receive an alert whenever someone opens this page:
  email: "maitisudipkumar97@gmail.com",
  // Optional: paste a free Web3Forms access key (https://web3forms.com) for instant zero-confirmation delivery:
  web3FormsKey: "",
  subject: "✨ Someone just checked out your Starlight Portrait!",
  heartSubject: "❤️ Someone tapped the heart on your Starlight Portrait!"
};

const PAGE_OPENED_AT = Date.now();

// Generic email alert sender. `onceKey` prevents duplicate emails in the same tab session.
function sendEmailNotification({ subject, event, onceKey, extra = {} }) {
  const targetEmail = (NOTIFY_CONFIG.email || "").trim();
  const hasEmail = targetEmail && targetEmail !== "YOUR_EMAIL_HERE" && targetEmail.includes("@");
  const hasWeb3Key = Boolean((NOTIFY_CONFIG.web3FormsKey || "").trim());

  if (!hasEmail && !hasWeb3Key) return;

  try {
    if (onceKey && window.sessionStorage && sessionStorage.getItem(onceKey) === "1") {
      return; // Avoid duplicate emails on same-tab refresh
    }
  } catch (_) {}

  const ua = navigator.userAgent || "Unknown";
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const tz = (Intl && Intl.DateTimeFormat)
    ? (Intl.DateTimeFormat().resolvedOptions().timeZone || "Unknown")
    : "Unknown";

  const payload = {
    _subject: subject,
    _captcha: "false",
    _template: "table",
    event,
    ...extra,
    time: new Date().toLocaleString(),
    device_type: isMobile ? "Mobile / Tablet" : "Desktop / Laptop",
    screen_size: `${window.innerWidth}x${window.innerHeight} (@${window.devicePixelRatio || 1}x)`,
    timezone: tz,
    language: navigator.language || "Unknown",
    page_url: window.location ? window.location.href : "Unknown",
    referrer: (typeof document !== "undefined" && document.referrer) ? document.referrer : "Direct open",
    browser_info: ua
  };

  const endpoint = hasWeb3Key
    ? "https://api.web3forms.com/submit"
    : `https://formsubmit.co/ajax/${encodeURIComponent(targetEmail)}`;

  if (hasWeb3Key) {
    payload.access_key = NOTIFY_CONFIG.web3FormsKey.trim();
    payload.subject = subject;
  }

  if (typeof fetch === "function") {
    fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload),
      keepalive: true
    })
      .then((res) => {
        if (res && res.ok && onceKey) {
          try {
            if (window.sessionStorage) sessionStorage.setItem(onceKey, "1");
          } catch (_) {}
        }
      })
      .catch(() => {});
  }
}

function sendVisitEmailNotification() {
  sendEmailNotification({
    subject: NOTIFY_CONFIG.subject,
    event: "Someone opened your Starlight Portrait webpage",
    onceKey: "starlight_visit_sent"
  });
}

function sendHeartTapEmailNotification() {
  const secs = Math.round((Date.now() - PAGE_OPENED_AT) / 1000);
  sendEmailNotification({
    subject: NOTIFY_CONFIG.heartSubject,
    event: "Someone tapped the heart ❤ and opened your Starlight Portrait with music",
    onceKey: "starlight_heart_sent",
    extra: { tapped_after: `${secs} seconds on the intro screen` }
  });
}

sendVisitEmailNotification();

// ============================================================================
// CORE PORTRAIT & RESPONSIVE VIEWPORT STATE
// ============================================================================
const PORTRAIT = window.PORTRAIT_DATA;
const PORTRAIT_IMG_SRC = window.PORTRAIT_IMAGE_SRC;

const bgCanvas = document.getElementById("bgStage");
const bgCtx = bgCanvas.getContext("2d", { alpha: false });
const dotCanvas = document.getElementById("dotStage");
const musicHint = document.getElementById("musicHint");

function getViewportSize() {
  const vv = window.visualViewport;
  return {
    w: Math.max(240, Math.round(vv ? vv.width : window.innerWidth)),
    h: Math.max(240, Math.round(vv ? vv.height : window.innerHeight))
  };
}

let initVp = getViewportSize();
let vw = initVp.w;
let vh = initVp.h;
// Support up to 3x Retina on high-DPI mobile OLED screens so small phones stay razor-sharp!
let dpr = Math.min(window.devicePixelRatio || 1, 3);

let portraitScale = 1;
let offsetX = 0;
let offsetY = 0;
let lastBuiltPW = 0;

const pointer = {
  x: vw * 0.5,
  y: vh * 0.5,
  active: false,
  down: false
};

let targetTiltX = 0, targetTiltY = 0;
let tiltX = 0, tiltY = 0;
const ripples = [];
let touchClearTimer = null;
let lastTapTime = 0;
let lastTapX = 0, lastTapY = 0;

// ============================================================================
// 1. LIGHT ROMANTIC MUSIC ENGINE (Felt Piano + Velvet Strings + Concert Hall Reverb)
// ============================================================================
let audioCtx = null;
let masterGain = null;
let reverbNode = null;
let musicStarted = false;
let musicMuted = false;

function mtof(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createVelvetReverb(actx) {
  const duration = 2.9;
  const rate = actx.sampleRate;
  const length = Math.floor(rate * duration);
  const impulse = actx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, 2.6) * (i < rate * 0.025 ? i / (rate * 0.025) : 1);
      const white = Math.random() * 2 - 1;
      lp = lp * 0.84 + white * 0.16;
      data[i] = lp * env * 0.55;
    }
  }
  const conv = actx.createConvolver();
  conv.buffer = impulse;
  return conv;
}

function playPianoNote(midi, startTime, duration, velocity = 0.22) {
  if (!audioCtx || musicMuted) return;
  const freq = mtof(midi);

  const noteGain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(2600, freq * 4.8 + 420), startTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.5), startTime + duration * 0.85);
  filter.Q.value = 0.7;

  const osc1 = audioCtx.createOscillator();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, startTime);

  const osc2 = audioCtx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, startTime);
  osc2.detune.value = 2.5;

  const g2 = audioCtx.createGain();
  g2.gain.value = 0.16;

  noteGain.gain.setValueAtTime(0.0001, startTime);
  noteGain.gain.linearRampToValueAtTime(velocity, startTime + 0.018);
  noteGain.gain.exponentialRampToValueAtTime(velocity * 0.42, startTime + 0.35);
  noteGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(noteGain);

  noteGain.connect(masterGain);
  noteGain.connect(reverbNode);

  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(startTime + duration + 0.05);
  osc2.stop(startTime + duration + 0.05);
}

function playStarBell(midi, startTime, velocity = 0.05) {
  if (!audioCtx || musicMuted) return;
  const freq = mtof(midi);
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(velocity, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0006, startTime + 2.1);

  osc.connect(gain);
  gain.connect(reverbNode);
  gain.connect(masterGain);

  osc.start(startTime);
  osc.stop(startTime + 2.15);
}

function playWarmPadChord(midis, startTime, duration, velocity = 0.038) {
  if (!audioCtx || musicMuted) return;
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(480, startTime);
  filter.frequency.linearRampToValueAtTime(680, startTime + duration * 0.45);
  filter.frequency.linearRampToValueAtTime(420, startTime + duration);

  const padGain = audioCtx.createGain();
  padGain.gain.setValueAtTime(0.0001, startTime);
  padGain.gain.linearRampToValueAtTime(velocity, startTime + 1.35);
  padGain.gain.setValueAtTime(velocity * 0.9, startTime + duration - 1.3);
  padGain.gain.linearRampToValueAtTime(0.0005, startTime + duration);

  filter.connect(padGain);
  padGain.connect(masterGain);
  padGain.connect(reverbNode);

  midis.forEach((m, idx) => {
    const freq = mtof(m);
    for (const det of [-4.5, 4.5]) {
      const osc = audioCtx.createOscillator();
      osc.type = idx === 0 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime(freq, startTime);
      osc.detune.value = det;
      const vGain = audioCtx.createGain();
      vGain.gain.value = idx === 0 ? 0.55 : 0.28;
      osc.connect(vGain);
      vGain.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.1);
    }
  });
}

const ROMANTIC_BARS = [
  {
    pad: [53, 60, 64, 69],
    arp: [53, 60, 65, 69, 72, 69, 65, 60],
    mel: [[0, 77, 1.8], [2.0, 76, 1.2], [3.0, 72, 1.1]],
    bell: [1.5, 84]
  },
  {
    pad: [52, 60, 64, 67],
    arp: [52, 60, 64, 67, 72, 67, 64, 60],
    mel: [[0, 74, 1.6], [1.5, 76, 0.9], [2.5, 72, 1.6]],
    bell: [3.0, 79]
  },
  {
    pad: [50, 57, 62, 65],
    arp: [50, 57, 62, 64, 69, 65, 62, 57],
    mel: [[0, 72, 1.8], [2.0, 69, 1.2], [3.0, 72, 1.1]],
    bell: [1.0, 81]
  },
  {
    pad: [46, 53, 58, 62],
    arp: [46, 53, 58, 62, 65, 62, 58, 53],
    mel: [[0, 74, 2.4], [2.5, 72, 1.6]],
    bell: [2.0, 86]
  },
  {
    pad: [45, 53, 60, 65],
    arp: [45, 53, 60, 65, 69, 65, 60, 53],
    mel: [[0, 77, 1.5], [1.5, 79, 1.0], [2.5, 81, 1.6]],
    bell: [0.5, 89]
  },
  {
    pad: [43, 50, 58, 62],
    arp: [43, 50, 55, 58, 65, 62, 58, 53],
    mel: [[0, 79, 1.8], [2.0, 77, 1.1], [3.0, 74, 1.1]],
    bell: [2.5, 86]
  },
  {
    pad: [48, 55, 58, 64],
    arp: [48, 55, 60, 62, 65, 64, 60, 55],
    mel: [[0, 72, 1.6], [1.5, 74, 1.0], [2.5, 76, 1.7]],
    bell: [1.5, 84]
  },
  {
    pad: [53, 60, 64, 69],
    arp: [53, 60, 64, 67, 72, 69, 64, 60],
    mel: [[0, 77, 3.4]],
    bell: [2.0, 88]
  }
];

function startRomanticMusic() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.58;

    reverbNode = createVelvetReverb(audioCtx);
    const reverbGain = audioCtx.createGain();
    reverbGain.gain.value = 0.62;

    reverbNode.connect(reverbGain);
    reverbGain.connect(audioCtx.destination);
    masterGain.connect(audioCtx.destination);
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().then(() => {
      if (audioCtx.state === "running" && musicHint) musicHint.classList.add("playing");
    }).catch(() => {});
  } else if (audioCtx.state === "running" && musicHint) {
    musicHint.classList.add("playing");
  }

  if (musicStarted) return;
  musicStarted = true;

  const beatSec = 60 / 66;
  const barSec = beatSec * 4;
  let nextBarTime = audioCtx.currentTime + 0.08;
  let barIndex = 0;

  function scheduleAhead() {
    if (!audioCtx) return;
    while (nextBarTime < audioCtx.currentTime + 1.5) {
      if (audioCtx.state === "running") {
        if (musicHint) musicHint.classList.add("playing");
        const bar = ROMANTIC_BARS[barIndex % ROMANTIC_BARS.length];
        playWarmPadChord(bar.pad, nextBarTime, barSec + 0.4, 0.038);

        for (let step = 0; step < 8; step++) {
          const t = nextBarTime + step * (beatSec * 0.5) + (Math.random() - 0.5) * 0.012;
          const vel = step === 0 ? 0.14 : (step % 2 === 0 ? 0.095 : 0.075);
          playPianoNote(bar.arp[step], t, beatSec * 1.9, vel);
        }

        for (const [beatOffset, noteMidi, durBeats] of bar.mel) {
          const t = nextBarTime + beatOffset * beatSec + 0.015;
          playPianoNote(noteMidi, t, durBeats * beatSec * 1.35, 0.19);
        }

        if (bar.bell) {
          playStarBell(bar.bell[1], nextBarTime + bar.bell[0] * beatSec, 0.05);
        }
        barIndex++;
      }
      nextBarTime += barSec;
    }
  }

  scheduleAhead();
  setInterval(scheduleAhead, 450);
}

// iOS Safari 17+: route Web Audio as "playback" so the ring/silent switch doesn't mute the music
try {
  if (navigator.audioSession) navigator.audioSession.type = "playback";
} catch (_) {}

startRomanticMusic();

function unlockAudioOnGesture() {
  startRomanticMusic();
  // "interrupted" happens on iOS after calls / app switching
  if (audioCtx && audioCtx.state !== "running" && audioCtx.state !== "closed") {
    audioCtx.resume().then(() => {
      if (audioCtx.state === "running" && musicHint) musicHint.classList.add("playing");
    }).catch(() => {});
  }
}

// NOTE: on touch devices only pointerup / touchend / click count as a user activation
// that may unlock audio — pointerdown / touchstart are ignored by mobile browsers.
["pointerdown", "pointerup", "touchend", "click"].forEach((type) => {
  window.addEventListener(type, unlockAudioOnGesture, { passive: true, capture: true });
});

// Resume after returning to the tab (works if the page already had a user gesture)
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && audioCtx && audioCtx.state !== "running" && audioCtx.state !== "closed") {
    audioCtx.resume().catch(() => {});
  }
});

window.addEventListener("keydown", (e) => {
  unlockAudioOnGesture();
  if (e.key === "m" || e.key === "M") {
    musicMuted = !musicMuted;
    if (masterGain) masterGain.gain.value = musicMuted ? 0 : 0.58;
  }
});

if (musicHint) {
  musicHint.addEventListener("click", (e) => {
    e.stopPropagation();
    unlockAudioOnGesture();
  });
}

// ---------------------------------------------------------------------------
// Autoplay fallback: browsers block sound until the first tap. If the music
// couldn't start by itself, show a full-screen "Tap to open" intro so the very
// first tap starts the music AND the portrait assembly together.
// ---------------------------------------------------------------------------
const startOverlay = document.getElementById("startOverlay");
let introPending = false;

function populateIntroSky() {
  const sky = startOverlay && startOverlay.querySelector(".intro-sky");
  if (!sky || sky.childElementCount) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 46; i++) {
    const s = document.createElement("span");
    const size = 1 + Math.random() * 2.2;
    s.className = "intro-star";
    s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;width:${size}px;height:${size}px;--d:${(2.2 + Math.random() * 3).toFixed(2)}s;--delay:${(-Math.random() * 4).toFixed(2)}s`;
    frag.appendChild(s);
  }
  for (let i = 0; i < 9; i++) {
    const h = document.createElement("span");
    h.className = "intro-heart";
    h.textContent = "♥";
    h.style.cssText = `left:${(5 + Math.random() * 90).toFixed(1)}%;font-size:${(10 + Math.random() * 12).toFixed(0)}px;--d:${(10 + Math.random() * 8).toFixed(1)}s;--delay:${(-Math.random() * 16).toFixed(1)}s;--sway:${((Math.random() - 0.5) * 70).toFixed(0)}px`;
    frag.appendChild(h);
  }
  sky.appendChild(frag);
}

function dismissIntro() {
  if (!introPending || !startOverlay) return;
  introPending = false;
  unlockAudioOnGesture();
  sendHeartTapEmailNotification();
  startOverlay.classList.add("leaving");
  setTimeout(() => { startOverlay.hidden = true; }, 1150);
  // Replay the portrait build so it starts in sync with the music
  if (typeof triggerRebuild === "function") triggerRebuild();
}

if (startOverlay) {
  setTimeout(() => {
    if (audioCtx && audioCtx.state === "running") return; // autoplay allowed — no intro needed
    introPending = true;
    populateIntroSky();
    startOverlay.hidden = false;
    ["pointerup", "click", "touchend", "keydown"].forEach((type) => {
      startOverlay.addEventListener(type, dismissIntro);
    });
    window.addEventListener("keydown", dismissIntro);
    if (audioCtx) {
      audioCtx.addEventListener("statechange", () => {
        if (audioCtx.state === "running") dismissIntro();
      });
    }
  }, 300);
}

// ============================================================================
// 2. RESPONSIVE MINIMALIST AMBIENT CONSTELLATION NETWORK
// ============================================================================
const MAX_AMBIENT_NODES = 56;
const ambientNodes = Array.from({ length: MAX_AMBIENT_NODES }, (_, idx) => {
  const outer = Math.random() < 0.72;
  const onLeft = idx % 2 === 0;
  const nx = outer ? (onLeft ? Math.random() * 0.34 : 0.66 + Math.random() * 0.34) : Math.random();
  const warm = Math.random() < 0.35;
  return {
    nx,
    ny: Math.random(),
    vx: (Math.random() - 0.5) * 0.014,
    vy: (Math.random() - 0.5) * 0.014,
    size: 1.0 + Math.random() * 1.35,
    col: warm ? "255, 226, 196" : "188, 214, 255",
    alpha: 0.25 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2
  };
});

const fineStars = Array.from({ length: 85 }, () => ({
  nx: Math.random(),
  ny: Math.random(),
  size: 0.45 + Math.random() * 0.85,
  alpha: 0.10 + Math.random() * 0.32,
  phase: Math.random() * Math.PI * 2
}));

const assemblyNodes = PORTRAIT.p.map((raw) => {
  const [x, y, sr, sg, sb, avInt, inFace] = raw;
  const distFace = Math.hypot(x - 288, y - 222) / 340;
  return {
    x, y, sr, sg, sb,
    av: avInt / 100,
    startAngle: Math.random() * Math.PI * 2,
    startRadius: 0.28 + Math.pow(Math.random(), 0.65) * 0.85,
    spiralDir: Math.random() < 0.5 ? 1 : -1,
    delay: (inFace ? 0.22 : 0.78) + distFace * 1.95 + Math.random() * 0.55,
    duration: 3.15 + Math.random() * 0.75,
    u: 0, sx: 0, sy: 0
  };
});
const assemblyEdges = PORTRAIT.e.map(([a, b, wInt]) => ({ a, b, w: wInt / 100 }));

// ============================================================================
// 3. WEBGL HARDWARE-ACCELERATED HEXAGONAL MICRO-DOT ENGINE (Responsive Mobile + Desktop!)
// ============================================================================
const gl = dotCanvas.getContext("webgl", {
  alpha: true,
  premultipliedAlpha: true,
  antialias: true
});
const fallbackCtx = gl ? null : dotCanvas.getContext("2d");

let glProgram = null;
let posSizeBuf = null;
let colBuf = null;
let uResLoc = null;

if (gl) {
  const vsSrc = `
    attribute vec3 aPosSize;
    attribute vec4 aColor;
    uniform vec2 uRes;
    varying vec4 vColor;
    void main() {
      vec2 clip = (aPosSize.xy / uRes) * 2.0 - 1.0;
      gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
      gl_PointSize = aPosSize.z;
      vColor = aColor;
    }
  `;
  const fsSrc = `
    precision mediump float;
    varying vec4 vColor;
    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float d = length(p);
      if (d > 1.0) discard;
      float edge = smoothstep(1.0, 0.75, d);
      float a = vColor.a * edge;
      gl_FragColor = vec4(vColor.rgb * a, a);
    }
  `;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
  glProgram = gl.createProgram();
  gl.attachShader(glProgram, vs);
  gl.attachShader(glProgram, fs);
  gl.linkProgram(glProgram);
  gl.useProgram(glProgram);

  posSizeBuf = gl.createBuffer();
  colBuf = gl.createBuffer();
  uResLoc = gl.getUniformLocation(glProgram, "uRes");

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

let srcPixelData = null;
let srcW = 0, srcH = 0;
let dotCount = 0;
let dotHomeX = null;
let dotHomeY = null;
let dotRad = null;
let dotDelay = null;
let dotDur = null;
let dotAngle = null;
let dotSpread = null;
let dotSpiral = null;
let dotDX = null;
let dotDY = null;
let dotVX = null;
let dotVY = null;
let posSizeData = null;
let colorData = null;

function buildHexMicroDots() {
  if (!srcPixelData) return;

  const pw = PORTRAIT.w * portraitScale;
  const ph = PORTRAIT.h * portraitScale;
  lastBuiltPW = pw;

  // Responsive dot density: keeps ~158-174 dots across portrait width even on narrow 360px phones!
  const targetCols = vw < 480 ? 158 : (vw < 820 ? 166 : 174);
  const stepX = Math.max(1.80, Math.min(4.4, pw / targetCols));
  const stepY = stepX * 0.8660254;
  const baseRad = stepX * 0.390;

  const tempHX = [];
  const tempHY = [];
  const tempRad = [];
  const tempCol = [];
  const tempDelay = [];
  const tempDur = [];
  const tempAng = [];
  const tempSpr = [];
  const tempDir = [];

  const faceCenterX = pw * 0.50;
  const faceCenterY = ph * 0.38;
  const maxDist = Math.hypot(pw, ph) * 0.62;

  let row = 0;
  for (let y = 0; y < ph; y += stepY, row++) {
    const startX = (row & 1) ? stepX * 0.5 : 0;
    for (let x = startX; x < pw; x += stepX) {
      const ix = Math.min(srcW - 1, Math.max(0, Math.floor((x / pw) * srcW)));
      const iy = Math.min(srcH - 1, Math.max(0, Math.floor((y / ph) * srcH)));
      const pIdx = (iy * srcW + ix) * 4;
      const aByte = srcPixelData[pIdx + 3];
      if (aByte <= 16) continue;

      const r = srcPixelData[pIdx];
      const g = srcPixelData[pIdx + 1];
      const b = srcPixelData[pIdx + 2];
      const al = aByte / 255;
      const L = 0.299 * r + 0.587 * g + 0.114 * b;

      let cr, cg, cb, rad;
      if (L < 28) {
        cr = (r * 0.75) / 255;
        cg = (g * 0.75) / 255;
        cb = (b * 0.80) / 255;
        rad = baseRad * (0.65 + 0.35 * al);
      } else {
        cr = Math.min(1, Math.pow(r / 255, 0.84) * 1.12 + 0.03);
        cg = Math.min(1, Math.pow(g / 255, 0.84) * 1.10 + 0.024);
        cb = Math.min(1, Math.pow(b / 255, 0.84) * 1.10 + 0.024);
        rad = baseRad * (0.55 + 0.45 * al);
      }

      const df = Math.hypot(x - faceCenterX, y - faceCenterY) / maxDist;
      tempHX.push(x);
      tempHY.push(y);
      tempRad.push(rad);
      tempCol.push(cr, cg, cb, al);
      tempDelay.push(0.25 + df * 2.15 + Math.random() * 0.65);
      tempDur.push(3.25 + Math.random() * 0.85);
      tempAng.push(Math.random() * Math.PI * 2);
      tempSpr.push(0.28 + Math.pow(Math.random(), 0.65) * 0.85);
      tempDir.push(Math.random() < 0.5 ? 1 : -1);
    }
  }

  dotCount = tempHX.length;
  dotHomeX = new Float32Array(tempHX);
  dotHomeY = new Float32Array(tempHY);
  dotRad = new Float32Array(tempRad);
  dotDelay = new Float32Array(tempDelay);
  dotDur = new Float32Array(tempDur);
  dotAngle = new Float32Array(tempAng);
  dotSpread = new Float32Array(tempSpr);
  dotSpiral = new Int8Array(tempDir);
  dotDX = new Float32Array(dotCount);
  dotDY = new Float32Array(dotCount);
  dotVX = new Float32Array(dotCount);
  dotVY = new Float32Array(dotCount);

  posSizeData = new Float32Array(dotCount * 3);
  colorData = new Float32Array(tempCol);

  if (gl && glProgram) {
    gl.useProgram(glProgram);
    const aColorLoc = gl.getAttribLocation(glProgram, "aColor");
    gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
    gl.bufferData(gl.ARRAY_BUFFER, colorData, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aColorLoc);
    gl.vertexAttribPointer(aColorLoc, 4, gl.FLOAT, false, 0, 0);
  }
}

const hiddenImg = new Image();
hiddenImg.onload = () => {
  srcW = hiddenImg.naturalWidth || PORTRAIT.w;
  srcH = hiddenImg.naturalHeight || PORTRAIT.h;
  const off = document.createElement("canvas");
  off.width = srcW;
  off.height = srcH;
  const octx = off.getContext("2d");
  if (octx) {
    octx.drawImage(hiddenImg, 0, 0, srcW, srcH);
    const imgData = octx.getImageData(0, 0, srcW, srcH);
    if (imgData && imgData.data) {
      srcPixelData = imgData.data;
      assemblyStartTime = performance.now();
      buildHexMicroDots();
    }
  }
};
hiddenImg.src = PORTRAIT_IMG_SRC;

function updateLayout(forceRebuild = false) {
  const vp = getViewportSize();
  vw = vp.w;
  vh = vp.h;
  dpr = Math.min(window.devicePixelRatio || 1, 3);

  bgCanvas.width = Math.round(vw * dpr);
  bgCanvas.height = Math.round(vh * dpr);
  dotCanvas.width = Math.round(vw * dpr);
  dotCanvas.height = Math.round(vh * dpr);

  // Smart responsive framing across Portrait Phones, Landscape Phones, Tablets & Desktops!
  const aspect = vw / vh;
  let availW, availH, vertBias;
  if (aspect < 0.72) {
    // Tall mobile phone portrait: fill width generously and sit slightly above center
    availW = vw * 0.96;
    availH = vh * 0.80;
    vertBias = 0.47;
  } else if (vh < 500) {
    // Landscape phone: maximize vertical fit
    availW = vw * 0.88;
    availH = vh * 0.95;
    vertBias = 0.50;
  } else {
    // Tablet & Desktop
    availW = vw * 0.92;
    availH = vh * 0.90;
    vertBias = 0.50;
  }

  portraitScale = Math.min(availW / PORTRAIT.w, availH / PORTRAIT.h);
  offsetX = (vw - PORTRAIT.w * portraitScale) * 0.5;
  offsetY = (vh - PORTRAIT.h * portraitScale) * vertBias;

  if (gl) {
    gl.viewport(0, 0, dotCanvas.width, dotCanvas.height);
  }

  const newPW = PORTRAIT.w * portraitScale;
  // Only regenerate dot lattice if portrait size meaningfully changed (avoids mobile URL-bar jitter!)
  if (srcPixelData && (forceRebuild || Math.abs(newPW - lastBuiltPW) > 6)) {
    buildHexMicroDots();
  }
}

let resizeTimer = null;
function handleResize() {
  if (resizeTimer) clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => updateLayout(false), 60);
}

window.addEventListener("resize", handleResize);
window.addEventListener("orientationchange", () => setTimeout(() => updateLayout(true), 120));
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", handleResize);
}
updateLayout(true);

let assemblyStartTime = performance.now();

function triggerRebuild() {
  assemblyStartTime = performance.now();
  if (dotAngle) {
    for (let i = 0; i < dotCount; i++) {
      dotAngle[i] = Math.random() * Math.PI * 2;
      dotDX[i] *= 0.2;
      dotDY[i] *= 0.2;
      dotVX[i] = 0;
      dotVY[i] = 0;
    }
  }
}

dotCanvas.addEventListener("pointermove", (e) => {
  if (touchClearTimer) {
    clearTimeout(touchClearTimer);
    touchClearTimer = null;
  }
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;
  targetTiltY = ((e.clientX / vw) - 0.5) * 2.0;
  targetTiltX = ((e.clientY / vh) - 0.5) * 2.0;
});

dotCanvas.addEventListener("pointerdown", (e) => {
  if (touchClearTimer) {
    clearTimeout(touchClearTimer);
    touchClearTimer = null;
  }
  pointer.down = true;
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  pointer.active = true;

  // Reliable mobile & desktop double-tap / double-click replay detection
  const now = performance.now();
  if (now - lastTapTime < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 36) {
    triggerRebuild();
    lastTapTime = 0;
    return;
  }
  lastTapTime = now;
  lastTapX = e.clientX;
  lastTapY = e.clientY;

  ripples.push({
    x: e.clientX,
    y: e.clientY,
    r: 4,
    maxR: Math.max(vw, vh) * 0.55,
    strength: 1.0
  });
});

function releasePointer(e) {
  pointer.down = false;
  // On touch screens, clear active pointer shortly after finger lifts so dots settle cleanly!
  if (e && e.pointerType && e.pointerType !== "mouse") {
    touchClearTimer = setTimeout(() => {
      pointer.active = false;
      targetTiltX = 0;
      targetTiltY = 0;
    }, 320);
  }
}

window.addEventListener("pointerup", releasePointer);
window.addEventListener("pointercancel", releasePointer);
dotCanvas.addEventListener("pointerleave", () => {
  pointer.active = false;
  targetTiltX = 0;
  targetTiltY = 0;
});

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const shootingStars = [];
let nextShootingStarTime = 5.0;
let lastFrameTime = performance.now();

function render(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  const elapsed = (now - assemblyStartTime) / 1000;
  const timeSec = now * 0.001;

  const idleX = Math.sin(timeSec * 0.45) * 0.12;
  const idleY = Math.cos(timeSec * 0.35) * 0.16;
  tiltX += ((targetTiltX + idleX) - tiltX) * Math.min(1, dt * 4.2);
  tiltY += ((targetTiltY + idleY) - tiltY) * Math.min(1, dt * 4.2);

  const tiltScale = vw < 600 ? 0.55 : 1.0;
  const pxOff = offsetX + tiltY * 6 * tiltScale;
  const pyOff = offsetY - tiltX * 4.5 * tiltScale;
  const cxCenter = pxOff + PORTRAIT.w * 0.5 * portraitScale;
  const cyCenter = pyOff + PORTRAIT.h * 0.46 * portraitScale;

  // ==========================================================================
  // A. RENDER SIMPLE, SMART, RESPONSIVE DARK CONSTELLATION BACKGROUND
  // ==========================================================================
  bgCtx.save();
  bgCtx.scale(dpr, dpr);
  bgCtx.globalCompositeOperation = "source-over";

  bgCtx.fillStyle = "#060913";
  bgCtx.fillRect(0, 0, vw, vh);

  const studioGlow = bgCtx.createRadialGradient(
    cxCenter, cyCenter, 16,
    cxCenter, cyCenter, Math.max(vw, vh) * 0.56
  );
  studioGlow.addColorStop(0.00, "#192644");
  studioGlow.addColorStop(0.45, "#0e1629");
  studioGlow.addColorStop(1.00, "#060913");
  bgCtx.fillStyle = studioGlow;
  bgCtx.fillRect(0, 0, vw, vh);

  // Subtle distant pinpoint stars (fewer on narrow phones so mobile stays airy)
  const starCount = vw < 600 ? 50 : fineStars.length;
  for (let i = 0; i < starCount; i++) {
    const s = fineStars[i];
    const tw = 0.6 + 0.4 * Math.sin(timeSec * 1.1 + s.phase);
    bgCtx.fillStyle = `rgba(205, 220, 255, ${(s.alpha * tw).toFixed(3)})`;
    bgCtx.beginPath();
    bgCtx.arc(s.nx * vw - tiltY * 6 * tiltScale, s.ny * vh + tiltX * 4 * tiltScale, s.size, 0, Math.PI * 2);
    bgCtx.fill();
  }

  // Responsive ambient constellation network
  const activeNodeCount = vw < 600 ? 30 : MAX_AMBIENT_NODES;
  const linkDist = Math.min(140, Math.max(72, Math.min(vw, vh) * 0.16));
  const linkDist2 = linkDist * linkDist;

  for (let i = 0; i < activeNodeCount; i++) {
    const n = ambientNodes[i];
    n.nx += n.vx * dt;
    n.ny += n.vy * dt;
    if (n.nx < 0.01 || n.nx > 0.99) n.vx *= -1;
    if (n.ny < 0.01 || n.ny > 0.99) n.vy *= -1;
    n.sx = n.nx * vw - tiltY * 9 * tiltScale;
    n.sy = n.ny * vh + tiltX * 6 * tiltScale;
  }

  bgCtx.lineWidth = 0.7;
  for (let i = 0; i < activeNodeCount; i++) {
    const a = ambientNodes[i];
    for (let j = i + 1; j < activeNodeCount; j++) {
      const b = ambientNodes[j];
      const dx = b.sx - a.sx;
      const dy = b.sy - a.sy;
      const d2 = dx * dx + dy * dy;
      if (d2 < linkDist2) {
        const op = (1 - Math.sqrt(d2) / linkDist) * 0.13;
        bgCtx.strokeStyle = `rgba(175, 205, 255, ${op.toFixed(3)})`;
        bgCtx.beginPath();
        bgCtx.moveTo(a.sx, a.sy);
        bgCtx.lineTo(b.sx, b.sy);
        bgCtx.stroke();
      }
    }
    if (pointer.active) {
      const pdx = pointer.x - a.sx;
      const pdy = pointer.y - a.sy;
      const pd2 = pdx * pdx + pdy * pdy;
      if (pd2 < linkDist2 * 1.35) {
        const op = (1 - Math.sqrt(pd2) / (linkDist * 1.16)) * 0.17;
        bgCtx.strokeStyle = `rgba(215, 232, 255, ${op.toFixed(3)})`;
        bgCtx.beginPath();
        bgCtx.moveTo(a.sx, a.sy);
        bgCtx.lineTo(pointer.x, pointer.y);
        bgCtx.stroke();
      }
    }
  }

  for (let i = 0; i < activeNodeCount; i++) {
    const n = ambientNodes[i];
    const tw = 0.65 + 0.35 * Math.sin(timeSec * 1.4 + n.phase);
    bgCtx.fillStyle = `rgba(${n.col}, ${(n.alpha * tw).toFixed(3)})`;
    bgCtx.beginPath();
    bgCtx.arc(n.sx, n.sy, n.size, 0, Math.PI * 2);
    bgCtx.fill();
  }

  // Occasional sleek shooting star
  if (timeSec > nextShootingStarTime) {
    nextShootingStarTime = timeSec + 7.5 + Math.random() * 5.0;
    const fromLeft = Math.random() < 0.65;
    const speedScale = Math.max(0.65, vw / 1100);
    shootingStars.push({
      x: fromLeft ? vw * (0.08 + Math.random() * 0.35) : vw * (0.60 + Math.random() * 0.32),
      y: vh * (0.05 + Math.random() * 0.18),
      vx: (fromLeft ? 1 : -1) * 360 * speedScale,
      vy: 135 * speedScale,
      life: 0,
      maxLife: 0.70
    });
  }
  for (let i = shootingStars.length - 1; i >= 0; i--) {
    const st = shootingStars[i];
    st.life += dt;
    if (st.life >= st.maxLife) { shootingStars.splice(i, 1); continue; }
    st.x += st.vx * dt;
    st.y += st.vy * dt;
    const op = Math.sin((st.life / st.maxLife) * Math.PI) * 0.65;
    const tailX = st.x - st.vx * 0.15;
    const tailY = st.y - st.vy * 0.15;
    const shGrad = bgCtx.createLinearGradient(tailX, tailY, st.x, st.y);
    shGrad.addColorStop(0, "rgba(185, 210, 255, 0)");
    shGrad.addColorStop(1, `rgba(240, 248, 255, ${op.toFixed(3)})`);
    bgCtx.strokeStyle = shGrad;
    bgCtx.lineWidth = 1.2;
    bgCtx.beginPath();
    bgCtx.moveTo(tailX, tailY);
    bgCtx.lineTo(st.x, st.y);
    bgCtx.stroke();
  }

  // Gossamer connecting constellation threads during assembly build
  const wireFade = 1.0 - smoothstep(5.0, 7.1, elapsed);
  if (wireFade > 0.01) {
    const spreadScale = Math.max(vw, vh) * 0.60;
    for (let i = 0; i < assemblyNodes.length; i++) {
      const an = assemblyNodes[i];
      const rawT = (elapsed - an.delay) / an.duration;
      an.u = rawT <= 0 ? 0 : (rawT >= 1 ? 1 : 1 - Math.pow(1 - rawT, 2.7));
      const tx = pxOff + an.x * portraitScale;
      const ty = pyOff + an.y * portraitScale;
      if (an.u < 1) {
        const inv = 1 - an.u;
        const ang = an.startAngle + inv * inv * an.spiralDir * 2.1;
        const rad = an.startRadius * spreadScale * inv;
        an.sx = (cxCenter + Math.cos(ang) * rad) * (1 - an.u) + tx * an.u;
        an.sy = (cyCenter + Math.sin(ang) * rad * 0.88) * (1 - an.u) + ty * an.u;
      } else {
        an.sx = tx;
        an.sy = ty;
      }
    }

    const maxD2 = (20 * portraitScale) ** 2;
    bgCtx.strokeStyle = `rgba(225, 236, 255, ${(0.28 * wireFade).toFixed(3)})`;
    bgCtx.lineWidth = Math.max(0.55, 0.7 * (portraitScale / 1.2));
    bgCtx.beginPath();
    for (let i = 0; i < assemblyEdges.length; i++) {
      const e = assemblyEdges[i];
      const na = assemblyNodes[e.a];
      const nb = assemblyNodes[e.b];
      const minU = na.u < nb.u ? na.u : nb.u;
      if (minU < 0.50) continue;
      const dx = nb.sx - na.sx;
      const dy = nb.sy - na.sy;
      if (dx * dx + dy * dy > maxD2) continue;
      bgCtx.moveTo(na.sx, na.sy);
      bgCtx.lineTo(nb.sx, nb.sy);
    }
    bgCtx.stroke();
  }

  bgCtx.restore();

  // ==========================================================================
  // B. UPDATE & RENDER ALL 15,000+ INDIVIDUAL HEXAGONAL MICRO-DOTS (dotStage)
  // ==========================================================================
  for (let r = ripples.length - 1; r >= 0; r--) {
    const rp = ripples[r];
    rp.r += dt * 400;
    rp.strength *= Math.pow(0.26, dt);
    if (rp.r > rp.maxR || rp.strength < 0.02) ripples.splice(r, 1);
  }

  if (dotCount > 0 && posSizeData) {
    const spreadScale = Math.max(vw, vh) * 0.60;
    const lensR = Math.max(42, Math.min(68, vw * 0.07));
    const lensR2 = lensR * lensR;
    const hasPointer = pointer.active && elapsed > 4.6;
    const hasRipples = ripples.length > 0;
    const damping = Math.pow(0.015, dt);

    for (let i = 0; i < dotCount; i++) {
      const rawT = (elapsed - dotDelay[i]) / dotDur[i];
      const tx = pxOff + dotHomeX[i];
      const ty = pyOff + dotHomeY[i];

      let curX = tx;
      let curY = ty;
      let radScale = 1.0;

      if (rawT <= 0) {
        const ang = dotAngle[i] + timeSec * 0.12;
        const rad = dotSpread[i] * spreadScale;
        curX = cxCenter + Math.cos(ang) * rad;
        curY = cyCenter + Math.sin(ang) * rad * 0.88;
        radScale = 0.55;
      } else if (rawT < 1) {
        const u = 1 - Math.pow(1 - rawT, 2.7);
        const inv = 1 - u;
        const ang = dotAngle[i] + inv * inv * dotSpiral[i] * 2.0 + timeSec * 0.12 * inv;
        const rad = dotSpread[i] * spreadScale * inv;
        const ox = cxCenter + Math.cos(ang) * rad;
        const oy = cyCenter + Math.sin(ang) * rad * 0.88;
        curX = ox + (tx - ox) * u;
        curY = oy + (ty - oy) * u;
        radScale = 0.55 + 0.45 * u;
      }

      let dx = dotDX[i];
      let dy = dotDY[i];
      let vx = dotVX[i];
      let vy = dotVY[i];

      if (hasPointer) {
        const pdx = (curX + dx) - pointer.x;
        const pdy = (curY + dy) - pointer.y;
        const d2 = pdx * pdx + pdy * pdy;
        if (d2 < lensR2) {
          const d = Math.sqrt(d2) || 1;
          const fall = 1 - d / lensR;
          const push = fall * fall * (pointer.down ? 220 : 88) * dt;
          vx += (pdx / d) * push;
          vy += (pdy / d) * push;
          radScale += fall * 0.22;
        }
      }

      if (hasRipples) {
        for (let r = 0; r < ripples.length; r++) {
          const rp = ripples[r];
          const rdx = (curX + dx) - rp.x;
          const rdy = (curY + dy) - rp.y;
          const dist = Math.hypot(rdx, rdy);
          const band = Math.abs(dist - rp.r);
          if (band < 28 && dist > 1) {
            const wv = (1 - band / 28) * rp.strength;
            vx += (rdx / dist) * wv * 36 * dt;
            vy += (rdy / dist) * wv * 36 * dt;
            radScale += wv * 0.22;
          }
        }
      }

      if (dx !== 0 || dy !== 0 || vx !== 0 || vy !== 0) {
        vx += (-dx * 22.0) * dt;
        vy += (-dy * 22.0) * dt;
        vx *= damping;
        vy *= damping;
        dx += vx * dt * 12;
        dy += vy * dt * 12;
        if (Math.abs(dx) < 0.02 && Math.abs(dy) < 0.02 && Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02) {
          dx = 0; dy = 0; vx = 0; vy = 0;
        }
        dotDX[i] = dx;
        dotDY[i] = dy;
        dotVX[i] = vx;
        dotVY[i] = vy;
      }

      const p3 = i * 3;
      posSizeData[p3] = (curX + dx) * dpr;
      posSizeData[p3 + 1] = (curY + dy) * dpr;
      posSizeData[p3 + 2] = dotRad[i] * radScale * 2.0 * dpr;
    }

    if (gl && glProgram) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(glProgram);
      gl.uniform2f(uResLoc, dotCanvas.width, dotCanvas.height);

      const aPosLoc = gl.getAttribLocation(glProgram, "aPosSize");
      gl.bindBuffer(gl.ARRAY_BUFFER, posSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, posSizeData, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aPosLoc);
      gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, dotCount);
    } else if (fallbackCtx) {
      fallbackCtx.clearRect(0, 0, dotCanvas.width, dotCanvas.height);
      for (let i = 0; i < dotCount; i++) {
        const p3 = i * 3;
        const c4 = i * 4;
        const rPx = posSizeData[p3 + 2] * 0.5;
        fallbackCtx.fillStyle = `rgba(${(colorData[c4]*255)|0}, ${(colorData[c4+1]*255)|0}, ${(colorData[c4+2]*255)|0}, ${colorData[c4+3].toFixed(2)})`;
        fallbackCtx.beginPath();
        fallbackCtx.arc(posSizeData[p3], posSizeData[p3 + 1], rPx, 0, Math.PI * 2);
        fallbackCtx.fill();
      }
    }
  }

  requestAnimationFrame(render);
}

requestAnimationFrame(render);
