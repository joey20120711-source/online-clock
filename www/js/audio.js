(function () {
    'use strict';

    window.ClockApp = window.ClockApp || {};

    let audioCtx = null;
    let loopTimer = null;

    function getCtx() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(function () {});
        }
        return audioCtx;
    }

    function playTone(freq, startOffset, duration, type, volume) {
        const ctx = getCtx();
        if (!ctx) return;
        const now = ctx.currentTime + startOffset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(volume || 0.18, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.04);
    }

    function play(preset) {
        switch (preset) {
            case 'bell':
                playTone(880, 0, 0.9, 'triangle', 0.20);
                playTone(1318.5, 0.12, 0.85, 'sine', 0.14);
                playTone(1760, 0.24, 0.8, 'sine', 0.08);
                break;
            case 'beep':
                playTone(784, 0, 0.14, 'square', 0.07);
                playTone(784, 0.20, 0.14, 'square', 0.07);
                playTone(1046.5, 0.40, 0.26, 'square', 0.08);
                break;
            case 'pulse':
                playTone(440, 0, 0.45, 'sine', 0.18);
                playTone(554.37, 0.35, 0.55, 'sine', 0.16);
                break;
            case 'chime':
            default:
                playTone(523.25, 0, 0.75, 'sine', 0.18);
                playTone(659.25, 0.16, 0.85, 'sine', 0.16);
                playTone(783.99, 0.32, 0.95, 'sine', 0.14);
                playTone(1046.5, 0.48, 1.15, 'sine', 0.11);
                break;
        }
    }

    function startLoop(preset, intervalMs) {
        stopLoop();
        play(preset);
        loopTimer = setInterval(function () {
            play(preset);
        }, intervalMs || 2600);
    }

    function stopLoop() {
        if (loopTimer) {
            clearInterval(loopTimer);
            loopTimer = null;
        }
    }

    window.ClockApp.Audio = {
        play: play,
        startLoop: startLoop,
        stopLoop: stopLoop
    };
})();
