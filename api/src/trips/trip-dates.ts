const IST_OFFSET_MIN = 330; // India time is UTC+5:30, no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;

export interface PlannedTrip {
  tripDate: string; // calendar date in IST, "2026-12-16"
  departureAt: Date; // stored in UTC
  arrivalAt: Date; // stored in UTC
}

export interface PlanTripsInput {
  daysOfWeek: number[]; // 0 = Sunday ... 6 = Saturday
  departureTime: string; // "22:00", India time
  durationMinutes: number;
  from?: Date;
  horizonDays?: number;
}

function istDateString(d: Date): string {
  return new Date(d.getTime() + IST_OFFSET_MIN * 60000)
    .toISOString()
    .slice(0, 10);
}

export function planTrips(input: PlanTripsInput): PlannedTrip[] {
  const { daysOfWeek, departureTime, durationMinutes } = input;
  const from = input.from ?? new Date();
  const horizonDays = input.horizonDays ?? 30;

  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(departureTime)) {
    throw new Error(`Invalid departure time: ${departureTime}`);
  }
  const [hours, minutes] = departureTime.split(':').map(Number);
  const minutesIntoDay = hours * 60 + minutes;

  // Midnight (UTC) of the first calendar day, as seen in India
  const [y, m, d] = istDateString(from).split('-').map(Number);
  const startDay = Date.UTC(y, m - 1, d);

  const trips: PlannedTrip[] = [];
  for (let i = 0; i < horizonDays; i++) {
    const day = new Date(startDay + i * DAY_MS);
    if (!daysOfWeek.includes(day.getUTCDay())) continue;

    const departureAt = new Date(
      day.getTime() + (minutesIntoDay - IST_OFFSET_MIN) * 60000,
    );
    if (departureAt <= from) continue; // already left

    trips.push({
      tripDate: day.toISOString().slice(0, 10),
      departureAt,
      arrivalAt: new Date(departureAt.getTime() + durationMinutes * 60000),
    });
  }
  return trips;
}