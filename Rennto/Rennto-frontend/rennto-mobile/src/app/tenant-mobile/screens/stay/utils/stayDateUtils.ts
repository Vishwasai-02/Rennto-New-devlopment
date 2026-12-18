/**
 * Calculates payment due date and recurring cycle dynamically based on the tenant's check-in date.
 * - If move-in payment is NOT completed yet, the payment is due on the check-in date itself.
 * - If current cycle is fully paid, the next recurring rent is due on the same day next month.
 */
export function calculateDueDateFromCheckIn(
  checkInDateStr?: string,
  isPaidInFull: boolean = false
): {
  dueDateFormatted: string;
  dueDaysNotice: string;
  dueDay: number;
} {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let day = now.getDate();
  let checkInObj: Date | null = null;

  if (checkInDateStr && checkInDateStr !== 'Immediate') {
    try {
      const cleanStr = String(checkInDateStr).trim();
      const isSlash = cleanStr.includes('/');
      const dateOnly = cleanStr.split('T')[0];
      const parts = isSlash ? dateOnly.split('/') : dateOnly.split('-');
      if (parts.length === 3) {
        if (isSlash) {
          // Format: DD/MM/YYYY
          day = parseInt(parts[0], 10);
          checkInObj = new Date(parseInt(parts[2], 10), parseInt(parts[1], 10) - 1, day);
        } else {
          // Format: YYYY-MM-DD
          day = parseInt(parts[2], 10);
          checkInObj = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, day);
        }
      } else {
        const parsed = new Date(cleanStr);
        if (!isNaN(parsed.getTime())) {
          checkInObj = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
          day = checkInObj.getDate();
        }
      }
    } catch {
      day = now.getDate();
    }
  }

  if (isNaN(day) || day < 1 || day > 31) {
    day = checkInObj && !isNaN(checkInObj.getDate()) ? checkInObj.getDate() : now.getDate();
  }

  // 1. If payment is NOT yet completed in full, payment is due on the check-in date!
  if (!isPaidInFull) {
    if (checkInObj && !isNaN(checkInObj.getTime())) {
      const formatted = checkInObj.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
      return {
        dueDateFormatted: formatted,
        dueDaysNotice: `Due on Check-in (${formatted})`,
        dueDay: day,
      };
    }
    return {
      dueDateFormatted: 'Due on Check-in',
      dueDaysNotice: 'Payment Incomplete',
      dueDay: day,
    };
  }

  // 2. If payment IS completed for current cycle, next recurring rent is due on check-in day of next month!
  let month: number;
  let year: number;

  if (checkInObj && !isNaN(checkInObj.getTime()) && checkInObj >= todayStart) {
    // New/upcoming stay paid in full: first month starts on check-in date, so next due is 1 month after check-in
    month = checkInObj.getMonth() + 1;
    year = checkInObj.getFullYear();
  } else {
    month = now.getMonth();
    year = now.getFullYear();
    if (now.getDate() >= day) {
      month += 1;
    }
  }

  if (month > 11) {
    year += Math.floor(month / 12);
    month = month % 12;
  }

  // Clamp day to maximum available days in that month (e.g. 31st in a 30-day month)
  const maxDaysInNextMonth = new Date(year, month + 1, 0).getDate();
  const safeDay = Math.min(day, maxDaysInNextMonth);
  const nextDueObj = new Date(year, month, safeDay);

  const formattedNext = nextDueObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return {
    dueDateFormatted: formattedNext,
    dueDaysNotice: 'Paid for current cycle',
    dueDay: safeDay,
  };
}
