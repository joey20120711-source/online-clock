(function () {
    'use strict';

    window.ClockApp = window.ClockApp || {};

    const hasWebView = Boolean(
        window.chrome &&
        window.chrome.webview &&
        typeof window.chrome.webview.postMessage === 'function'
    );

    let hostActive = false;
    let state = {
        alwaysOnTop: false,
        frameless: false,
        launchOnStartup: false,
        miniMode: false
    };
    const listeners = [];

    function emit() {
        listeners.forEach(function (fn) {
            try { fn(hostActive, Object.assign({}, state)); } catch (_) {}
        });
    }

    function send(type, payload) {
        if (!hasWebView) return false;
        try {
            window.chrome.webview.postMessage(Object.assign({ type: type }, payload || {}));
            return true;
        } catch (_) {
            return false;
        }
    }

    if (hasWebView && window.chrome.webview.addEventListener) {
        window.chrome.webview.addEventListener('message', function (event) {
            const msg = typeof event.data === 'string' ? (function () {
                try { return JSON.parse(event.data); } catch (_) { return null; }
            })() : event.data;
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'hostState') {
                hostActive = true;
                if (typeof msg.alwaysOnTop === 'boolean') state.alwaysOnTop = msg.alwaysOnTop;
                if (typeof msg.frameless === 'boolean') state.frameless = msg.frameless;
                if (typeof msg.launchOnStartup === 'boolean') state.launchOnStartup = msg.launchOnStartup;
                if (typeof msg.miniMode === 'boolean') state.miniMode = msg.miniMode;
                emit();
            }
        });
    }

    window.ClockApp.NativeBridge = {
        init: function () {
            if (hasWebView) {
                send('getState');
            }
        },
        isHostAvailable: function () {
            return hostActive;
        },
        getState: function () {
            return Object.assign({}, state);
        },
        onChange: function (fn) {
            listeners.push(fn);
        },
        setAlwaysOnTop: function (enabled) {
            state.alwaysOnTop = Boolean(enabled);
            send('setAlwaysOnTop', { value: state.alwaysOnTop });
            emit();
        },
        setFrameless: function (enabled) {
            state.frameless = Boolean(enabled);
            send('setFrameless', { value: state.frameless });
            emit();
        },
        setLaunchOnStartup: function (enabled) {
            state.launchOnStartup = Boolean(enabled);
            send('setLaunchOnStartup', { value: state.launchOnStartup });
            emit();
        },
        setMiniMode: function (enabled) {
            state.miniMode = Boolean(enabled);
            send('setMiniMode', { value: state.miniMode });
            emit();
        },
        toggleMiniMode: function () {
            state.miniMode = !state.miniMode;
            send('toggleMiniMode', { value: state.miniMode });
            emit();
        },
        minimizeToTray: function () {
            send('minimizeToTray');
        },
        startDrag: function () {
            if (hostActive && (state.frameless || state.miniMode)) {
                send('startDrag');
            }
        }
    };
})();
