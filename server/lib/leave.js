export function countBusinessDays(startDate, endDate, maximum = Infinity) {
  const current = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);
  let days = 0;

  while (current <= end) {
    const weekday = current.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      days += 1;
      if (days >= maximum) return maximum;
    }
    current.setUTCDate(current.getUTCDate() + 1);
  }

  return days;
}

export function balanceFieldNames(type) {
  const suffix = `${type[0].toUpperCase()}${type.slice(1)}`;
  return { entitlement: type, used: `used${suffix}` };
}
