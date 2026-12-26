(function () {
    'use strict';

    const App = window.ClockApp;
    const TIMEZONES = App.TIMEZONES;
    const THEMES = App.THEMES;
    const I18N = App.I18N;
    const Lunar = App.Lunar;
    const AudioFX = App.Audio;
    const Bridge = App.NativeBridge;

    const RING_CIRC = 2 * Math.PI * 96; // 603.186
    const DEFAULT_TZ = 'Asia/Hong_Kong';
    const DEFAULT_WORLD_CITIES = [
        'Asia/Hong_Kong',
        'Asia/Taipei',
        'Asia/Tokyo',
        'Europe/London',
        'America/New_York'
    ];

    function loadJSON(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (_) {
            return fallback;
        }
    }

    function saveJSON(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
    }

    function pad2(n) {
        return String(Math.floor(Math.abs(n))).padStart(2, '0');
    }

    function pad3(n) {
        return String(Math.floor(Math.abs(n))).padStart(3, '0');
    }

    function formatHMS(totalSeconds) {
        const s = Math.max(0, Math.floor(totalSeconds));
        const h = Math.floor(s / 3600);
        const m = Math.floor((s % 3600) / 60);
        const sec = s % 60;
        if (h > 0) return pad2(h) + ':' + pad2(m) + ':' + pad2(sec);
        return pad2(m) + ':' + pad2(sec);
    }

    function todayKey() {
        const d = new Date();
        return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    }

    document.addEventListener('DOMContentLoaded', function () {
        // State
        let state = {
            lang: localStorage.getItem('clock-lang') || 'zh-TW',
            themeId: localStorage.getItem('clock-theme') || 'aurora',
            tz: localStorage.getItem('clock-tz') || DEFAULT_TZ,
            displayMode: localStorage.getItem('clock-display-mode') || 'hybrid',
            showDigital: localStorage.getItem('clock-show-digital') !== 'false',
            use24h: localStorage.getItem('clock-24h') !== 'false',
            showSeconds: localStorage.getItem('clock-show-seconds') !== 'false',
            sweepHand: localStorage.getItem('clock-sweep') !== 'false',
            showLunar: localStorage.getItem('clock-lunar') !== 'false',
            oledShift: localStorage.getItem('clock-oled') === 'true',
            brightness: parseFloat(localStorage.getItem('clock-brightness') || '1') || 1,
            sound: localStorage.getItem('clock-sound') || 'chime',
            activeTab: localStorage.getItem('clock-active-tab') || 'clock',
            worldCities: loadJSON('clock-world-cities', DEFAULT_WORLD_CITIES.slice()),
            worldOffsetHours: 0,
            alarms: loadJSON('clock-alarms', []),
            pomoCfg: loadJSON('clock-pomo-cfg', { focus: 25, short: 5, long: 15 }),
            pomoStats: loadJSON('clock-pomo-stats', { date: todayKey(), count: 0 }),
            miniMode: false,
            miniTint: localStorage.getItem('clock-mini-tint') || 'auto',
            miniAlpha: parseFloat(localStorage.getItem('clock-mini-alpha') || '0.56') || 0.56,
            miniPos: loadJSON('clock-mini-pos', null)
        };

        if (!I18N[state.lang]) state.lang = 'zh-TW';
        if (!TIMEZONES.some(function (t) { return t.id === state.tz; })) state.tz = DEFAULT_TZ;
        if (state.pomoStats.date !== todayKey()) {
            state.pomoStats = { date: todayKey(), count: 0 };
            saveJSON('clock-pomo-stats', state.pomoStats);
        }

        // DOM refs
        const root = document.documentElement;
        const body = document.body;
        const el = function (id) { return document.getElementById(id); };

        const brandSubtitle = el('brand-subtitle');
        const langSelect = el('lang-select');
        const tzSelect = el('tz-select');
        const tzMeta = el('tz-meta');
        const footerRight = el('footer-right');
        const themeButton = el('theme-button');
        const themeControl = el('theme-control');
        const themePanel = el('theme-panel');
        const themeGrid = el('theme-grid');
        const fullscreenButton = el('fullscreen-button');
        const fullscreenControl = el('fullscreen-control');
        const fullscreenControlLabel = el('fullscreen-control-label');
        const toggleDigitalBtn = el('toggle-digital');
        const toggleDigitalLabel = el('toggle-digital-label');
        const weekdayDisplay = el('weekday-display');
        const dateDisplay = el('date-display');
        const lunarDisplay = el('lunar-display');
        const digitalAmPm = el('digital-ampm');
        const digitalTime = el('digital-time');
        const digitalSeconds = el('digital-seconds');
        const flipHour = el('flip-hour');
        const flipMinute = el('flip-minute');
        const flipSecond = el('flip-second');
        const flipSecColon = el('flip-sec-colon');
        const clockFace = el('clock-face');
        const hourHand = el('hour-hand');
        const minuteHand = el('minute-hand');
        const secondHand = el('second-hand');
        const toast = el('toast');
        const copyrightYear = el('copyright-year');

        // Mini Floating Window
        const miniButton = el('mini-button');
        const miniWidget = el('mini-widget');
        const miniDragHandle = el('mini-drag-handle');
        const miniTimeEl = el('mini-time');
        const miniSecondsEl = el('mini-seconds');
        const miniAmPmEl = el('mini-ampm');
        const miniTzEl = el('mini-tz');
        const miniDateEl = el('mini-date');
        const miniTimerBadge = el('mini-timer-badge');
        const miniTintBtn = el('mini-tint-btn');
        const miniOpacityBtn = el('mini-opacity-btn');
        const miniPipBtn = el('mini-pip-btn');
        const miniExpandBtn = el('mini-expand-btn');
        let pipWindow = null;
        let pipTimeEl = null;
        let pipSecEl = null;

        // Settings controls
        const opt24h = el('opt-24h');
        const optSeconds = el('opt-seconds');
        const optSweep = el('opt-sweep');
        const optLunar = el('opt-lunar');
        const optOled = el('opt-oled');
        const optDim = el('opt-dim');
        const optSound = el('opt-sound');
        const testSoundBtn = el('test-sound-btn');

        // Native controls
        const nativeSection = el('native-section');
        const nativeOntop = el('native-ontop');
        const nativeFrameless = el('native-frameless');
        const nativeAutostart = el('native-autostart');
        const nativeTrayBtn = el('native-tray-btn');

        // World Clock
        const worldAddSelect = el('world-add-select');
        const worldAddBtn = el('world-add-btn');
        const worldOffsetSlider = el('world-offset-slider');
        const worldOffsetReadout = el('world-offset-readout');
        const worldOffsetReset = el('world-offset-reset');
        const worldGrid = el('world-grid');

        // Alarm
        const alarmForm = el('alarm-form');
        const alarmTimeInput = el('alarm-time-input');
        const alarmLabelInput = el('alarm-label-input');
        const alarmWeekdaysEl = el('alarm-weekdays');
        const alarmListEl = el('alarm-list');
        let selectedAlarmDays = [];
        let lastAlarmCheckMinute = '';
        let ringingAlarm = null;

        // Alert Modal
        const alertOverlay = el('alert-overlay');
        const alertTitle = el('alert-title');
        const alertBody = el('alert-body');
        const alertSnoozeBtn = el('alert-snooze-btn');
        const alertStopBtn = el('alert-stop-btn');

        // Timer
        const timerRing = el('timer-ring');
        const timerDisplay = el('timer-display');
        const timerStatus = el('timer-status');
        const timerPresets = el('timer-presets');
        const timerInH = el('timer-in-h');
        const timerInM = el('timer-in-m');
        const timerInS = el('timer-in-s');
        const timerStartBtn = el('timer-start-btn');
        const timerResetBtn = el('timer-reset-btn');
        let timerTotalSec = 300;
        let timerRemainingMs = 300000;
        let timerEndAt = 0;
        let timerRunning = false;

        // Stopwatch
        const swDisplay = el('sw-display');
        const swMs = el('sw-ms');
        const swStartBtn = el('sw-start-btn');
        const swLapBtn = el('sw-lap-btn');
        const swResetBtn = el('sw-reset-btn');
        const swCopyBtn = el('sw-copy-btn');
        const swLapsEl = el('sw-laps');
        let swRunning = false;
        let swStartAt = 0;
        let swAccumulated = 0;
        let swLaps = [];

        // Pomodoro
        const pomoRing = el('pomo-ring');
        const pomoDisplay = el('pomo-display');
        const pomoPhaseLabel = el('pomo-phase-label');
        const pomoStartBtn = el('pomo-start-btn');
        const pomoSkipBtn = el('pomo-skip-btn');
        const pomoResetBtn = el('pomo-reset-btn');
        const pomoFsBtn = el('pomo-fs-btn');
        const pomoStatsEl = el('pomo-stats');
        const pomoCfgFocus = el('pomo-cfg-focus');
        const pomoCfgShort = el('pomo-cfg-short');
        const pomoCfgLong = el('pomo-cfg-long');
        let pomoPhase = 'focus';
        let pomoRunning = false;
        let pomoTotalSec = state.pomoCfg.focus * 60;
        let pomoRemainingMs = pomoTotalSec * 1000;
        let pomoEndAt = 0;

        // Helpers
        function t(key) {
            return (I18N[state.lang] && I18N[state.lang][key]) || I18N['zh-TW'][key] || key;
        }

        function getTzObj(tzId) {
            return TIMEZONES.find(function (item) { return item.id === tzId; }) || TIMEZONES[0];
        }

        function getThemeObj(id) {
            return THEMES.find(function (item) { return item.id === id; }) || THEMES[0];
        }

        function showToast(msg) {
            clearTimeout(showToast._timer);
            toast.textContent = msg;
            toast.classList.add('show');
            showToast._timer = setTimeout(function () {
                toast.classList.remove('show');
            }, 2200);
        }

        // Optimized Timezone Offset Cache (recomputed ONCE per second max, NOT 60-144x/sec!)
        const tzCache = {};
        function getTzOffsetMinutes(tzId, refDate) {
            const d = refDate || new Date();
            const bucket = Math.floor(d.getTime() / 60000);
            const cacheKey = tzId + '|' + bucket;
            if (tzCache[cacheKey] !== undefined) return tzCache[cacheKey];

            const parts = new Intl.DateTimeFormat('en-US', {
                timeZone: tzId,
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit',
                hour12: false
            }).formatToParts(d);
            const get = function (type) {
                const m = parts.find(function (p) { return p.type === type; });
                return m ? Number(m.value) : 0;
            };
            const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
            const offsetMin = Math.round((asUtc - d.getTime()) / 60000);
            tzCache[cacheKey] = offsetMin;
            // Prune tiny cache
            const keys = Object.keys(tzCache);
            if (keys.length > 120) {
                delete tzCache[keys[0]];
            }
            return offsetMin;
        }

        function getTzDateParts(tzId, dateObj) {
            const offsetMin = getTzOffsetMinutes(tzId, dateObj);
            const shifted = new Date(dateObj.getTime() + offsetMin * 60000);
            return {
                year: shifted.getUTCFullYear(),
                month: shifted.getUTCMonth() + 1,
                day: shifted.getUTCDate(),
                hours: shifted.getUTCHours(),
                minutes: shifted.getUTCMinutes(),
                seconds: shifted.getUTCSeconds(),
                ms: shifted.getUTCMilliseconds(),
                weekday: shifted.getUTCDay(),
                offsetMin: offsetMin,
                shiftedDate: shifted
            };
        }

        function formatTzShortOffset(tzId) {
            const min = getTzOffsetMinutes(tzId, new Date());
            const sign = min >= 0 ? '+' : '-';
            const abs = Math.abs(min);
            const h = Math.floor(abs / 60);
            const m = abs % 60;
            return 'UTC' + sign + h + (m ? ':' + pad2(m) : '');
        }

        function getLocale() {
            if (state.lang === 'en') return 'en-US';
            if (state.lang === 'zh-CN') return 'zh-CN';
            return 'zh-TW';
        }

        let lastDateKey = '';
        let lastSecond = -1;
        let lastFlipH = '';
        let lastFlipM = '';
        let lastFlipS = '';
        let dateFmtCache = {};

        function getDateFormatters() {
            const locale = getLocale();
            const key = locale + '|' + state.tz;
            if (!dateFmtCache[key]) {
                dateFmtCache[key] = {
                    date: new Intl.DateTimeFormat(locale, { timeZone: state.tz, year: 'numeric', month: 'long', day: 'numeric' }),
                    weekday: new Intl.DateTimeFormat(locale, { timeZone: state.tz, weekday: 'long' })
                };
            }
            return dateFmtCache[key];
        }

        // Clock Face Marks
        function createClockMarks() {
            const size = clockFace.clientWidth;
            if (!size) return;
            const r = size / 2;
            const nr = r * 0.735;
            const frag = document.createDocumentFragment();
            clockFace.innerHTML = '';

            for (let i = 0; i < 60; i++) {
                const m = document.createElement('span');
                m.className = i % 5 === 0 ? 'clock-mark hour-mark' : 'clock-mark';
                m.style.setProperty('--angle', (i * 6) + 'deg');
                frag.appendChild(m);
            }
            for (let n = 1; n <= 12; n++) {
                const num = document.createElement('span');
                num.className = 'clock-number';
                num.textContent = n;
                const angle = (n * 30 - 90) * Math.PI / 180;
                num.style.left = (r + nr * Math.cos(angle)) + 'px';
                num.style.top = (r + nr * Math.sin(angle)) + 'px';
                frag.appendChild(num);
            }
            clockFace.appendChild(frag);
        }

        function triggerFlip(node, val, prev) {
            if (val !== prev) {
                node.textContent = val;
                node.classList.remove('flip-tick');
                void node.offsetWidth;
                node.classList.add('flip-tick');
            }
            return val;
        }

        function updateMainClock(now) {
            const p = getTzDateParts(state.tz, now);
            const secFrac = state.sweepHand ? (p.seconds + p.ms / 1000) : p.seconds;
            const hourDeg = (p.hours % 12) * 30 + p.minutes * 0.5 + secFrac / 120;
            const minDeg = p.minutes * 6 + secFrac * 0.1;
            const secDeg = secFrac * 6;

            hourHand.style.transform = 'translateX(-50%) rotate(' + hourDeg + 'deg)';
            minuteHand.style.transform = 'translateX(-50%) rotate(' + minDeg + 'deg)';
            secondHand.style.transform = 'translateX(-50%) rotate(' + secDeg + 'deg)';

            if (p.seconds !== lastSecond) {
                lastSecond = p.seconds;
                let dispH = p.hours;
                let ampm = '';
                if (!state.use24h) {
                    ampm = p.hours >= 12 ? 'PM' : 'AM';
                    dispH = p.hours % 12 || 12;
                }
                const hh = pad2(dispH);
                const mm = pad2(p.minutes);
                const ss = pad2(p.seconds);

                digitalTime.textContent = hh + ':' + mm;
                digitalSeconds.textContent = ss;
                digitalAmPm.textContent = ampm;
                digitalAmPm.classList.toggle('hidden', state.use24h);

                // Sync frosted-glass mini window
                miniTimeEl.textContent = hh + ':' + mm;
                miniSecondsEl.textContent = ss;
                miniSecondsEl.classList.toggle('hidden', !state.showSeconds);
                miniAmPmEl.textContent = ampm;
                miniAmPmEl.classList.toggle('hidden', state.use24h);
                miniDateEl.textContent = pad2(p.month) + '/' + pad2(p.day);
                miniTzEl.textContent = getTzObj(state.tz).name[state.lang] || getTzObj(state.tz).face;
                if (timerRunning) {
                    miniTimerBadge.textContent = '⏱ ' + formatHMS(Math.ceil(timerRemainingMs / 1000));
                    miniTimerBadge.classList.remove('hidden');
                } else if (pomoRunning) {
                    miniTimerBadge.textContent = '🍅 ' + formatHMS(Math.ceil(pomoRemainingMs / 1000));
                    miniTimerBadge.classList.remove('hidden');
                } else {
                    miniTimerBadge.classList.add('hidden');
                }
                if (pipTimeEl && pipSecEl) {
                    pipTimeEl.textContent = hh + ':' + mm;
                    pipSecEl.textContent = state.showSeconds ? (':' + ss) : '';
                }

                lastFlipH = triggerFlip(flipHour, hh, lastFlipH);
                lastFlipM = triggerFlip(flipMinute, mm, lastFlipM);
                lastFlipS = triggerFlip(flipSecond, ss, lastFlipS);

                const dk = p.year + '-' + p.month + '-' + p.day + '|' + state.lang + '|' + state.tz;
                if (dk !== lastDateKey) {
                    lastDateKey = dk;
                    const fmts = getDateFormatters();
                    dateDisplay.textContent = fmts.date.format(now);
                    weekdayDisplay.textContent = fmts.weekday.format(now);
                    if (state.showLunar && Lunar) {
                        const info = Lunar.solarToLunar(p.year, p.month, p.day, state.lang);
                        lunarDisplay.textContent = info ? (t('lunarPrefix') + ' ' + info.text) : '';
                        lunarDisplay.classList.toggle('hidden', !info);
                    } else {
                        lunarDisplay.classList.add('hidden');
                    }
                }

                // Check alarms once per minute
                const minKey = p.year + '-' + p.month + '-' + p.day + ' ' + pad2(p.hours) + ':' + pad2(p.minutes);
                if (minKey !== lastAlarmCheckMinute) {
                    lastAlarmCheckMinute = minKey;
                    checkAlarms(now, p);
                }

                if (state.activeTab === 'world') {
                    renderWorldClock(now);
                }
            }
        }

        // Main loop with visibility throttling
        let rafId = null;
        let bgInterval = null;

        function tickLoop() {
            const now = new Date();
            if (state.activeTab === 'clock' || !lastDateKey) {
                updateMainClock(now);
            } else {
                // Still check alarms & world clock once a second even on other tabs
                const p = getTzDateParts(state.tz, now);
                if (p.seconds !== lastSecond) {
                    lastSecond = p.seconds;
                    const minKey = p.year + '-' + p.month + '-' + p.day + ' ' + pad2(p.hours) + ':' + pad2(p.minutes);
                    if (minKey !== lastAlarmCheckMinute) {
                        lastAlarmCheckMinute = minKey;
                        checkAlarms(now, p);
                    }
                    if (state.activeTab === 'world') {
                        renderWorldClock(now);
                    }
                }
            }

            if (timerRunning) updateTimerFrame();
            if (swRunning) updateStopwatchFrame();
            if (pomoRunning) updatePomoFrame();

            if (!document.hidden) {
                rafId = requestAnimationFrame(tickLoop);
            }
        }

        function handleVisibility() {
            if (document.hidden) {
                body.classList.add('page-hidden');
                if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
                if (!bgInterval) {
                    bgInterval = setInterval(function () {
                        const now = new Date();
                        updateMainClock(now);
                        if (timerRunning) updateTimerFrame();
                        if (pomoRunning) updatePomoFrame();
                    }, 1000);
                }
            } else {
                body.classList.remove('page-hidden');
                if (bgInterval) { clearInterval(bgInterval); bgInterval = null; }
                lastSecond = -1;
                tickLoop();
            }
        }

        // OLED Burn-in pixel shift (every 60s when enabled)
        let oledStep = 0;
        const oledOffsets = [[0, 0], [3, 2], [-2, 3], [-3, -2], [2, -3]];
        setInterval(function () {
            if (state.oledShift) {
                oledStep = (oledStep + 1) % oledOffsets.length;
                root.style.setProperty('--oled-x', oledOffsets[oledStep][0] + 'px');
                root.style.setProperty('--oled-y', oledOffsets[oledStep][1] + 'px');
            } else {
                root.style.setProperty('--oled-x', '0px');
                root.style.setProperty('--oled-y', '0px');
            }
        }, 60000);

        // Theme, Language, Display Mode, Settings
        function syncSubtitleAndFooter() {
            const tzObj = getTzObj(state.tz);
            const tzName = tzObj.name[state.lang] || tzObj.name['zh-TW'];
            brandSubtitle.textContent = tzName;
            footerRight.textContent = t('footerRight').replace('{tz}', tzName);
        }

        function renderThemeGrid() {
            const frag = document.createDocumentFragment();
            themeGrid.innerHTML = '';
            THEMES.forEach(function (theme) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'theme-swatch' + (theme.id === state.themeId ? ' active' : '');
                btn.dataset.theme = theme.id;
                const name = theme.name[state.lang] || theme.name['zh-TW'];
                btn.setAttribute('aria-label', t('themeAria').replace('{name}', name));
                btn.innerHTML = '<span class="swatch-preview" style="--swatch:' + theme.swatch + '"></span><span class="swatch-name">' + name + '</span>';
                btn.addEventListener('click', function () {
                    applyTheme(theme.id, true);
                });
                frag.appendChild(btn);
            });
            themeGrid.appendChild(frag);
        }

        function applyTheme(themeId, notify) {
            const theme = getThemeObj(themeId);
            state.themeId = theme.id;
            localStorage.setItem('clock-theme', theme.id);
            body.setAttribute('data-theme-mode', theme.mode);
            Object.keys(theme.vars).forEach(function (k) {
                root.style.setProperty(k, theme.vars[k]);
            });
            document.querySelector('meta[name="theme-color"]').setAttribute('content', theme.vars['--bg-start']);
            document.querySelectorAll('.theme-swatch').forEach(function (elSwatch) {
                elSwatch.classList.toggle('active', elSwatch.dataset.theme === theme.id);
            });
            if (notify) {
                showToast(t('toastTheme').replace('{name}', theme.name[state.lang] || theme.name['zh-TW']));
            }
        }

        function applyDisplayMode(mode) {
            state.displayMode = ['hybrid', 'flip', 'minimal'].indexOf(mode) >= 0 ? mode : 'hybrid';
            localStorage.setItem('clock-display-mode', state.displayMode);
            body.classList.remove('display-mode-hybrid', 'display-mode-flip', 'display-mode-minimal');
            body.classList.add('display-mode-' + state.displayMode);
            document.querySelectorAll('.mode-pill').forEach(function (p) {
                p.classList.toggle('active', p.dataset.mode === state.displayMode);
            });
            if (state.displayMode === 'hybrid') {
                setTimeout(createClockMarks, 30);
            }
        }

        function applyOptionsToUI() {
            opt24h.checked = state.use24h;
            optSeconds.checked = state.showSeconds;
            optSweep.checked = state.sweepHand;
            optLunar.checked = state.showLunar;
            optOled.checked = state.oledShift;
            optDim.value = state.brightness;
            optSound.value = state.sound;

            root.style.setProperty('--brightness', String(state.brightness));
            digitalSeconds.classList.toggle('hidden', !state.showSeconds);
            secondHand.classList.toggle('hidden', !state.showSeconds);
            flipSecond.classList.toggle('hidden', !state.showSeconds);
            flipSecColon.classList.toggle('hidden', !state.showSeconds);
            body.classList.toggle('hidden-digital', !state.showDigital);
            toggleDigitalLabel.textContent = state.showDigital ? t('hideDigital') : t('showDigital');
            lastDateKey = '';
            lastSecond = -1;
        }

        function renderTzSelects() {
            const fill = function (selectEl) {
                const frag = document.createDocumentFragment();
                TIMEZONES.forEach(function (tz) {
                    const opt = document.createElement('option');
                    opt.value = tz.id;
                    opt.textContent = (tz.name[state.lang] || tz.name['zh-TW']) + ' · ' + formatTzShortOffset(tz.id);
                    frag.appendChild(opt);
                });
                selectEl.innerHTML = '';
                selectEl.appendChild(frag);
            };
            fill(tzSelect);
            fill(worldAddSelect);
            tzSelect.value = state.tz;
        }

        function applyTimezone(tzId) {
            const tz = getTzObj(tzId);
            state.tz = tz.id;
            localStorage.setItem('clock-tz', tz.id);
            root.style.setProperty('--clock-label', '"' + tz.face + '"');
            tzMeta.textContent = tz.id + ' (' + formatTzShortOffset(tz.id) + ')';
            tzSelect.value = tz.id;
            syncSubtitleAndFooter();
            lastDateKey = '';
            lastSecond = -1;
            if (state.activeTab === 'world') renderWorldClock(new Date());
        }

        function applyLanguage(lang) {
            state.lang = I18N[lang] ? lang : 'zh-TW';
            localStorage.setItem('clock-lang', state.lang);
            document.documentElement.lang = state.lang;
            document.title = t('title');
            langSelect.value = state.lang;

            document.querySelectorAll('[data-i18n]').forEach(function (node) {
                node.textContent = t(node.getAttribute('data-i18n'));
            });
            document.querySelectorAll('[data-i18n-title]').forEach(function (node) {
                node.setAttribute('title', t(node.getAttribute('data-i18n-title')));
            });
            document.querySelectorAll('[data-i18n-aria]').forEach(function (node) {
                node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
            });
            document.querySelectorAll('[data-i18n-placeholder]').forEach(function (node) {
                node.setAttribute('placeholder', t(node.getAttribute('data-i18n-placeholder')));
            });

            renderThemeGrid();
            renderTzSelects();
            syncSubtitleAndFooter();
            renderAlarmWeekdays();
            renderAlarms();
            renderTimerPresets();
            updateTimerUI();
            updateStopwatchButtons();
            renderLaps();
            updatePomoUI();
            applyOptionsToUI();
            updateFullscreenState();
            if (state.activeTab === 'world') renderWorldClock(new Date());
            lastDateKey = '';
            lastSecond = -1;
        }

        function switchTab(tabId) {
            const valid = ['clock', 'world', 'alarm', 'timer', 'stopwatch', 'pomodoro'];
            state.activeTab = valid.indexOf(tabId) >= 0 ? tabId : 'clock';
            localStorage.setItem('clock-active-tab', state.activeTab);
            document.querySelectorAll('.tab-btn').forEach(function (btn) {
                btn.classList.toggle('active', btn.dataset.tab === state.activeTab);
            });
            document.querySelectorAll('.tab-panel').forEach(function (panel) {
                panel.classList.toggle('active', panel.id === 'panel-' + state.activeTab);
            });
            if (state.activeTab === 'clock' && state.displayMode === 'hybrid') {
                setTimeout(createClockMarks, 30);
            }
            if (state.activeTab === 'world') {
                renderWorldClock(new Date());
            }
        }

        // WORLD CLOCK
        function renderWorldClock(now) {
            const baseDate = new Date(now.getTime() + state.worldOffsetHours * 3600000);
            const baseParts = getTzDateParts(state.tz, baseDate);
            const baseDayStamp = Date.UTC(baseParts.year, baseParts.month - 1, baseParts.day);
            const baseOffsetMin = baseParts.offsetMin;

            const off = state.worldOffsetHours;
            worldOffsetReadout.textContent = off === 0 ? t('worldOffsetNow') : ((off > 0 ? '+' : '') + off + 'h');

            const frag = document.createDocumentFragment();
            worldGrid.innerHTML = '';

            state.worldCities.forEach(function (tzId) {
                const tz = getTzObj(tzId);
                const p = getTzDateParts(tz.id, baseDate);
                const isDay = p.hours >= 6 && p.hours < 18;
                const cityDayStamp = Date.UTC(p.year, p.month - 1, p.day);
                const dayDiff = Math.round((cityDayStamp - baseDayStamp) / 86400000);
                let dayTag = t('worldToday');
                if (dayDiff > 0) dayTag = t('worldTomorrow');
                else if (dayDiff < 0) dayTag = t('worldYesterday');

                const diffHours = (p.offsetMin - baseOffsetMin) / 60;
                let diffText = t('worldSameTime');
                if (tz.id === state.tz) diffText = t('worldBase');
                else if (diffHours > 0) diffText = t('worldHoursAhead').replace('{h}', diffHours);
                else if (diffHours < 0) diffText = t('worldHoursBehind').replace('{h}', diffHours);

                let hDisp = p.hours;
                let ampm = '';
                if (!state.use24h) {
                    ampm = p.hours >= 12 ? ' PM' : ' AM';
                    hDisp = p.hours % 12 || 12;
                }

                const card = document.createElement('div');
                card.className = 'world-card';
                card.innerHTML =
                    '<div class="world-card-top">' +
                        '<span class="world-city">' + (tz.name[state.lang] || tz.name['zh-TW']) + '</span>' +
                        '<button class="world-remove" type="button" title="' + t('worldRemove') + '">×</button>' +
                    '</div>' +
                    '<div class="world-time">' + pad2(hDisp) + ':' + pad2(p.minutes) + '<small style="font-size:.42em;color:var(--text-muted)">' + ampm + '</small></div>' +
                    '<div class="world-meta">' +
                        '<span class="badge ' + (isDay ? 'day' : 'night') + '">' + (isDay ? '☀ ' + t('worldDay') : '☾ ' + t('worldNight')) + '</span>' +
                        '<span class="badge accent">' + diffText + '</span>' +
                        '<span class="badge">' + dayTag + '</span>' +
                    '</div>';
                card.querySelector('.world-remove').addEventListener('click', function () {
                    state.worldCities = state.worldCities.filter(function (c) { return c !== tzId; });
                    saveJSON('clock-world-cities', state.worldCities);
                    renderWorldClock(new Date());
                });
                frag.appendChild(card);
            });
            worldGrid.appendChild(frag);
        }

        // ALARMS
        function renderAlarmWeekdays() {
            alarmWeekdaysEl.innerHTML = '';
            const names = t('weekdaysShort');
            names.forEach(function (label, idx) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'day-chip' + (selectedAlarmDays.indexOf(idx) >= 0 ? ' active' : '');
                btn.textContent = label;
                btn.addEventListener('click', function () {
                    const pos = selectedAlarmDays.indexOf(idx);
                    if (pos >= 0) selectedAlarmDays.splice(pos, 1);
                    else selectedAlarmDays.push(idx);
                    btn.classList.toggle('active');
                });
                alarmWeekdaysEl.appendChild(btn);
            });
        }

        function formatRepeatDays(days) {
            if (!days || !days.length) return t('alarmOnce');
            if (days.length === 7) return t('alarmEveryDay');
            const names = t('weekdaysShort');
            return days.slice().sort().map(function (d) { return names[d]; }).join('、');
        }

        function renderAlarms() {
            alarmListEl.innerHTML = '';
            if (!state.alarms.length) {
                alarmListEl.innerHTML = '<div class="empty-state">' + t('alarmEmpty') + '</div>';
                return;
            }
            state.alarms.forEach(function (alarm) {
                const item = document.createElement('div');
                item.className = 'alarm-item' + (alarm.enabled ? '' : ' disabled');
                item.innerHTML =
                    '<div class="alarm-time-big">' + alarm.time + '</div>' +
                    '<div class="alarm-info">' +
                        '<div class="alarm-label">' + (alarm.label || t('alarmDefaultLabel')) + '</div>' +
                        '<div class="alarm-repeat">' + formatRepeatDays(alarm.days) + '</div>' +
                    '</div>' +
                    '<label class="switch"><input type="checkbox" ' + (alarm.enabled ? 'checked' : '') + '><span class="switch-track"></span></label>' +
                    '<button class="control-button small" type="button">' + t('alarmDelete') + '</button>';

                item.querySelector('input[type="checkbox"]').addEventListener('change', function (e) {
                    alarm.enabled = e.target.checked;
                    saveJSON('clock-alarms', state.alarms);
                    renderAlarms();
                });
                item.querySelector('button').addEventListener('click', function () {
                    state.alarms = state.alarms.filter(function (a) { return a.id !== alarm.id; });
                    saveJSON('clock-alarms', state.alarms);
                    renderAlarms();
                });
                alarmListEl.appendChild(item);
            });
        }

        function openAlert(title, bodyText, showSnooze, alarmRef) {
            ringingAlarm = alarmRef || null;
            alertTitle.textContent = title;
            alertBody.textContent = bodyText;
            alertSnoozeBtn.style.display = showSnooze ? '' : 'none';
            alertOverlay.classList.add('open');
            AudioFX.startLoop(state.sound, 2600);
        }

        function closeAlert() {
            alertOverlay.classList.remove('open');
            AudioFX.stopLoop();
            ringingAlarm = null;
        }

        function checkAlarms(now, parts) {
            const hhmm = pad2(parts.hours) + ':' + pad2(parts.minutes);
            let changed = false;
            state.alarms.forEach(function (alarm) {
                if (!alarm.enabled) return;
                if (alarm.snoozeUntil && now.getTime() >= alarm.snoozeUntil) {
                    alarm.snoozeUntil = null;
                    changed = true;
                    openAlert(t('alarmRingingTitle'), (alarm.label || t('alarmDefaultLabel')) + ' · ' + hhmm, true, alarm);
                    return;
                }
                if (alarm.time === hhmm) {
                    const matchDay = !alarm.days.length || alarm.days.indexOf(parts.weekday) >= 0;
                    if (matchDay) {
                        if (!alarm.days.length) {
                            alarm.enabled = false;
                            changed = true;
                        }
                        openAlert(t('alarmRingingTitle'), (alarm.label || t('alarmDefaultLabel')) + ' · ' + hhmm, true, alarm);
                    }
                }
            });
            if (changed) {
                saveJSON('clock-alarms', state.alarms);
                renderAlarms();
            }
        }

        // COUNTDOWN TIMER
        function renderTimerPresets() {
            timerPresets.innerHTML = '';
            [1, 5, 10, 25, 45].forEach(function (mins) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'control-button small';
                btn.textContent = t('timerMinShort').replace('{m}', mins);
                btn.addEventListener('click', function () {
                    timerRunning = false;
                    timerInH.value = 0;
                    timerInM.value = mins;
                    timerInS.value = 0;
                    timerTotalSec = mins * 60;
                    timerRemainingMs = timerTotalSec * 1000;
                    updateTimerUI();
                });
                timerPresets.appendChild(btn);
            });
        }

        function updateTimerUI() {
            const secLeft = Math.ceil(timerRemainingMs / 1000);
            timerDisplay.textContent = formatHMS(secLeft);
            const ratio = timerTotalSec > 0 ? Math.max(0, Math.min(1, timerRemainingMs / (timerTotalSec * 1000))) : 0;
            timerRing.style.strokeDashoffset = String(RING_CIRC * (1 - ratio));
            timerStartBtn.textContent = timerRunning ? t('timerPause') : (timerRemainingMs < timerTotalSec * 1000 && timerRemainingMs > 0 ? t('timerResume') : t('timerStart'));
        }

        function updateTimerFrame() {
            timerRemainingMs = Math.max(0, timerEndAt - performance.now());
            updateTimerUI();
            if (timerRemainingMs <= 0) {
                timerRunning = false;
                updateTimerUI();
                openAlert(t('timerDoneTitle'), formatHMS(timerTotalSec), false, null);
            }
        }

        // STOPWATCH
        function updateStopwatchButtons() {
            swStartBtn.textContent = swRunning ? t('swPause') : t('swStart');
        }

        function formatStopwatch(ms) {
            const totalSec = Math.floor(ms / 1000);
            const h = Math.floor(totalSec / 3600);
            const m = Math.floor((totalSec % 3600) / 60);
            const s = totalSec % 60;
            const rem = Math.floor(ms % 1000);
            return { main: pad2(h) + ':' + pad2(m) + ':' + pad2(s), ms: '.' + pad3(rem) };
        }

        function updateStopwatchFrame() {
            const elapsed = swAccumulated + (performance.now() - swStartAt);
            const f = formatStopwatch(elapsed);
            swDisplay.firstChild.nodeValue = f.main;
            swMs.textContent = f.ms;
        }

        function renderLaps() {
            if (!swLaps.length) {
                swLapsEl.innerHTML = '<div class="empty-state">' + t('swEmpty') + '</div>';
                return;
            }
            let rows = '';
            for (let i = swLaps.length - 1; i >= 0; i--) {
                const l = swLaps[i];
                const lapF = formatStopwatch(l.lap);
                const totF = formatStopwatch(l.total);
                rows += '<tr><td>#' + (i + 1) + '</td><td>' + lapF.main + lapF.ms + '</td><td>' + totF.main + totF.ms + '</td></tr>';
            }
            swLapsEl.innerHTML = '<table class="lap-table"><thead><tr><th>' + t('swColIndex') + '</th><th>' + t('swColLap') + '</th><th>' + t('swColTotal') + '</th></tr></thead><tbody>' + rows + '</tbody></table>';
        }

        // POMODORO
        function getPomoDurationSec(phase) {
            if (phase === 'short') return Math.max(1, state.pomoCfg.short) * 60;
            if (phase === 'long') return Math.max(1, state.pomoCfg.long) * 60;
            return Math.max(1, state.pomoCfg.focus) * 60;
        }

        function updatePomoUI() {
            pomoCfgFocus.value = state.pomoCfg.focus;
            pomoCfgShort.value = state.pomoCfg.short;
            pomoCfgLong.value = state.pomoCfg.long;
            const secLeft = Math.ceil(pomoRemainingMs / 1000);
            pomoDisplay.textContent = formatHMS(secLeft);
            const ratio = pomoTotalSec > 0 ? Math.max(0, Math.min(1, pomoRemainingMs / (pomoTotalSec * 1000))) : 0;
            pomoRing.style.strokeDashoffset = String(RING_CIRC * (1 - ratio));
            const labelKey = pomoPhase === 'focus' ? 'pomoFocus' : (pomoPhase === 'short' ? 'pomoShortBreak' : 'pomoLongBreak');
            pomoPhaseLabel.textContent = t(labelKey);
            pomoStartBtn.textContent = pomoRunning ? t('pomoPause') : t('pomoStart');
            pomoStatsEl.textContent = t('pomoTodayCount').replace('{n}', state.pomoStats.count);
            document.querySelectorAll('.phase-tab').forEach(function (tab) {
                tab.classList.toggle('active', tab.dataset.phase === pomoPhase);
            });
        }

        function setPomoPhase(phase) {
            pomoRunning = false;
            pomoPhase = phase;
            pomoTotalSec = getPomoDurationSec(phase);
            pomoRemainingMs = pomoTotalSec * 1000;
            updatePomoUI();
        }

        function advancePomoPhase(completed) {
            if (completed && pomoPhase === 'focus') {
                if (state.pomoStats.date !== todayKey()) {
                    state.pomoStats = { date: todayKey(), count: 0 };
                }
                state.pomoStats.count += 1;
                saveJSON('clock-pomo-stats', state.pomoStats);
                const msg = t('pomoPhaseDoneFocus');
                setPomoPhase(state.pomoStats.count % 4 === 0 ? 'long' : 'short');
                openAlert(t('pomoTitle'), msg, false, null);
            } else if (completed) {
                const msg = t('pomoPhaseDoneBreak');
                setPomoPhase('focus');
                openAlert(t('pomoTitle'), msg, false, null);
            } else {
                setPomoPhase(pomoPhase === 'focus' ? 'short' : 'focus');
            }
        }

        function updatePomoFrame() {
            pomoRemainingMs = Math.max(0, pomoEndAt - performance.now());
            updatePomoUI();
            if (pomoRemainingMs <= 0) {
                advancePomoPhase(true);
            }
        }

        // Settings Drawer & Fullscreen
        function toggleSettings() {
            const open = themePanel.classList.toggle('open');
            themePanel.setAttribute('aria-hidden', String(!open));
            themeButton.setAttribute('aria-expanded', String(open));
        }

        function closeSettings() {
            themePanel.classList.remove('open');
            themePanel.setAttribute('aria-hidden', 'true');
            themeButton.setAttribute('aria-expanded', 'false');
        }

        async function toggleFullscreen() {
            try {
                if (!document.fullscreenElement) {
                    await document.documentElement.requestFullscreen();
                } else {
                    await document.exitFullscreen();
                }
            } catch (_) {
                showToast(t('toastFsUnsupported'));
            }
        }

        function updateFullscreenState() {
            const active = Boolean(document.fullscreenElement);
            body.classList.toggle('fullscreen-mode', active);
            fullscreenButton.setAttribute('aria-label', active ? t('fsExit') : t('fsEnter'));
            fullscreenButton.title = active ? t('fsExit') : t('fsShow');
            fullscreenControlLabel.textContent = active ? t('fsExit') : t('fsShow');
        }

        // Wire Event Listeners
        el('brand-link').addEventListener('click', function (e) { e.preventDefault(); });
        langSelect.addEventListener('change', function () { applyLanguage(langSelect.value); });
        tzSelect.addEventListener('change', function () { applyTimezone(tzSelect.value); });
        themeButton.addEventListener('click', toggleSettings);
        themeControl.addEventListener('click', toggleSettings);
        fullscreenButton.addEventListener('click', toggleFullscreen);
        fullscreenControl.addEventListener('click', toggleFullscreen);
        toggleDigitalBtn.addEventListener('click', function () {
            state.showDigital = !state.showDigital;
            localStorage.setItem('clock-show-digital', String(state.showDigital));
            applyOptionsToUI();
            showToast(state.showDigital ? t('toastDigitalShown') : t('toastDigitalHidden'));
        });

        document.querySelectorAll('.tab-btn').forEach(function (btn) {
            btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
        });

        document.querySelectorAll('.mode-pill').forEach(function (btn) {
            btn.addEventListener('click', function () { applyDisplayMode(btn.dataset.mode); });
        });

        opt24h.addEventListener('change', function () {
            state.use24h = opt24h.checked;
            localStorage.setItem('clock-24h', String(state.use24h));
            applyOptionsToUI();
        });
        optSeconds.addEventListener('change', function () {
            state.showSeconds = optSeconds.checked;
            localStorage.setItem('clock-show-seconds', String(state.showSeconds));
            applyOptionsToUI();
        });
        optSweep.addEventListener('change', function () {
            state.sweepHand = optSweep.checked;
            localStorage.setItem('clock-sweep', String(state.sweepHand));
        });
        optLunar.addEventListener('change', function () {
            state.showLunar = optLunar.checked;
            localStorage.setItem('clock-lunar', String(state.showLunar));
            lastDateKey = '';
            lastSecond = -1;
        });
        optOled.addEventListener('change', function () {
            state.oledShift = optOled.checked;
            localStorage.setItem('clock-oled', String(state.oledShift));
        });
        optDim.addEventListener('input', function () {
            state.brightness = parseFloat(optDim.value) || 1;
            localStorage.setItem('clock-brightness', String(state.brightness));
            root.style.setProperty('--brightness', String(state.brightness));
        });
        optSound.addEventListener('change', function () {
            state.sound = optSound.value;
            localStorage.setItem('clock-sound', state.sound);
        });
        testSoundBtn.addEventListener('click', function () {
            AudioFX.play(state.sound);
        });

        // World Clock events
        worldAddBtn.addEventListener('click', function () {
            const id = worldAddSelect.value;
            if (state.worldCities.indexOf(id) >= 0) {
                showToast(t('worldAlreadyAdded'));
                return;
            }
            state.worldCities.push(id);
            saveJSON('clock-world-cities', state.worldCities);
            renderWorldClock(new Date());
        });
        worldOffsetSlider.addEventListener('input', function () {
            state.worldOffsetHours = parseFloat(worldOffsetSlider.value) || 0;
            renderWorldClock(new Date());
        });
        worldOffsetReset.addEventListener('click', function () {
            state.worldOffsetHours = 0;
            worldOffsetSlider.value = 0;
            renderWorldClock(new Date());
        });

        // Alarm events
        alarmForm.addEventListener('submit', function (e) {
            e.preventDefault();
            if (!alarmTimeInput.value) return;
            state.alarms.push({
                id: Date.now() + '-' + Math.random().toString(36).slice(2, 6),
                time: alarmTimeInput.value,
                label: alarmLabelInput.value.trim(),
                days: selectedAlarmDays.slice(),
                enabled: true,
                snoozeUntil: null
            });
            saveJSON('clock-alarms', state.alarms);
            alarmLabelInput.value = '';
            selectedAlarmDays = [];
            renderAlarmWeekdays();
            renderAlarms();
        });
        alertSnoozeBtn.addEventListener('click', function () {
            if (ringingAlarm) {
                ringingAlarm.snoozeUntil = Date.now() + 5 * 60000;
                ringingAlarm.enabled = true;
                saveJSON('clock-alarms', state.alarms);
                renderAlarms();
            }
            closeAlert();
        });
        alertStopBtn.addEventListener('click', closeAlert);

        // Timer events
        timerStartBtn.addEventListener('click', function () {
            if (timerRunning) {
                timerRunning = false;
                updateTimerUI();
                return;
            }
            if (timerRemainingMs <= 0 || timerRemainingMs === timerTotalSec * 1000) {
                const total = (Number(timerInH.value) || 0) * 3600 + (Number(timerInM.value) || 0) * 60 + (Number(timerInS.value) || 0);
                if (total <= 0) {
                    showToast(t('timerInvalid'));
                    return;
                }
                timerTotalSec = total;
                timerRemainingMs = total * 1000;
            }
            timerEndAt = performance.now() + timerRemainingMs;
            timerRunning = true;
            updateTimerUI();
        });
        timerResetBtn.addEventListener('click', function () {
            timerRunning = false;
            const total = (Number(timerInH.value) || 0) * 3600 + (Number(timerInM.value) || 0) * 60 + (Number(timerInS.value) || 0);
            timerTotalSec = Math.max(0, total);
            timerRemainingMs = timerTotalSec * 1000;
            updateTimerUI();
        });

        // Stopwatch events
        swStartBtn.addEventListener('click', function () {
            if (swRunning) {
                swAccumulated += performance.now() - swStartAt;
                swRunning = false;
            } else {
                swStartAt = performance.now();
                swRunning = true;
            }
            updateStopwatchButtons();
        });
        swLapBtn.addEventListener('click', function () {
            const total = swRunning ? (swAccumulated + (performance.now() - swStartAt)) : swAccumulated;
            if (total <= 0) return;
            const prevTotal = swLaps.length ? swLaps[swLaps.length - 1].total : 0;
            swLaps.push({ lap: total - prevTotal, total: total });
            renderLaps();
        });
        swResetBtn.addEventListener('click', function () {
            swRunning = false;
            swAccumulated = 0;
            swLaps = [];
            swDisplay.firstChild.nodeValue = '00:00:00';
            swMs.textContent = '.000';
            updateStopwatchButtons();
            renderLaps();
        });
        swCopyBtn.addEventListener('click', function () {
            if (!swLaps.length) return;
            const text = swLaps.map(function (l, i) {
                const lf = formatStopwatch(l.lap);
                const tf = formatStopwatch(l.total);
                return '#' + (i + 1) + '\t' + lf.main + lf.ms + '\t' + tf.main + tf.ms;
            }).join('\n');
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(function () {
                    showToast(t('toastCopied'));
                }).catch(function () {
                    showToast(t('toastCopyFail'));
                });
            } else {
                showToast(t('toastCopyFail'));
            }
        });

        // Pomodoro events
        document.querySelectorAll('.phase-tab').forEach(function (tab) {
            tab.addEventListener('click', function () { setPomoPhase(tab.dataset.phase); });
        });
        pomoStartBtn.addEventListener('click', function () {
            if (pomoRunning) {
                pomoRunning = false;
                updatePomoUI();
            } else {
                if (pomoRemainingMs <= 0) pomoRemainingMs = pomoTotalSec * 1000;
                pomoEndAt = performance.now() + pomoRemainingMs;
                pomoRunning = true;
                updatePomoUI();
            }
        });
        pomoSkipBtn.addEventListener('click', function () { advancePomoPhase(false); });
        pomoResetBtn.addEventListener('click', function () { setPomoPhase(pomoPhase); });
        pomoFsBtn.addEventListener('click', toggleFullscreen);
        [pomoCfgFocus, pomoCfgShort, pomoCfgLong].forEach(function (input) {
            input.addEventListener('change', function () {
                state.pomoCfg = {
                    focus: Math.max(1, parseInt(pomoCfgFocus.value, 10) || 25),
                    short: Math.max(1, parseInt(pomoCfgShort.value, 10) || 5),
                    long: Math.max(1, parseInt(pomoCfgLong.value, 10) || 15)
                };
                saveJSON('clock-pomo-cfg', state.pomoCfg);
                if (!pomoRunning) setPomoPhase(pomoPhase);
            });
        });

        // Transparent Frosted-Glass Floating Mini Window
        function applyMiniStyles() {
            miniWidget.setAttribute('data-tint', state.miniTint);
            miniWidget.style.setProperty('--mini-alpha', String(state.miniAlpha));
            if (state.miniPos && !Bridge.isHostAvailable()) {
                const maxX = Math.max(8, window.innerWidth - 296);
                const maxY = Math.max(8, window.innerHeight - 108);
                const x = Math.min(maxX, Math.max(8, state.miniPos.x));
                const y = Math.min(maxY, Math.max(8, state.miniPos.y));
                miniWidget.style.left = x + 'px';
                miniWidget.style.top = y + 'px';
                miniWidget.style.right = 'auto';
            }
            if (!('documentPictureInPicture' in window)) {
                miniPipBtn.style.display = 'none';
            }
        }

        function setMiniMode(enabled, fromHost) {
            state.miniMode = Boolean(enabled);
            body.classList.toggle('mini-mode', state.miniMode);
            body.classList.toggle('mini-native-host', state.miniMode && Bridge.isHostAvailable());
            miniWidget.setAttribute('aria-hidden', String(!state.miniMode));
            applyMiniStyles();
            if (state.miniMode) {
                closeSettings();
                lastSecond = -1;
                updateMainClock(new Date());
                if (!fromHost && Bridge.isHostAvailable()) {
                    Bridge.setMiniMode(true);
                }
                if (!fromHost) showToast(t('miniEntered'));
            } else {
                if (!fromHost && Bridge.isHostAvailable()) {
                    Bridge.setMiniMode(false);
                }
                if (!fromHost) showToast(t('miniExited'));
                if (state.activeTab === 'clock' && state.displayMode === 'hybrid') {
                    setTimeout(createClockMarks, 60);
                }
            }
        }

        miniButton.addEventListener('click', function () {
            setMiniMode(!state.miniMode, false);
        });
        miniExpandBtn.addEventListener('click', function () {
            setMiniMode(false, false);
        });
        miniTintBtn.addEventListener('click', function () {
            const order = ['auto', 'dark', 'light'];
            state.miniTint = order[(order.indexOf(state.miniTint) + 1) % order.length];
            localStorage.setItem('clock-mini-tint', state.miniTint);
            applyMiniStyles();
        });
        miniOpacityBtn.addEventListener('click', function () {
            const steps = [0.36, 0.56, 0.78];
            const idx = steps.findIndex(function (v) { return Math.abs(v - state.miniAlpha) < 0.05; });
            state.miniAlpha = steps[(idx + 1) % steps.length];
            localStorage.setItem('clock-mini-alpha', String(state.miniAlpha));
            applyMiniStyles();
        });
        miniPipBtn.addEventListener('click', async function () {
            if (!('documentPictureInPicture' in window)) return;
            try {
                if (pipWindow && !pipWindow.closed) {
                    pipWindow.close();
                    pipWindow = null;
                    pipTimeEl = null;
                    pipSecEl = null;
                    return;
                }
                pipWindow = await window.documentPictureInPicture.requestWindow({ width: 270, height: 100 });
                pipWindow.document.body.style.cssText = 'margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(8,22,40,0.92),rgba(14,116,111,0.86));color:#f8fbff;font-family:Segoe UI,system-ui,sans-serif;user-select:none;';
                pipWindow.document.body.innerHTML = '<div style="display:flex;align-items:baseline;gap:2px"><span id="pt" style="font-size:44px;font-weight:400;letter-spacing:-0.04em;font-variant-numeric:tabular-nums">00:00</span><span id="ps" style="font-size:22px;color:#5eead4;font-variant-numeric:tabular-nums">:00</span></div>';
                pipTimeEl = pipWindow.document.getElementById('pt');
                pipSecEl = pipWindow.document.getElementById('ps');
                pipWindow.addEventListener('pagehide', function () {
                    pipWindow = null;
                    pipTimeEl = null;
                    pipSecEl = null;
                });
                lastSecond = -1;
                updateMainClock(new Date());
            } catch (_) {}
        });

        // Smooth pointer-event dragging for in-app floating glass widget (or native drag on host)
        let miniDragging = false;
        let miniDragOX = 0;
        let miniDragOY = 0;
        miniDragHandle.addEventListener('pointerdown', function (e) {
            if (Bridge.isHostAvailable() && state.miniMode) {
                Bridge.startDrag();
                return;
            }
            miniDragging = true;
            const rect = miniWidget.getBoundingClientRect();
            miniDragOX = e.clientX - rect.left;
            miniDragOY = e.clientY - rect.top;
            miniDragHandle.setPointerCapture(e.pointerId);
        });
        miniDragHandle.addEventListener('pointermove', function (e) {
            if (!miniDragging) return;
            const maxX = Math.max(8, window.innerWidth - miniWidget.offsetWidth - 8);
            const maxY = Math.max(8, window.innerHeight - miniWidget.offsetHeight - 8);
            const x = Math.min(maxX, Math.max(8, e.clientX - miniDragOX));
            const y = Math.min(maxY, Math.max(8, e.clientY - miniDragOY));
            miniWidget.style.left = x + 'px';
            miniWidget.style.top = y + 'px';
            miniWidget.style.right = 'auto';
            state.miniPos = { x: Math.round(x), y: Math.round(y) };
        });
        miniDragHandle.addEventListener('pointerup', function () {
            if (!miniDragging) return;
            miniDragging = false;
            saveJSON('clock-mini-pos', state.miniPos);
        });

        // Native Desktop Host integration (Plan D)
        Bridge.onChange(function (available, hostState) {
            nativeSection.classList.toggle('hidden', !available);
            nativeOntop.checked = hostState.alwaysOnTop;
            nativeFrameless.checked = hostState.frameless;
            nativeAutostart.checked = hostState.launchOnStartup;
            body.classList.toggle('frameless-mode', available && hostState.frameless);
            if (typeof hostState.miniMode === 'boolean' && hostState.miniMode !== state.miniMode) {
                setMiniMode(hostState.miniMode, true);
            }
        });
        nativeOntop.addEventListener('change', function () { Bridge.setAlwaysOnTop(nativeOntop.checked); });
        nativeFrameless.addEventListener('change', function () { Bridge.setFrameless(nativeFrameless.checked); });
        nativeAutostart.addEventListener('change', function () { Bridge.setLaunchOnStartup(nativeAutostart.checked); });
        nativeTrayBtn.addEventListener('click', function () { Bridge.minimizeToTray(); });
        el('topbar').addEventListener('mousedown', function (e) {
            if (e.target.closest('button, select, a, input')) return;
            Bridge.startDrag();
        });

        // Global shortcuts (safely ignoring focused inputs/selects/textareas!)
        document.addEventListener('keydown', function (event) {
            const tag = event.target && event.target.tagName ? event.target.tagName.toUpperCase() : '';
            const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (event.target && event.target.isContentEditable);
            if (event.key === 'Escape') {
                closeSettings();
                if (alertOverlay.classList.contains('open')) closeAlert();
                if (state.miniMode) setMiniMode(false, false);
                return;
            }
            if (isEditable) return;
            if ((event.key === 'f' || event.key === 'F') && !event.ctrlKey && !event.metaKey && !event.altKey) {
                toggleFullscreen();
            }
            if ((event.key === 'm' || event.key === 'M') && !event.ctrlKey && !event.metaKey && !event.altKey) {
                setMiniMode(!state.miniMode, false);
            }
        });

        document.addEventListener('click', function (event) {
            if (!themePanel.contains(event.target) && !themeButton.contains(event.target) && !themeControl.contains(event.target)) {
                closeSettings();
            }
        });

        document.addEventListener('fullscreenchange', updateFullscreenState);
        document.addEventListener('visibilitychange', handleVisibility);

        let resizeTimer = null;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(createClockMarks, 120);
        });

        // Initialize
        copyrightYear.textContent = new Date().getFullYear();
        applyTheme(state.themeId, false);
        applyDisplayMode(state.displayMode);
        applyLanguage(state.lang);
        applyTimezone(state.tz);
        switchTab(state.activeTab);
        createClockMarks();
        applyMiniStyles();
        Bridge.init();
        tickLoop();
    });
})();
