const ALLOWED_MOODS = new Set([
    "Really low",
    "A bit down",
    "Okay",
    "Pretty good",
    "Great"
]);


function isValidIanaTimezone(timezone) {
    if (typeof timezone !== "string" || !timezone.trim() || timezone.length > 100) {
        return false;
    }

    try {
        new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format();
        return true;
    } catch {
        return false;
    }
}


function getMoodCycleDate(timezone, now = new Date()) {
    if (!isValidIanaTimezone(timezone)) {
        throw new TypeError("A valid IANA timezone is required.");
    }

    const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        hourCycle: "h23"
    }).formatToParts(now);
    const local = Object.fromEntries(parts.map(part => [part.type, part.value]));
    const day = Number(local.day) - (Number(local.hour) < 6 ? 1 : 0);
    const cycleDate = new Date(Date.UTC(
        Number(local.year),
        Number(local.month) - 1,
        day
    ));

    return cycleDate.toISOString().slice(0, 10);
}


module.exports = { ALLOWED_MOODS, getMoodCycleDate, isValidIanaTimezone };
