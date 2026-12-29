import { NewTrip,ScheduleInfo,TripGenerationStore,} from '../trip-generation-store';

export class InMemoryTripGenerationStore extends TripGenerationStore {
  schedules: ScheduleInfo[] = [];
  trips: NewTrip[] = [];

  async findActiveSchedules(): Promise<ScheduleInfo[]> {
    return this.schedules.map((s) => ({
      ...s,
      daysOfWeek: [...s.daysOfWeek],
      seatLabels: [...s.seatLabels],
    }));
  }

  async createTripIfAbsent(trip: NewTrip): Promise<boolean> {
    const exists = this.trips.some(
      (t) => t.scheduleId === trip.scheduleId && t.tripDate === trip.tripDate,
    );
    if (exists) return false;
    this.trips.push({ ...trip, seatLabels: [...trip.seatLabels] });
    return true;
  }
}