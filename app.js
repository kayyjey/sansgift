(() => {
  "use strict";

  const ADMIN_PASSCODE = "2026admin";
  const STORAGE_KEY = "birthday_console_config_v4";
  const GH_STORAGE_KEY = "birthday_gh_publish_v1";

  const DEFAULT_CONFIG = {
    updatedAt: 0,
    guestPasscode: "test",
    gateEyebrow: "ARCHIVE // 2026",
    gateTitle: "Private Session",
    gateSubtitle: "Enter your passcode to continue.",
    gatePlaceholder: "Passcode",
    gateButtonText: "Enter",
    recipientName: "Birthday VIP",
    senderName: "Your Bestie",
    durationLabel: "3 Months",
    vaultNote: "A year of uninterrupted sound, waiting for you.",
    spotifyCode: "Message me once confirmed and I'll activate Spotify Premium.",
    tracks: [
      {
        title: "Press Play on 2026",
        note: "Welcome to your private listening session. No noise, no ads — just pure sound for the year ahead."
      },
      {
        title: "Main Character Energy",
        note: "Another year of late-night drives, quiet moments, and the playlists that carried every memory."
      },
      {
        title: "Midnight Frequencies",
        note: "Music hits different when there are zero interruptions. Offline trips, lossless clarity, all yours."
      },
      {
        title: "Your Gift Awaits",
        note: "Ad-free music, unlimited skips, and offline listening — ready whenever you are. Happy Birthday."
      }
    ]
  };

  // ==================== STATE ====================
  let config = loadConfig();
  let activeIndex = 0;
  let isAdmin = false;
  let editMode = false;
  let soundEnabled = true;
  let audioCtx = null;
  let masterBus = null;

  // ==================== DOM ====================
  const screens = {
    gate: document.getElementById("gate-screen"),
    console: document.getElementById("console-screen")
  };

  const gateForm = document.getElementById("gate-form");
  const gateEyebrow = document.getElementById("gate-eyebrow");
  const gateTitle = document.getElementById("gate-title");
  const gateSubtitle = document.getElementById("gate-subtitle");
  const gatePasscodeLive = document.getElementById("gate-passcode-live");
  const passcodeInput = document.getElementById("passcode-input");
  const gatePlaceholderEditor = document.getElementById("gate-placeholder-editor");
  const gatePlaceholderInput = document.getElementById("gate-placeholder-input");
  const gateSubmitBtn = document.getElementById("gate-submit-btn");
  const gateBtnEditor = document.getElementById("gate-btn-editor");
  const gateBtnInput = document.getElementById("gate-btn-input");
  const togglePassVisBtn = document.getElementById("toggle-pass-vis");
  const gateError = document.getElementById("gate-error");

  const adminBarWrap = document.getElementById("admin-bar-wrap");
  const adminNavBtns = document.querySelectorAll(".admin-nav-btn");
  const adminStatus = document.getElementById("admin-status");
  const toggleSettingsBtn = document.getElementById("toggle-settings-btn");
  const adminSettingsDrawer = document.getElementById("admin-settings-drawer");
  const togglePreviewBtn = document.getElementById("toggle-preview-btn");
  const copyShareLinkBtn = document.getElementById("copy-share-link-btn");
  const downloadConfigBtn = document.getElementById("download-config-btn");
  const publishGithubBtn = document.getElementById("publish-github-btn");
  const adminLockBtn = document.getElementById("admin-lock-btn");
  const resetDefaultsBtn = document.getElementById("reset-defaults-btn");
  const drawerError = document.getElementById("drawer-error");

  const cfgPasscode = document.getElementById("cfg-passcode");
  const cfgRecipient = document.getElementById("cfg-recipient");
  const cfgSender = document.getElementById("cfg-sender");
  const cfgDuration = document.getElementById("cfg-duration");
  const ghRepoInput = document.getElementById("gh-repo");
  const ghBranchInput = document.getElementById("gh-branch");
  const ghTokenInput = document.getElementById("gh-token");

  const tvRecipientBadge = document.getElementById("tv-recipient-badge");
  const senderTag = document.getElementById("sender-tag");
  const views = {
    lounge: document.getElementById("view-lounge"),
    vault: document.getElementById("view-vault")
  };

  const trackBadge = document.getElementById("track-badge");
  const trackTitle = document.getElementById("track-title");
  const chapterBody = document.getElementById("chapter-body");
  const chapterDots = document.getElementById("chapter-dots");
  const chapterStage = document.getElementById("chapter-stage");
  const adminScreenControls = document.getElementById("admin-screen-controls");
  const addScreenBtn = document.getElementById("add-screen-btn");
  const deleteScreenBtn = document.getElementById("delete-screen-btn");

  const vaultIntro = document.getElementById("vault-intro");
  const choiceArena = document.getElementById("choice-arena");
  const spotifyGiftCard = document.getElementById("spotify-gift-card");
  const backToNotesBtn = document.getElementById("back-to-notes-btn");
  const acceptPrompt = document.getElementById("accept-prompt");
  const ticketReveal = document.getElementById("ticket-reveal");
  const vaultSubtitle = document.getElementById("vault-subtitle");
  const spotifyDurationPill = document.getElementById("spotify-duration-pill");
  const ticketServiceName = document.getElementById("ticket-service-name");
  const ticketPersonalNote = document.getElementById("ticket-personal-note");
  const ticketCodeValue = document.getElementById("ticket-code-value");
  const stubRecipient = document.getElementById("stub-recipient");
  const stubSender = document.getElementById("stub-sender");

  // ==================== CONFIG & SHARING ====================
  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  function encodeConfigBase64(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeConfigBase64(str) {
    const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const json = new TextDecoder().decode(bytes);
    return JSON.parse(json);
  }

  function sanitizeTracks(tracks) {
    if (!Array.isArray(tracks) || tracks.length === 0) {
      return cloneDefaults().tracks;
    }
    return tracks.map((t, i) => ({
      title: typeof t?.title === "string" ? t.title : `Screen ${String(i + 1).padStart(2, "0")}`,
      note: typeof t?.note === "string" ? t.note : ""
    }));
  }

  function mergeWithDefaults(partial) {
    const base = cloneDefaults();
    if (!partial || typeof partial !== "object") return base;
    return {
      ...base,
      ...partial,
      tracks: sanitizeTracks(partial.tracks)
    };
  }

  function loadConfig() {
    if (window.location.hash.startsWith("#cfg=")) {
      try {
        const parsed = decodeConfigBase64(window.location.hash.slice(5));
        const merged = mergeWithDefaults(parsed);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        return merged;
      } catch {
        // Ignore malformed link
      }
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return mergeWithDefaults(JSON.parse(raw));
    } catch {
      // Ignore storage errors
    }

    return cloneDefaults();
  }

  function persistConfig(statusMsg = "Saved locally.") {
    config.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    if (isAdmin && adminStatus) {
      adminStatus.textContent = statusMsg;
    }
  }

  async function syncRemoteConfigJson() {
    if (window.location.hash.startsWith("#cfg=")) return;
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch(`config.json?t=${Date.now()}`, { cache: "no-store" });
      if (!res.ok) return;
      const remote = mergeWithDefaults(await res.json());
      const localUpdated = Number(config.updatedAt || 0);
      const remoteUpdated = Number(remote.updatedAt || 0);
      if (remoteUpdated > localUpdated) {
        config = remote;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
        applyGateText();
      }
    } catch {
      // Offline or no config.json yet
    }
  }

  const configReadyPromise = syncRemoteConfigJson();

  function inferGithubRepoFromHost() {
    const host = window.location.hostname || "";
    if (!host.endsWith(".github.io")) return "";
    const owner = host.replace(".github.io", "");
    const parts = (window.location.pathname || "/").split("/").filter(Boolean);
    const repo = parts[0] || `${owner}.github.io`;
    return `${owner}/${repo}`;
  }

  function loadGithubCreds() {
    try {
      const raw = localStorage.getItem(GH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          repo: parsed.repo || inferGithubRepoFromHost(),
          branch: parsed.branch || "main",
          token: parsed.token || ""
        };
      }
    } catch {
      // Ignore
    }
    return { repo: inferGithubRepoFromHost(), branch: "main", token: "" };
  }

  function saveGithubCreds() {
    localStorage.setItem(
      GH_STORAGE_KEY,
      JSON.stringify({
        repo: ghRepoInput.value.trim(),
        branch: ghBranchInput.value.trim() || "main",
        token: ghTokenInput.value.trim()
      })
    );
  }

  // ==================== STUDIO ANALOG AUDIO ENGINE ====================
  function ensureAudio() {
    if (!soundEnabled) return null;
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    if (!masterBus) {
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3;

      const warmShelf = audioCtx.createBiquadFilter();
      warmShelf.type = "lowpass";
      warmShelf.frequency.value = 2400;
      warmShelf.Q.value = 0.5;

      const delayL = audioCtx.createDelay(0.5);
      delayL.delayTime.value = 0.14;
      const delayR = audioCtx.createDelay(0.5);
      delayR.delayTime.value = 0.21;
      const fbL = audioCtx.createGain();
      fbL.gain.value = 0.26;
      const fbR = audioCtx.createGain();
      fbR.gain.value = 0.22;
      const wetGain = audioCtx.createGain();
      wetGain.gain.value = 0.32;

      warmShelf.connect(comp);
      warmShelf.connect(delayL);
      warmShelf.connect(delayR);
      delayL.connect(fbL);
      fbL.connect(delayR);
      delayR.connect(fbR);
      fbR.connect(delayL);
      delayL.connect(wetGain);
      delayR.connect(wetGain);
      wetGain.connect(comp);
      comp.connect(audioCtx.destination);

      masterBus = warmShelf;
    }
    return audioCtx;
  }

  function unlockIosAudio() {
    const ctx = ensureAudio();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  }
  window.addEventListener("touchstart", unlockIosAudio, { passive: true, once: true });
  window.addEventListener("pointerdown", unlockIosAudio, { passive: true, once: true });

  function playWarmVoice(freq, startOffset, duration, peakGain = 0.04, cutoff = 900) {
    const ctx = ensureAudio();
    if (!ctx || !masterBus) return;
    const t0 = ctx.currentTime + startOffset;

    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = "triangle";
    oscB.type = "sine";
    oscA.frequency.setValueAtTime(freq, t0);
    oscB.frequency.setValueAtTime(freq * 1.0035, t0);

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff * 0.65, t0);
    filter.frequency.exponentialRampToValueAtTime(cutoff, t0 + 0.08);
    filter.frequency.exponentialRampToValueAtTime(cutoff * 0.45, t0 + duration);

    const amp = audioCtx.createGain();
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(peakGain, t0 + 0.06);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(amp);
    amp.connect(masterBus);

    oscA.start(t0);
    oscB.start(t0);
    oscA.stop(t0 + duration + 0.05);
    oscB.stop(t0 + duration + 0.05);
  }

  function playBootSound() {
    playWarmVoice(73.42, 0.0, 1.35, 0.048, 520);
    playWarmVoice(174.61, 0.03, 1.25, 0.036, 920);
    playWarmVoice(220.0, 0.07, 1.2, 0.034, 980);
    playWarmVoice(261.63, 0.11, 1.15, 0.032, 1080);
    playWarmVoice(329.63, 0.16, 1.25, 0.028, 1200);
  }

  function playClickSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(50, now + 0.026);
    oscGain.gain.setValueAtTime(0.06, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  function playErrorSound() {
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(112, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.13);
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playCelebrateSound() {
    playWarmVoice(130.81, 0.0, 1.6, 0.048, 680);
    playWarmVoice(196.0, 0.04, 1.5, 0.038, 1050);
    playWarmVoice(246.94, 0.08, 1.45, 0.034, 1180);
    playWarmVoice(293.66, 0.12, 1.45, 0.032, 1300);
    playWarmVoice(329.63, 0.17, 1.5, 0.03, 1450);
  }

  function updateSoundButtons() {
    document.querySelectorAll("#sound-toggle-gate, #sound-toggle-tv").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(soundEnabled));
      btn.textContent = soundEnabled ? "Audio: On" : "Audio: Off";
    });
  }

  document.querySelectorAll("#sound-toggle-gate, #sound-toggle-tv").forEach((btn) => {
    btn.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      updateSoundButtons();
      if (soundEnabled) playClickSound();
    });
  });

  // ==================== SCREEN ROUTING ====================
  function showScreen(name) {
    Object.values(screens).forEach((el) => el.classList.remove("active"));
    screens[name].classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
    requestAnimationFrame(resizeAllInlineFields);
  }

  function applyGateText() {
    gateEyebrow.value = config.gateEyebrow;
    gateTitle.value = config.gateTitle;
    gateSubtitle.value = config.gateSubtitle;
    passcodeInput.placeholder = config.gatePlaceholder || "Passcode";
    gatePlaceholderInput.value = config.gatePlaceholder || "Passcode";
    gateSubmitBtn.textContent = config.gateButtonText || "Enter";
    gateBtnInput.value = config.gateButtonText || "Enter";
    requestAnimationFrame(resizeAllInlineFields);
  }

  // ==================== GATE / AUTH ====================
  togglePassVisBtn.addEventListener("click", () => {
    passcodeInput.type = passcodeInput.type === "password" ? "text" : "password";
    passcodeInput.focus();
  });

  gateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isAdmin && editMode) return;
    await configReadyPromise;
    const entered = passcodeInput.value.trim();
    gateError.textContent = "";

    if (entered === ADMIN_PASSCODE) {
      passcodeInput.blur();
      playBootSound();
      passcodeInput.value = "";
      openConsole({ admin: true });
      return;
    }

    if (entered === config.guestPasscode) {
      passcodeInput.blur();
      playBootSound();
      passcodeInput.value = "";
      if (isAdmin) {
        // If previewing login page as admin, keep admin bar and open screens
        switchAdminTarget("lounge");
      } else {
        openConsole({ admin: false });
      }
      return;
    }

    playErrorSound();
    gateError.textContent = "Incorrect passcode.";
    gateForm.classList.remove("shake");
    void gateForm.offsetWidth;
    gateForm.classList.add("shake");
    passcodeInput.select();
  });

  // ==================== CONSOLE & DIRECT INLINE ADMIN ====================
  function autoResize(el) {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }

  function resizeAllInlineFields() {
    [
      gateEyebrow,
      gateTitle,
      gateSubtitle,
      trackTitle,
      chapterBody,
      vaultSubtitle,
      ticketCodeValue
    ].forEach(autoResize);
  }
  window.addEventListener("resize", resizeAllInlineFields);

  function syncMetaLabels() {
    tvRecipientBadge.textContent = `For ${config.recipientName}`;
    senderTag.textContent = `BY ${config.senderName.toUpperCase()}`;
    spotifyDurationPill.textContent = config.durationLabel;
    stubRecipient.textContent = config.recipientName;
    stubSender.textContent = config.senderName;
    ticketServiceName.textContent = `Spotify Premium — ${config.durationLabel}`;
    ticketPersonalNote.textContent = `Happy Birthday, ${config.recipientName}. Your Spotify Premium pass is ready.`;
  }

  function updateAdminNavActive(target) {
    adminNavBtns.forEach((btn) => {
      btn.classList.toggle("is-on", btn.dataset.target === target);
    });
  }

  function switchAdminTarget(target) {
    updateAdminNavActive(target);
    if (target === "gate") {
      applyGateText();
      showScreen("gate");
    } else if (target === "lounge") {
      showScreen("console");
      switchConsoleView("lounge");
    } else if (target === "vault") {
      showScreen("console");
      switchConsoleView("vault");
    }
  }

  function syncEditModeUI() {
    const canEdit = isAdmin && editMode;
    document.body.classList.toggle("has-admin-bar", isAdmin);
    document.body.classList.toggle("is-editing", canEdit);
    adminBarWrap.classList.toggle("hidden", !isAdmin);
    adminScreenControls.classList.toggle("hidden", !canEdit);

    // Toggle between live login controls & inline placeholder/button editors
    gatePasscodeLive.classList.toggle("hidden", canEdit);
    gateSubmitBtn.classList.toggle("hidden", canEdit);
    gatePlaceholderEditor.classList.toggle("hidden", !canEdit);
    gateBtnEditor.classList.toggle("hidden", !canEdit);

    [
      gateEyebrow,
      gateTitle,
      gateSubtitle,
      trackTitle,
      chapterBody,
      vaultSubtitle,
      ticketCodeValue
    ].forEach((field) => {
      field.readOnly = !canEdit;
      field.tabIndex = canEdit ? 0 : -1;
    });

    if (isAdmin) {
      togglePreviewBtn.textContent = editMode ? "Guest Preview" : "Back to Edit";
      togglePreviewBtn.classList.toggle("is-on", !editMode);
      adminStatus.textContent = editMode
        ? "Tap any text below to edit directly"
        : "Previewing as guest (read-only)";
    }

    resizeAllInlineFields();
  }

  function openConsole({ admin }) {
    isAdmin = admin;
    editMode = admin;

    adminSettingsDrawer.classList.add("hidden");
    drawerError.textContent = "";
    cfgPasscode.value = config.guestPasscode;
    cfgRecipient.value = config.recipientName;
    cfgSender.value = config.senderName;
    cfgDuration.value = config.durationLabel;

    const gh = loadGithubCreds();
    ghRepoInput.value = gh.repo;
    ghBranchInput.value = gh.branch;
    ghTokenInput.value = gh.token;

    vaultSubtitle.value = config.vaultNote;
    ticketCodeValue.value = config.spotifyCode;

    applyGateText();
    syncMetaLabels();
    resetVaultView();
    switchConsoleView("lounge");
    selectChapter(0, false);
    updateAdminNavActive("lounge");
    syncEditModeUI();
    showScreen("console");

    requestAnimationFrame(resizeAllInlineFields);
  }

  function lockToGate() {
    playClickSound();
    isAdmin = false;
    editMode = false;
    gateError.textContent = "";
    passcodeInput.value = "";
    applyGateText();
    syncEditModeUI();
    showScreen("gate");
    setTimeout(() => passcodeInput.focus(), 80);
  }

  function switchConsoleView(viewName) {
    Object.entries(views).forEach(([key, el]) => {
      el.classList.toggle("active", key === viewName);
    });
    if (isAdmin) updateAdminNavActive(viewName);
    requestAnimationFrame(resizeAllInlineFields);
  }

  function selectChapter(idx, withSound = true) {
    const total = config.tracks.length;
    activeIndex = ((idx % total) + total) % total;
    const item = config.tracks[activeIndex];
    if (withSound) playClickSound();

    const padIdx = String(activeIndex + 1).padStart(2, "0");
    const padTotal = String(total).padStart(2, "0");
    trackBadge.textContent = `${padIdx} / ${padTotal}`;
    trackTitle.value = item.title;
    chapterBody.value = item.note;

    chapterDots.innerHTML = "";
    config.tracks.forEach((_, i) => {
      const dot = document.createElement("span");
      dot.className = `chapter-dot ${i === activeIndex ? "active" : ""}`;
      chapterDots.appendChild(dot);
    });

    deleteScreenBtn.disabled = total <= 1;
    requestAnimationFrame(() => {
      autoResize(trackTitle);
      autoResize(chapterBody);
    });
  }

  // ==================== DIRECT INLINE EDITING HANDLERS ====================
  gateEyebrow.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.gateEyebrow = gateEyebrow.value;
    autoResize(gateEyebrow);
    persistConfig("Saved login label.");
  });

  gateTitle.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.gateTitle = gateTitle.value;
    autoResize(gateTitle);
    persistConfig("Saved login title.");
  });

  gateSubtitle.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.gateSubtitle = gateSubtitle.value;
    autoResize(gateSubtitle);
    persistConfig("Saved login subtitle.");
  });

  gatePlaceholderInput.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.gatePlaceholder = gatePlaceholderInput.value || "Passcode";
    passcodeInput.placeholder = config.gatePlaceholder;
    persistConfig("Saved input placeholder.");
  });

  gateBtnInput.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.gateButtonText = gateBtnInput.value || "Enter";
    gateSubmitBtn.textContent = config.gateButtonText;
    persistConfig("Saved button text.");
  });

  trackTitle.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.tracks[activeIndex].title = trackTitle.value;
    autoResize(trackTitle);
    persistConfig("Saved title.");
  });

  chapterBody.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.tracks[activeIndex].note = chapterBody.value;
    autoResize(chapterBody);
    persistConfig("Saved note.");
  });

  vaultSubtitle.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.vaultNote = vaultSubtitle.value;
    autoResize(vaultSubtitle);
    persistConfig("Saved subtitle.");
  });

  ticketCodeValue.addEventListener("input", () => {
    if (!isAdmin || !editMode) return;
    config.spotifyCode = ticketCodeValue.value;
    autoResize(ticketCodeValue);
    persistConfig("Saved activation note.");
  });

  addScreenBtn.addEventListener("click", () => {
    if (!isAdmin || !editMode) return;
    playClickSound();
    const nextNum = String(config.tracks.length + 1).padStart(2, "0");
    const insertAt = activeIndex + 1;
    config.tracks.splice(insertAt, 0, {
      title: `Chapter ${nextNum}`,
      note: "Tap here to write your message for this screen."
    });
    persistConfig(`Added screen ${nextNum}.`);
    selectChapter(insertAt, false);
    trackTitle.focus();
    trackTitle.select();
  });

  deleteScreenBtn.addEventListener("click", () => {
    if (!isAdmin || !editMode || config.tracks.length <= 1) return;
    playClickSound();
    config.tracks.splice(activeIndex, 1);
    const nextIdx = Math.min(activeIndex, config.tracks.length - 1);
    persistConfig("Screen deleted.");
    selectChapter(nextIdx, false);
  });

  // Admin Bar Controls
  adminNavBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      playClickSound();
      switchAdminTarget(btn.dataset.target);
    });
  });

  adminLockBtn.addEventListener("click", lockToGate);

  toggleSettingsBtn.addEventListener("click", () => {
    playClickSound();
    adminSettingsDrawer.classList.toggle("hidden");
  });

  togglePreviewBtn.addEventListener("click", () => {
    playClickSound();
    editMode = !editMode;
    syncEditModeUI();
  });

  cfgPasscode.addEventListener("input", () => {
    const val = cfgPasscode.value.trim();
    drawerError.textContent = "";
    if (!val) {
      drawerError.textContent = "Passcode cannot be empty.";
      return;
    }
    if (val === ADMIN_PASSCODE) {
      drawerError.textContent = `Cannot use "${ADMIN_PASSCODE}".`;
      return;
    }
    config.guestPasscode = val;
    persistConfig(`Guest passcode: "${val}".`);
  });

  cfgRecipient.addEventListener("input", () => {
    config.recipientName = cfgRecipient.value.trim() || "Birthday VIP";
    syncMetaLabels();
    persistConfig("Saved recipient.");
  });

  cfgSender.addEventListener("input", () => {
    config.senderName = cfgSender.value.trim() || "Your Friend";
    syncMetaLabels();
    persistConfig("Saved sender.");
  });

  cfgDuration.addEventListener("input", () => {
    config.durationLabel = cfgDuration.value.trim() || "Premium";
    syncMetaLabels();
    persistConfig("Saved duration.");
  });

  [ghRepoInput, ghBranchInput, ghTokenInput].forEach((el) => {
    el.addEventListener("input", () => {
      drawerError.textContent = "";
      saveGithubCreds();
    });
  });

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }

  downloadConfigBtn.addEventListener("click", () => {
    playClickSound();
    config.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    const json = JSON.stringify(config, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "config.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    adminStatus.textContent = "Downloaded config.json — upload it to GitHub to apply globally.";
  });

  publishGithubBtn.addEventListener("click", async () => {
    saveGithubCreds();
    const repo = ghRepoInput.value.trim();
    const branch = ghBranchInput.value.trim() || "main";
    const token = ghTokenInput.value.trim();

    if (!repo || !token) {
      adminSettingsDrawer.classList.remove("hidden");
      drawerError.textContent = "Enter your GitHub repo & token to publish, or use Export JSON.";
      if (!repo) ghRepoInput.focus();
      else ghTokenInput.focus();
      return;
    }

    playClickSound();
    publishGithubBtn.disabled = true;
    adminStatus.textContent = "Publishing config.json to GitHub...";
    drawerError.textContent = "";

    try {
      config.updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
      const contentB64 = utf8ToBase64(JSON.stringify(config, null, 2) + "\n");
      const apiUrl = `https://api.github.com/repos/${repo}/contents/config.json`;

      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json"
      };

      let sha = null;
      const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
      } else if (getRes.status !== 404) {
        const errData = await getRes.json().catch(() => ({}));
        throw new Error(errData.message || `GitHub error (${getRes.status})`);
      }

      const body = {
        message: "Update birthday session config",
        content: contentB64,
        branch
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify(body)
      });

      if (!putRes.ok) {
        const errData = await putRes.json().catch(() => ({}));
        throw new Error(errData.message || `Publish failed (${putRes.status})`);
      }

      playCelebrateSound();
      adminStatus.textContent = "Published globally! GitHub Pages will update in ~30s.";
    } catch (err) {
      playErrorSound();
      adminStatus.textContent = `Publish failed: ${err.message}`;
    } finally {
      publishGithubBtn.disabled = false;
    }
  });

  copyShareLinkBtn.addEventListener("click", async () => {
    const encoded = encodeConfigBase64(config);
    const baseUrl = window.location.href.split("#")[0];
    const shareUrl = `${baseUrl}#cfg=${encoded}`;

    const copied = await copyTextReliable(shareUrl);
    if (copied) {
      playClickSound();
      adminStatus.textContent = "Shareable link copied.";
    } else {
      window.location.hash = `cfg=${encoded}`;
      adminStatus.textContent = "URL updated — copy from browser bar.";
    }
  });

  resetDefaultsBtn.addEventListener("click", () => {
    config = cloneDefaults();
    if (window.location.hash.startsWith("#cfg=")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    openConsole({ admin: true });
    adminStatus.textContent = 'Reset to defaults (passcode: "test").';
  });

  // ==================== NAVIGATION & SWIPES ====================
  document.getElementById("prev-track-btn").addEventListener("click", () => {
    selectChapter(activeIndex - 1, true);
  });

  document.getElementById("next-track-btn").addEventListener("click", () => {
    selectChapter(activeIndex + 1, true);
  });

  document.getElementById("go-to-vault-btn").addEventListener("click", () => {
    playClickSound();
    switchConsoleView("vault");
  });

  backToNotesBtn.addEventListener("click", () => {
    playClickSound();
    switchConsoleView("lounge");
  });

  document.getElementById("lock-console-btn").addEventListener("click", lockToGate);

  // Keyboard navigation (skipped while typing in an input/textarea)
  document.addEventListener("keydown", (e) => {
    if (!screens.console.classList.contains("active")) return;
    if (!views.lounge.classList.contains("active")) return;
    if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
      return;
    }
    if (e.key === "ArrowRight") {
      e.preventDefault();
      selectChapter(activeIndex + 1, true);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      selectChapter(activeIndex - 1, true);
    }
  });

  if (chapterStage) {
    let startX = 0;
    let startY = 0;
    chapterStage.addEventListener(
      "touchstart",
      (e) => {
        if (e.changedTouches.length !== 1) return;
        startX = e.changedTouches[0].clientX;
        startY = e.changedTouches[0].clientY;
      },
      { passive: true }
    );
    chapterStage.addEventListener(
      "touchend",
      (e) => {
        if (e.changedTouches.length !== 1) return;
        if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
          return;
        }
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          selectChapter(dx < 0 ? activeIndex + 1 : activeIndex - 1, true);
        }
      },
      { passive: true }
    );
  }

  // ==================== SPOTIFY GIFT -> YES / YES -> PASS ====================
  function resetVaultView() {
    vaultIntro.classList.remove("hidden");
    choiceArena.classList.remove("hidden");
    backToNotesBtn.classList.remove("hidden");
    acceptPrompt.classList.add("hidden");
    ticketReveal.classList.add("hidden");
    requestAnimationFrame(() => autoResize(vaultSubtitle));
  }

  function openAcceptStep() {
    playClickSound();
    vaultIntro.classList.add("hidden");
    choiceArena.classList.add("hidden");
    backToNotesBtn.classList.add("hidden");
    ticketReveal.classList.add("hidden");
    acceptPrompt.classList.remove("hidden");
  }

  function confirmGiftAcceptance() {
    playCelebrateSound();
    syncMetaLabels();
    acceptPrompt.classList.add("hidden");
    ticketReveal.classList.remove("hidden");
    requestAnimationFrame(() => autoResize(ticketCodeValue));
  }

  spotifyGiftCard.addEventListener("click", openAcceptStep);
  spotifyGiftCard.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openAcceptStep();
    }
  });

  document.querySelectorAll(".accept-yes-btn").forEach((btn) => {
    btn.addEventListener("click", confirmGiftAcceptance);
  });

  document.getElementById("accept-back-btn").addEventListener("click", () => {
    playClickSound();
    resetVaultView();
  });

  document.getElementById("change-choice-btn").addEventListener("click", () => {
    playClickSound();
    resetVaultView();
  });

  document.getElementById("copy-code-btn").addEventListener("click", async () => {
    const btn = document.getElementById("copy-code-btn");
    const copied = await copyTextReliable(ticketCodeValue.value);
    btn.textContent = copied ? "Copied" : "Copy";
    setTimeout(() => { btn.textContent = "Copy"; }, 1600);
  });

  // ==================== HELPERS ====================
  async function copyTextReliable(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  applyGateText();
  syncEditModeUI();
  passcodeInput.focus();
})();
