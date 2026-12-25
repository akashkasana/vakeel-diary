/* Vakeel Diary — eCourts SMS/email text parser.
   Extracts CNR, case number and hearing date from pasted text.
   Works in the browser (window.VakeelParser) and in Node (module.exports) for tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VakeelParser = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
    may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7,
    sep: 8, sept: 8, september: 8, oct: 9, october: 9, nov: 10, november: 10,
    dec: 11, december: 11
  };

  function pad(n) { return String(n).padStart(2, '0'); }

  function toISO(year, monthIndex, day) {
    if (monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) return null;
    var d = new Date(Date.UTC(year, monthIndex, day));
    if (d.getUTCFullYear() !== year || d.getUTCMonth() !== monthIndex || d.getUTCDate() !== day) return null;
    return year + '-' + pad(monthIndex + 1) + '-' + pad(day);
  }

  /* CNR is 16 characters: 4 letters (state/district/court) + 12 digits, e.g. DLSW040034332026 */
  function extractCNR(text) {
    var m = String(text || '').toUpperCase().match(/\b[A-Z]{4}\d{12}\b/);
    return m ? m[0] : '';
  }

  /* Case numbers look like: CC NI Act/725/2026, CS SCJ/2166/2026, Mt. Case/502/2026, Ct. Cases/623/2026 */
  function extractCaseNumber(text) {
    var t = String(text || '');
    var labelled = t.match(/(?:case\s*(?:no\.?|number)|cnr\s*no\.?)\s*[:\-]?\s*([A-Za-z][A-Za-z.\s]{0,24}?\/\d{1,7}\/\d{4})/i);
    if (labelled) return labelled[1].replace(/\s+/g, ' ').trim();
    var generic = t.match(/\b([A-Z][A-Za-z.]{0,12}(?:\s+[A-Za-z.]{1,12}){0,3}\/\d{1,7}\/\d{4})\b/);
    return generic ? generic[1].replace(/\s+/g, ' ').trim() : '';
  }

  function allDates(text) {
    var t = String(text || '');
    var found = [];
    var m;
    // 18-01-2027, 18/01/2027, 18.01.2027 (Indian day-first)
    var re1 = /\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/g;
    while ((m = re1.exec(t)) !== null) {
      var iso1 = toISO(+m[3], +m[2] - 1, +m[1]);
      if (iso1) found.push({ iso: iso1, index: m.index });
    }
    // 18 Jan 2027 / 18 January 2027 / 18-Jan-2027
    var re2 = /\b(\d{1,2})[\s\-]+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)[\s,\-]+(\d{4})\b/gi;
    while ((m = re2.exec(t)) !== null) {
      var iso2 = toISO(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
      if (iso2) found.push({ iso: iso2, index: m.index });
    }
    // Jan 18, 2027
    var re3 = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2}),?\s+(\d{4})\b/gi;
    while ((m = re3.exec(t)) !== null) {
      var iso3 = toISO(+m[3], MONTHS[m[1].toLowerCase()], +m[2]);
      if (iso3) found.push({ iso: iso3, index: m.index });
    }
    return found.sort(function (a, b) { return a.index - b.index; });
  }

  /* Prefer a date that follows words like "next date", "listed on", "hearing on", "fixed for". */
  function extractNextDate(text) {
    var t = String(text || '');
    var dates = allDates(t);
    if (!dates.length) return '';
    var cue = /(next\s+date|listed\s+on|hearing\s+on|fixed\s+for|adjourned\s+to|posted\s+on|tareekh|tarikh)/gi;
    var m, best = null;
    while ((m = cue.exec(t)) !== null) {
      for (var i = 0; i < dates.length; i++) {
        if (dates[i].index >= m.index && dates[i].index - m.index < 80) { best = dates[i]; break; }
      }
      if (best) break;
    }
    if (best) return best.iso;
    // Otherwise take the last date in the message (usually the upcoming one).
    return dates[dates.length - 1].iso;
  }

  function extractCourt(text) {
    var t = String(text || '');
    var m = t.match(/(?:court|before)\s*[:\-]\s*([^\n,;]{3,60})/i);
    if (m) return m[1].trim();
    m = t.match(/\b((?:district\s+)?(?:family\s+)?court[s]?\s*,\s*[A-Za-z ]{3,40})/i);
    return m ? m[1].trim() : '';
  }

  function parseCourtMessage(text) {
    return {
      cnr: extractCNR(text),
      caseNumber: extractCaseNumber(text),
      nextDate: extractNextDate(text),
      court: extractCourt(text)
    };
  }

  return {
    extractCNR: extractCNR,
    extractCaseNumber: extractCaseNumber,
    extractNextDate: extractNextDate,
    extractCourt: extractCourt,
    parseCourtMessage: parseCourtMessage
  };
});
