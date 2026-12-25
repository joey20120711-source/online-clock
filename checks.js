window.__clockChecks = {
  step1: function () {
    var out = {};
    out.title = document.title;
    out.digital = document.getElementById('digital-time').textContent;
    out.seconds = document.getElementById('digital-seconds').textContent;
    out.date = document.getElementById('date-display').textContent;
    out.weekday = document.getElementById('weekday-display').textContent;
    out.marks = document.querySelectorAll('.clock-mark').length;
    out.numbers = document.querySelectorAll('.clock-number').length;
    out.swatches = document.querySelectorAll('.theme-swatch').length;
    out.hourTransform = document.getElementById('hour-hand').style.transform;
    out.bodyBgStart = getComputedStyle(document.body).backgroundImage.slice(0, 48);
    out.theme = localStorage.getItem('clock-theme');
    var panel = document.getElementById('theme-panel');
    document.getElementById('theme-control').click();
    out.themePanelOpens = panel.classList.contains('open');
    document.getElementById('theme-control').click();
    out.themePanelCloses = !panel.classList.contains('open');
    var ocean = document.querySelector('.theme-swatch[data-theme="ocean"]');
    ocean.click();
    out.themeSwitches = localStorage.getItem('clock-theme') === 'ocean' && ocean.classList.contains('active');
    document.querySelector('.theme-swatch[data-theme="aurora"]').click();
    document.getElementById('toggle-digital').click();
    out.digitalHides = document.body.classList.contains('hidden-digital');
    document.getElementById('toggle-digital').click();
    out.digitalShows = !document.body.classList.contains('hidden-digital');
    out.footer = document.getElementById('copyright-year').textContent;
    out.remoteScripts = Array.from(document.scripts).filter(function (s) {
      return s.src && /^https?:/.test(s.src);
    }).map(function (s) { return s.src; });

    var langSelect = document.getElementById('lang-select');
    out.langSelectExists = !!langSelect;
    out.initialLang = localStorage.getItem('clock-lang') || 'zh';
    out.brandTitleZh = document.querySelector('.brand-title').textContent;
    if (langSelect) {
      langSelect.value = 'en';
      langSelect.dispatchEvent(new Event('change'));
    }
    out.brandTitleEn = document.querySelector('.brand-title').textContent;
    out.enThemeNames = document.querySelector('.swatch-name').textContent;
    out.titleEn = document.title;
    out.storedLang = localStorage.getItem('clock-lang');
    if (langSelect) {
      langSelect.value = 'zh';
      langSelect.dispatchEvent(new Event('change'));
    }
    out.brandTitleBack = document.querySelector('.brand-title').textContent;

    var tzSelect = document.getElementById('tz-select');
    out.tzSelectExists = !!tzSelect;
    out.initialTz = localStorage.getItem('clock-tz') || 'Asia/Shanghai';
    out.initialTzMeta = document.getElementById('tz-meta').textContent;
    if (tzSelect) {
      tzSelect.value = 'America/New_York';
      tzSelect.dispatchEvent(new Event('change'));
    }
    return out;
  },

  step2: function () {
    var out = {};
    out.nyDigital = document.getElementById('digital-time').textContent;
    out.nyMeta = document.getElementById('tz-meta').textContent;
    out.nyLabel = getComputedStyle(document.documentElement).getPropertyValue('--clock-label').trim();
    out.storedTz = localStorage.getItem('clock-tz');
    var tzSelect = document.getElementById('tz-select');
    if (tzSelect) {
      tzSelect.value = 'Asia/Shanghai';
      tzSelect.dispatchEvent(new Event('change'));
    }
    return out;
  },

  step3: function () {
    var out = {};
    out.backMeta = document.getElementById('tz-meta').textContent;
    out.backLabel = getComputedStyle(document.documentElement).getPropertyValue('--clock-label').trim();
    out.backDigital = document.getElementById('digital-time').textContent;
    return out;
  }
};
