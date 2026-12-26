(function () {
    'use strict';

    window.ClockApp = window.ClockApp || {};

    // Lunar calendar data 1900-2100 (standard compact encoding)
    const LUNAR_INFO = [
        0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
        0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
        0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
        0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
        0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
        0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
        0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
        0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
        0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
        0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,
        0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
        0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
        0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
        0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
        0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
        0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
        0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
        0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
        0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
        0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,
        0x0d520
    ];

    const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
    const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const ZODIAC_TW = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];
    const ZODIAC_CN = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
    const MONTH_NAMES = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '臘'];
    const MONTH_NAMES_CN = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
    const DAY_TENS = ['初', '十', '廿', '卅'];
    const DAY_ONES = ['十', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

    const SOLAR_TERMS_TW = [
        '小寒', '大寒', '立春', '雨水', '驚蟄', '春分',
        '清明', '穀雨', '立夏', '小滿', '芒種', '夏至',
        '小暑', '大暑', '立秋', '處暑', '白露', '秋分',
        '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
    ];
    const SOLAR_TERMS_CN = [
        '小寒', '大寒', '立春', '雨水', '惊蛰', '春分',
        '清明', '谷雨', '立夏', '小满', '芒种', '夏至',
        '小暑', '大暑', '立秋', '处暑', '白露', '秋分',
        '寒露', '霜降', '立冬', '小雪', '大雪', '冬至'
    ];
    const SOLAR_TERMS_EN = [
        'Minor Cold', 'Major Cold', 'Start of Spring', 'Rain Water', 'Awakening of Insects', 'Spring Equinox',
        'Clear & Bright', 'Grain Rain', 'Start of Summer', 'Grain Buds', 'Grain in Ear', 'Summer Solstice',
        'Minor Heat', 'Major Heat', 'Start of Autumn', 'End of Heat', 'White Dew', 'Autumn Equinox',
        'Cold Dew', 'Frost Descent', 'Start of Winter', 'Minor Snow', 'Major Snow', 'Winter Solstice'
    ];
    const TERM_INFO = [
        0, 21208, 42467, 63836, 85337, 107014, 128867, 150921,
        173149, 195551, 218072, 240693, 263343, 285989, 308563, 331033,
        353350, 375494, 397447, 419210, 440795, 462224, 483532, 504758
    ];

    function lYearDays(y) {
        let sum = 348;
        const info = LUNAR_INFO[y - 1900];
        for (let i = 0x8000; i > 0x8; i >>= 1) {
            sum += (info & i) ? 1 : 0;
        }
        return sum + leapDays(y);
    }

    function leapMonth(y) {
        return LUNAR_INFO[y - 1900] & 0xf;
    }

    function leapDays(y) {
        if (leapMonth(y)) {
            return (LUNAR_INFO[y - 1900] & 0x10000) ? 30 : 29;
        }
        return 0;
    }

    function monthDays(y, m) {
        return (LUNAR_INFO[y - 1900] & (0x10000 >> m)) ? 30 : 29;
    }

    function solarTermDay(y, n) {
        const base = Date.UTC(1900, 0, 6, 2, 5);
        const ms = 31556925974.7 * (y - 1900) + TERM_INFO[n] * 60000;
        return new Date(base + ms).getUTCDate();
    }

    function getSolarTerm(year, month, day, lang) {
        const idx1 = (month - 1) * 2;
        const idx2 = idx1 + 1;
        const d1 = solarTermDay(year, idx1);
        const d2 = solarTermDay(year, idx2);
        const list = lang === 'en' ? SOLAR_TERMS_EN : (lang === 'zh-CN' ? SOLAR_TERMS_CN : SOLAR_TERMS_TW);
        if (day === d1) return list[idx1];
        if (day === d2) return list[idx2];
        return '';
    }

    function formatLunarDay(d, lang) {
        if (lang === 'en') return 'Day ' + d;
        if (d === 10) return '初十';
        if (d === 20) return '二十';
        if (d === 30) return '三十';
        return DAY_TENS[Math.floor(d / 10)] + DAY_ONES[d % 10];
    }

    function solarToLunar(year, month, day, lang) {
        if (year < 1900 || year > 2100) return null;
        let offset = Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(1900, 0, 31)) / 86400000);
        let lYear = 1900;
        for (; lYear <= 2100 && offset > 0; lYear++) {
            const days = lYearDays(lYear);
            if (offset < days) break;
            offset -= days;
        }
        if (offset < 0) {
            lYear--;
            offset += lYearDays(lYear);
        }

        const leap = leapMonth(lYear);
        let isLeap = false;
        let lMonth = 1;
        for (; lMonth <= 12 && offset >= 0; lMonth++) {
            let days;
            if (leap > 0 && lMonth === leap + 1 && !isLeap) {
                --lMonth;
                isLeap = true;
                days = leapDays(lYear);
            } else {
                days = monthDays(lYear, lMonth);
            }
            if (offset < days) break;
            offset -= days;
            if (isLeap && lMonth === leap) {
                isLeap = false;
            }
        }
        const lDay = offset + 1;

        const ganZhi = STEMS[(lYear - 4) % 10] + BRANCHES[(lYear - 4) % 12];
        const zodiac = (lang === 'zh-CN' ? ZODIAC_CN : ZODIAC_TW)[(lYear - 4) % 12];
        const term = getSolarTerm(year, month, day, lang);

        let text;
        if (lang === 'en') {
            text = (isLeap ? 'Leap ' : '') + 'M' + lMonth + ' D' + lDay + (term ? ' · ' + term : '');
        } else {
            const mNames = lang === 'zh-CN' ? MONTH_NAMES_CN : MONTH_NAMES;
            const leapWord = lang === 'zh-CN' ? '闰' : '閏';
            const yearLabel = lang === 'zh-CN' ? '年' : '年';
            text = ganZhi + zodiac + yearLabel + ' · ' + (isLeap ? leapWord : '') + mNames[lMonth - 1] + '月' + formatLunarDay(lDay, lang);
            if (term) text += ' · ' + term;
        }

        return {
            year: lYear,
            month: lMonth,
            day: lDay,
            isLeap: isLeap,
            ganZhi: ganZhi,
            zodiac: zodiac,
            solarTerm: term,
            text: text
        };
    }

    window.ClockApp.Lunar = { solarToLunar: solarToLunar };
})();
