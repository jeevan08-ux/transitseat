const IST_OFFSET_MIN = 330; 
const DAY_MS = 24 * 60 * 60 * 1000;

export interface PlannedTrip {
  tripDate: string; 
  departureAt: Date; 
  arrivalAt: Date; 
}

export interface PlanTripsInput {
  daysOfWeek: number[]; 
  departureTime: string; 
  durationMinutes: number;
  from?: Date;
  horizonDays?: number;
}

export function istDateString(d: Date): string {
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

  const [y, m, d] = istDateString(from).split('-').map(Number);
  const startDay = Date.UTC(y, m - 1, d);

  const trips: PlannedTrip[] = [];
  for (let i = 0; i < horizonDays; i++) {
    const day = new Date(startDay + i * DAY_MS);
    if (!daysOfWeek.includes(day.getUTCDay())) continue;

    const departureAt = new Date(
      day.getTime() + (minutesIntoDay - IST_OFFSET_MIN) * 60000,
    );
    if (departureAt <= from) continue;

    trips.push({
      tripDate: day.toISOString().slice(0, 10),
      departureAt,
      arrivalAt: new Date(departureAt.getTime() + durationMinutes * 60000),
    });
  }
  return trips;
}