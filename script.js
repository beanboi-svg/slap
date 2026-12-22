const slapTarget = document.getElementById("slapTarget");
const pullFingerBtn = document.getElementById("pullFingerBtn");
const idleImg = document.getElementById("idleImg");
const slappedImg = document.getElementById("slappedImg");
const fartImg = document.getElementById("fartImg");
const countdownEl = document.getElementById("countdown");

// Christmas evening at midnight (end of Dec 25, 2026 MST / -07:00)
const TAKEDOWN_TIME = new Date("2026-12-26T00:00:00-07:00").getTime();

function updateCountdown() {
  const diff = TAKEDOWN_TIME - Date.now();
  if (diff <= 0) {
    countdownEl.textContent = "Time's up";
    return;
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  parts.push(`${minutes}m`);
  parts.push(`${seconds}s`);

  countdownEl.textContent = `You have ${parts.join(" ")} to experience this`;
}

updateCountdown();
setInterval(updateCountdown, 1000);

let resetTimer = null;
let holdInterval = null;
let audioCtx = null;
let slapBuffer = null;
let fartBuffer = null;
let isLocked = false;

async function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    try {
      await audioCtx.resume();
    } catch {
      // Ignore resume errors before gesture completes
    }
  }
  if (audioCtx) {
    if (!slapBuffer) {
      try {
        const response = await fetch("assets/audio/slap.wav");
        const arrayBuffer = await response.arrayBuffer();
        slapBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      } catch {
        // Fallback handled below
      }
    }
    if (!fartBuffer) {
      try {
        const response = await fetch("assets/audio/fart.mp3");
        const arrayBuffer = await response.arrayBuffer();
        fartBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      } catch {
        // Fallback handled below
      }
    }
  }
}

function playSlapSound() {
  if (audioCtx && slapBuffer) {
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const source = audioCtx.createBufferSource();
    source.buffer = slapBuffer;
    source.connect(audioCtx.destination);
    source.start(0);
    return;
  }

  // Fallback to HTMLAudioElement if Web Audio isn't ready yet
  const audio = new Audio("assets/audio/slap.wav");
  audio.play().catch(() => {});
}

function resetToIdle() {
  clearTimeout(resetTimer);
  isLocked = false;
  slappedImg.classList.add("hidden");
  fartImg.classList.add("hidden");
  idleImg.classList.remove("hidden");
  slapTarget.classList.remove("is-slapped", "is-farting");
}

function triggerFart() {
  isLocked = true;
  clearTimeout(resetTimer);
  resetTimer = setTimeout(resetToIdle, 5000);

  idleImg.classList.add("hidden");
  slappedImg.classList.add("hidden");
  fartImg.classList.remove("hidden");
  slapTarget.classList.remove("is-slapped");
  slapTarget.classList.add("is-farting");

  if (audioCtx && fartBuffer) {
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const source = audioCtx.createBufferSource();
    source.buffer = fartBuffer;
    const gainNode = audioCtx.createGain();
    gainNode.gain.value = 2.5;
    source.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    source.onended = resetToIdle;
    source.start(0);
    return;
  }

  const audio = new Audio("assets/audio/fart.mp3");
  audio.addEventListener("ended", resetToIdle, { once: true });
  audio.addEventListener("error", resetToIdle, { once: true });
  audio.play().catch(resetToIdle);
}

function triggerSlap() {
  if (isLocked) return;

  playSlapSound();

  idleImg.classList.add("hidden");
  fartImg.classList.add("hidden");
  slappedImg.classList.remove("hidden");

  // Restart recoil animation cleanly on rapid taps
  slapTarget.classList.remove("is-slapped");
  void slapTarget.offsetWidth;
  slapTarget.classList.add("is-slapped");

  clearTimeout(resetTimer);
  resetTimer = setTimeout(resetToIdle, 450);
}

function stopHoldSlap() {
  if (holdInterval) {
    clearInterval(holdInterval);
    holdInterval = null;
  }
}

slapTarget.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  initAudio();
  triggerSlap();
  stopHoldSlap();
  holdInterval = setInterval(triggerSlap, 90);
});

slapTarget.addEventListener("pointerup", stopHoldSlap);
slapTarget.addEventListener("pointercancel", stopHoldSlap);
slapTarget.addEventListener("pointerleave", stopHoldSlap);
window.addEventListener("pointerup", stopHoldSlap);
window.addEventListener("blur", stopHoldSlap);

pullFingerBtn.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  initAudio();
  if (!isLocked) {
    triggerFart();
  }
});

pullFingerBtn.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    initAudio();
    if (!isLocked) {
      triggerFart();
    }
  }
});

slapTarget.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    initAudio();
    triggerSlap();
  }
});
