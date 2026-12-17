const STORAGE_SOUND_KEY = 'sapo_sound_enabled';
const STORAGE_VOLUME_KEY = 'sapo_sound_volume';

let audioCtx = null;

const getAudioContext = () => {
    try {
        if (!audioCtx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                audioCtx = new AudioContextClass();
            }
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    } catch {
        return null;
    }
};

export const isSoundEnabled = () => {
    try {
        const val = localStorage.getItem(STORAGE_SOUND_KEY);
        return val === null ? true : val === 'true';
    } catch {
        return true;
    }
};

export const setSoundEnabled = (enabled) => {
    try {
        localStorage.setItem(STORAGE_SOUND_KEY, String(enabled));
        window.dispatchEvent(new CustomEvent('sapo_sound_setting_changed', { detail: { enabled } }));
    } catch {
    }
};

export const getSoundVolume = () => {
    try {
        const val = localStorage.getItem(STORAGE_VOLUME_KEY);
        return val !== null ? Math.min(Math.max(parseFloat(val), 0), 1) : 0.8;
    } catch {
        return 0.8;
    }
};

export const setSoundVolume = (volume) => {
    try {
        const safeVol = Math.min(Math.max(parseFloat(volume), 0), 1);
        localStorage.setItem(STORAGE_VOLUME_KEY, String(safeVol));
        window.dispatchEvent(new CustomEvent('sapo_sound_setting_changed', { detail: { volume: safeVol } }));
    } catch {
    }
};

const playTone = (ctx, freq, startTime, duration, volume = 0.5, type = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration);
};

export const playNewOrderSound = () => {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
        const now = ctx.currentTime;
        const vol = getSoundVolume() * 0.4;

        playTone(ctx, 587.33, now, 0.45, vol);
        playTone(ctx, 587.33 * 2, now, 0.35, vol * 0.25);
        playTone(ctx, 880.00, now + 0.12, 0.55, vol);
        playTone(ctx, 880.00 * 2, now + 0.12, 0.4, vol * 0.25);
        playTone(ctx, 1174.66, now + 0.26, 0.75, vol * 1.2);
    } catch {
    }
};

export const playReadySound = () => {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
        const now = ctx.currentTime;
        const vol = getSoundVolume() * 0.35;

        playTone(ctx, 783.99, now, 0.3, vol);
        playTone(ctx, 1046.50, now + 0.08, 0.5, vol);
        playTone(ctx, 1318.51, now + 0.22, 0.6, vol * 1.1);
        playTone(ctx, 1567.98, now + 0.34, 0.7, vol * 1.2);
    } catch {
    }
};

export const playUrgentSound = () => {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
        const now = ctx.currentTime;
        const vol = getSoundVolume() * 0.4;

        playTone(ctx, 659.25, now, 0.18, vol, 'triangle');
        playTone(ctx, 880.00, now + 0.08, 0.2, vol, 'triangle');
        playTone(ctx, 659.25, now + 0.28, 0.18, vol, 'triangle');
        playTone(ctx, 880.00, now + 0.36, 0.3, vol, 'triangle');
    } catch {
    }
};

export const playPaymentSuccessSound = () => {
    if (!isSoundEnabled()) return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
        const now = ctx.currentTime;
        const vol = getSoundVolume() * 0.35;

        playTone(ctx, 523.25, now, 0.25, vol);
        playTone(ctx, 659.25, now + 0.08, 0.25, vol);
        playTone(ctx, 783.99, now + 0.16, 0.3, vol);
        playTone(ctx, 1046.50, now + 0.24, 0.6, vol * 1.1);
    } catch {
    }
};

export const testSound = (type) => {
    switch (type) {
        case 'ready':
            playReadySound();
            break;
        case 'urgent':
            playUrgentSound();
            break;
        case 'payment':
            playPaymentSuccessSound();
            break;
        case 'new_order':
        default:
            playNewOrderSound();
            break;
    }
};
