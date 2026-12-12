/** Triggers subtle haptic vibration and Web Audio tone feedback for door ticket scanning. */

export type ScanFeedbackKind = "valid" | "already_used" | "invalid";

export function triggerScanFeedback(kind: ScanFeedbackKind) {
  if (typeof window === "undefined") return;

  // Haptic feedback where supported on mobile devices
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      if (kind === "valid") {
        navigator.vibrate(60);
      } else if (kind === "already_used") {
        navigator.vibrate([45, 50, 45]);
      } else {
        navigator.vibrate([80, 40, 120]);
      }
    } catch {
      // Ignore vibration errors
    }
  }

  // Subtle Web Audio chime without external audio assets
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      start: number,
      duration: number,
      type: OscillatorType = "sine",
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration);
    };

    if (kind === "valid") {
      playTone(587.33, now, 0.12);
      playTone(880, now + 0.08, 0.18);
    } else if (kind === "already_used") {
      playTone(440, now, 0.12, "triangle");
      playTone(392, now + 0.13, 0.18, "triangle");
    } else {
      playTone(220, now, 0.22, "sawtooth");
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 500);
  } catch {
    // Ignore audio context restrictions
  }
}
