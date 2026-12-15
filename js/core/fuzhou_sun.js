/* ==========================================================================
   fuzhou_sun.js — 福建福州纯离线天文日出日落计算器（NOAA / Meeus 标准算法）
   坐标锁定：福建福州 26.0745°N, 119.2965°E（东八区 UTC+8），零联网、零外部依赖。
   严格 ES5 IIFE，全年精度约 ±1–2 分钟，用于驱动 settings.theme === 'auto' 昼夜自动切换。
   ========================================================================== */
(function (global) {
  'use strict';

  var CITY = '福建福州';
  var LAT_DEG = 26.0745;
  var LON_DEG = 119.2965;
  var TZ_HOURS = 8;
  var ZENITH_DEG = 90.833; // 官方日出日落天顶角（含大气折射 34' 与太阳视半径 16'）
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;

  function toDate(input) {
    if (input && typeof input.getTime === 'function') {
      var ms = input.getTime();
      if (!isNaN(ms)) return new Date(ms);
    }
    if (typeof input === 'number' || typeof input === 'string') {
      var parsed = new Date(input);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  }

  function normDeg(deg) {
    var r = deg % 360;
    return r < 0 ? r + 360 : r;
  }

  function pad2(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function formatMinutes(totalMin) {
    var clamped = Math.round(totalMin);
    clamped = ((clamped % 1440) + 1440) % 1440;
    var hh = Math.floor(clamped / 60);
    var mm = clamped % 60;
    return pad2(hh) + ':' + pad2(mm);
  }

  /**
   * 计算给定时刻所在「福州东八区公历日」的日出、正午与日落时刻。
   * 无论宿主操作系统时区为何，均严格按东八区（UTC+8）福州当地历法与经纬度求解。
   */
  function getTimes(dateInput) {
    var d = toDate(dateInput);
    var fzMs = d.getTime() + TZ_HOURS * 3600000;
    var fz = new Date(fzMs);
    var year = fz.getUTCFullYear();
    var month = fz.getUTCMonth() + 1;
    var day = fz.getUTCDate();
    var localMinutes = fz.getUTCHours() * 60 + fz.getUTCMinutes() + fz.getUTCSeconds() / 60;

    // 1. 格里历 -> 儒略日数 JDN（对应当日 12:00 UTC）
    var a = Math.floor((14 - month) / 12);
    var y = year + 4800 - a;
    var m = month + 12 * a - 3;
    var jdn = day + Math.floor((153 * m + 2) / 5) + 365 * y +
      Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;

    // 福州当地时间正午 12:00（UTC+8）= 04:00 UTC = jdn - 8/24
    var jdLocalNoon = jdn - (TZ_HOURS / 24);
    var T = (jdLocalNoon - 2451545.0) / 36525.0;

    // 2. NOAA 太阳黄经、平近点角、轨道偏心率与中心差
    var L0 = normDeg(280.46646 + T * (36000.76983 + T * 0.0003032));
    var M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
    var Mrad = M * DEG2RAD;
    var e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);

    var C = Math.sin(Mrad) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
      Math.sin(2 * Mrad) * (0.019993 - 0.000101 * T) +
      Math.sin(3 * Mrad) * 0.000289;
    var trueLong = L0 + C;
    var omega = 125.04 - 1934.136 * T;
    var lambda = trueLong - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);

    // 3. 黄赤交角与太阳赤纬
    var eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
    var eps = eps0 + 0.00256 * Math.cos(omega * DEG2RAD);
    var epsRad = eps * DEG2RAD;
    var sinDec = Math.sin(epsRad) * Math.sin(lambda * DEG2RAD);
    var declRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));

    // 4. 时差（Equation of Time，单位：分钟）
    var yTan = Math.tan(epsRad / 2);
    yTan = yTan * yTan;
    var L0rad = L0 * DEG2RAD;
    var eqTime = 4 * RAD2DEG * (
      yTan * Math.sin(2 * L0rad) -
      2 * e * Math.sin(Mrad) +
      4 * e * yTan * Math.sin(Mrad) * Math.cos(2 * L0rad) -
      0.5 * yTan * yTan * Math.sin(4 * L0rad) -
      1.25 * e * e * Math.sin(2 * Mrad)
    );

    // 5. 日出日落时角（福州纬度 26.0745°N 恒在极圈外，但仍做安全钳位）
    var latRad = LAT_DEG * DEG2RAD;
    var cosHA = (Math.cos(ZENITH_DEG * DEG2RAD) / (Math.cos(latRad) * Math.cos(declRad))) -
      Math.tan(latRad) * Math.tan(declRad);
    cosHA = Math.max(-1, Math.min(1, cosHA));
    var haDeg = Math.acos(cosHA) * RAD2DEG;

    // 6. 福州当地正午、日出与日落分钟数（东八区自午夜 00:00 起算）
    var solarNoonMinutes = 720 - 4 * LON_DEG - eqTime + TZ_HOURS * 60;
    var sunriseMinutes = solarNoonMinutes - 4 * haDeg;
    var sunsetMinutes = solarNoonMinutes + 4 * haDeg;

    var midnightUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0) - TZ_HOURS * 3600000;
    var sunriseDate = new Date(midnightUtcMs + Math.round(sunriseMinutes * 60000));
    var sunsetDate = new Date(midnightUtcMs + Math.round(sunsetMinutes * 60000));
    var noonDate = new Date(midnightUtcMs + Math.round(solarNoonMinutes * 60000));

    return {
      city: CITY,
      lat: LAT_DEG,
      lon: LON_DEG,
      tzOffsetHours: TZ_HOURS,
      dateKey: year + '-' + pad2(month) + '-' + pad2(day),
      localMinutes: localMinutes,
      sunriseMinutes: sunriseMinutes,
      sunsetMinutes: sunsetMinutes,
      solarNoonMinutes: solarNoonMinutes,
      daylightMinutes: sunsetMinutes - sunriseMinutes,
      sunriseStr: formatMinutes(sunriseMinutes),
      sunsetStr: formatMinutes(sunsetMinutes),
      solarNoonStr: formatMinutes(solarNoonMinutes),
      sunrise: sunriseDate,
      sunset: sunsetDate,
      solarNoon: noonDate,
      isNight: localMinutes < sunriseMinutes || localMinutes >= sunsetMinutes
    };
  }

  function isNightNow(dateInput) {
    return !!getTimes(dateInput).isNight;
  }

  global.FuzhouSun = {
    CITY: CITY,
    LAT: LAT_DEG,
    LON: LON_DEG,
    TZ_OFFSET_HOURS: TZ_HOURS,
    getTimes: getTimes,
    isNightNow: isNightNow
  };
})(typeof window !== 'undefined' ? window : this);
