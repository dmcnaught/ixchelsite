// ============================
//  Shared Rate & Season Data
// ============================
// Single source of truth for rates, seasons, and room mappings.
// Used by both the browser calculator (js/calculator.js) and
// the Node.js scraper (_scraper/scrape-calendar.js).
//
// Rate data from 2026 and 2027 rate charts
// Seasons indexed: [2026 Seasons 0-1], [2027 Seasons 2-9]
// Updated Dec 19, 2026: past months removed; Dec 19-20 (2nd yield), Holiday & Jan 2027 (3rd yield), Mar 2027 (2nd yield)

const RATES = {
    "Standard Room":                 [305, 560, 493, 393, 393, 268, 189, 173, 189, 352],
    "One Bedroom Suite":             [395, 650, 583, 483, 483, 362, 284, 268, 284, 436],
    "One Bedroom Suite Beachfront":  [445, 700, 633, 533, 533, 415, 336, 320, 336, 530],
    "One Bedroom Penthouse":         [495, 750, 683, 583, 583, 467, 389, 373, 389, 583],
    "One Bedroom Premium Penthouse": [535, 790, 723, 623, 623, 509, 431, 415, 431, 635],
    "Two Bedroom Suite":             [595, 850, 783, 683, 683, 572, 494, 478, 494, 698],
    "Deluxe Two Bedroom Suite":      [640, 895, 828, 728, 728, 620, 541, 525, 541, 746],
    "Two Bedroom Suite Beachfront":  [685, 940, 873, 773, 773, 667, 588, 572, 588, 793],
    "Two Bedroom Penthouse":         [765, 1020, 953, 853, 853, 751, 672, 656, 672, 845],
    "Two Bedroom Premium Penthouse": [955, 1210, 1143, 1043, 1043, 950, 872, 856, 872, 1003],
    "Three Bedroom Penthouse":       [1060, 1315, 1248, 1148, 1148, 1061, 982, 966, 982, 1108]
};

const SEASON_LABELS = [
    "Dec 19 \u2013 Dec 20 (2026)",
    "Dec 21 \u2013 Jan 2 (2026/27)",
    "Jan 3 \u2013 Jan 31 (2027)",
    "Feb 1 \u2013 Feb 28 (2027)",
    "Mar 1 \u2013 Mar 31 (2027)",
    "Apr 1 \u2013 Apr 30 (2027)",
    "May 1 \u2013 Aug 31 (2027)",
    "Sep 1 \u2013 Oct 31 (2027)",
    "Nov 1 \u2013 Dec 20 (2027)",
    "Dec 21 \u2013 Jan 2 (2027/28)"
];

const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
];

const OUR_ROOMS = ["Standard Room", "One Bedroom Suite", "Two Bedroom Suite"];

const OUR_ROOM_LABELS = {
    "Standard Room": "Room 603 \u2014 Standard Room",
    "One Bedroom Suite": "Room 604 \u2014 One Bedroom Suite",
    "Two Bedroom Suite": "Rooms 603 & 604 \u2014 Two Bedroom Suite"
};

// Maps our room types to room numbers for availability checking
const ROOM_NUMBERS = {
    "Standard Room": ["2603"],
    "One Bedroom Suite": ["2604"],
    "Two Bedroom Suite": ["2603", "2604"]
};

// Room number → room type when booked individually
const ROOM_TYPE = { '2603': 'Standard Room', '2604': 'One Bedroom Suite' };

function getSeason(date) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    if (year >= 2027) {
        if (year === 2027 && month === 1 && day <= 2) return 1;  // Holiday 2026/27 (3rd yield)
        if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) return 9; // Holiday 2027/28
        if (month === 1 && day >= 3) return 2;                                   // Jan 3-31 (3rd yield)
        if (month === 2) return 3;                                               // Feb (2nd yield)
        if (month === 3) return 4;                                               // Mar (2nd yield)
        if (month === 4) return 5;                                               // Apr (rack)
        if (month >= 5 && month <= 8) return 6;                                  // May-Aug (rack)
        if (month >= 9 && month <= 10) return 7;                                 // Sep-Oct (rack)
        if (month === 11 || (month === 12 && day <= 20)) return 8;               // Nov-Dec 20 (rack)
        return 2;
    }

    // 2026 seasons (Dec 19 onward)
    if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) return 1;  // Holiday 2026/27 (3rd yield)
    return 0;                                                                // Dec 19-20 (2nd yield)
}

// ==========================================
//  Historical Rate Schedules & Booking Eras
// ==========================================
// When guests book months in advance, their locked-in reservation rate
// reflects the rate sheet active when the hotel issued the rates for that period.
// Ixchel PMS reservation numbers are sequential, allowing us to estimate
// which rate schedule was active when a reservation was booked.
//
// When the hotel notifies of future rate updates:
// 1. Update RATES and getSeason above with the new rates.
// 2. Set maxResNumber on the previous era to the reservation # cutoff.
// 3. Append the new era with maxResNumber: Infinity.

function getNightlyRateEra1(date, roomType) {
    // Era 1: Jan 30 - May 19, 2026 (Initial 2026/2027 rate charts)
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const rates = {
        "Standard Room":    [380, 255, 180, 165, 180, 335, 268, 189, 173, 189, 352],
        "One Bedroom Suite":[470, 345, 270, 255, 270, 415, 362, 284, 268, 284, 436],
        "Two Bedroom Suite":[670, 545, 470, 455, 470, 665, 572, 494, 478, 494, 698]
    }[roomType];
    if (!rates) return null;

    let s = 0;
    if (year >= 2027) {
        if (year === 2027 && month === 1 && day <= 2) s = 5;
        else if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) s = 10;
        else if (month >= 1 && month <= 4) s = 6;
        else if (month >= 5 && month <= 8) s = 7;
        else if (month >= 9 && month <= 10) s = 8;
        else if (month === 11 || (month === 12 && day <= 20)) s = 9;
        else s = 6;
    } else {
        if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) s = 5;
        else if (month >= 1 && month <= 4) s = 0;
        else if (month >= 5 && month <= 7) s = 1;
        else if (month === 8) s = 2;
        else if (month >= 9 && month <= 10) s = 3;
        else if (month === 11 || (month === 12 && day <= 20)) s = 4;
        else s = 0;
    }
    return rates[s];
}

function getNightlyRateEra2(date, roomType) {
    // Era 2: May 20 - Sep 2, 2026 (Summer yield updates & Feb 2027 premium breakout)
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const rates = {
        "Standard Room":    [380, 255, 305, 305, 180, 165, 255, 180, 335, 268, 343, 268, 189, 173, 189, 352],
        "One Bedroom Suite":[470, 345, 395, 395, 270, 255, 345, 270, 415, 362, 433, 362, 284, 268, 284, 436],
        "Two Bedroom Suite":[670, 545, 595, 595, 470, 455, 545, 470, 665, 572, 633, 572, 494, 478, 494, 698]
    }[roomType];
    if (!rates) return null;

    let s = 0;
    if (year >= 2027) {
        if (year === 2027 && month === 1 && day <= 2) s = 8;
        else if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) s = 15;
        else if (month === 1 && day >= 3) s = 9;
        else if (month === 2) s = 10;
        else if (month >= 3 && month <= 4) s = 11;
        else if (month >= 5 && month <= 8) s = 12;
        else if (month >= 9 && month <= 10) s = 13;
        else if (month === 11 || (month === 12 && day <= 20)) s = 14;
        else s = 9;
    } else {
        if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) s = 8;
        else if (month >= 1 && month <= 4) s = 0;
        else if (month === 5 && day <= 20) s = 1;
        else if ((month === 5 && day >= 21) || month === 6) s = 2;
        else if (month === 7) s = 3;
        else if (month === 8) s = 4;
        else if (month >= 9 && month <= 10) s = 5;
        else if (month === 11) s = 6;
        else if (month === 12 && day <= 20) s = 7;
        else s = 0;
    }
    return rates[s];
}

function getNightlyRateEra3(date, roomType) {
    // Era 3: Sep 3 - Dec 18, 2026 (Fall yield updates)
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();

    const rates = {
        "Standard Room":    [165, 305, 255, 460, 343, 393, 343, 268, 189, 173, 189, 352],
        "One Bedroom Suite":[255, 395, 345, 550, 433, 483, 433, 362, 284, 268, 284, 436],
        "Two Bedroom Suite":[455, 595, 545, 750, 633, 683, 633, 572, 494, 478, 494, 698]
    }[roomType];
    if (!rates) return null;

    let s = 0;
    if (year >= 2027) {
        if (year === 2027 && month === 1 && day <= 2) s = 3;
        else if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) s = 11;
        else if (month === 1 && day >= 3) s = 4;
        else if (month === 2) s = 5;
        else if (month === 3) s = 6;
        else if (month === 4) s = 7;
        else if (month >= 5 && month <= 8) s = 8;
        else if (month >= 9 && month <= 10) s = 9;
        else if (month === 11 || (month === 12 && day <= 20)) s = 10;
        else s = 4;
    } else {
        if ((month === 12 && day >= 21) || (month === 1 && day <= 2)) s = 3;
        else if (month >= 9 && month <= 10) s = 0;
        else if (month === 11) s = 1;
        else if (month === 12 && day <= 20) s = 2;
        else s = 0;
    }
    return rates[s];
}

function getNightlyRateCurrent(date, roomType) {
    // Era 4: Dec 19, 2026 - Present (Current active rates)
    const rates = RATES[roomType];
    if (!rates) return null;
    const season = getSeason(date);
    return rates[season];
}

const RATE_SCHEDULES = [
    {
        id: '2026_spring',
        name: 'Jan 30 – May 19, 2026 (Initial Rates)',
        maxResNumber: 111730,
        getNightlyRate: getNightlyRateEra1
    },
    {
        id: '2026_summer',
        name: 'May 20 – Sep 2, 2026 (Summer Yield Updates)',
        maxResNumber: 114535,
        getNightlyRate: getNightlyRateEra2
    },
    {
        id: '2026_fall',
        name: 'Sep 3 – Dec 18, 2026 (Fall Yield Updates)',
        maxResNumber: 116855,
        getNightlyRate: getNightlyRateEra3
    },
    {
        id: 'current',
        name: 'Dec 19, 2026 – Present (Current)',
        maxResNumber: Infinity,
        getNightlyRate: getNightlyRateCurrent
    }
];

function getRateSchedule(resNumber) {
    if (!resNumber) return RATE_SCHEDULES[RATE_SCHEDULES.length - 1];
    const match = String(resNumber).match(/^(\d+)/);
    const base = match ? match[1] : resNumber;
    const num = parseInt(base, 10);
    if (isNaN(num)) return RATE_SCHEDULES[RATE_SCHEDULES.length - 1];
    for (const schedule of RATE_SCHEDULES) {
        if (num <= schedule.maxResNumber) {
            return schedule;
        }
    }
    return RATE_SCHEDULES[RATE_SCHEDULES.length - 1];
}

function getCurrentRateSchedule() {
    return RATE_SCHEDULES[RATE_SCHEDULES.length - 1];
}

// Node.js: export for require(); Browser: already available as globals via <script>
if (typeof module !== 'undefined') {
    module.exports = {
        RATES,
        SEASON_LABELS,
        MONTH_NAMES,
        OUR_ROOMS,
        OUR_ROOM_LABELS,
        ROOM_NUMBERS,
        ROOM_TYPE,
        getSeason,
        RATE_SCHEDULES,
        getRateSchedule,
        getCurrentRateSchedule
    };
}
