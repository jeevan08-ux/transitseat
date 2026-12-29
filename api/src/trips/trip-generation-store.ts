export interface ScheduleInfo {
  id: number;
  departureTime: string; 
  daysOfWeek: number[]; 
  durationMinutes: number;
  price: number;
  seatLabels: string[];
}

export interface NewTrip {
  scheduleId: number;
  tripDate: string;
  departureAt: Date;
  arrivalAt: Date;
  price: number;
  seatLabels: string[];
}

export abstract class TripGenerationStore {
  abstract findActiveSchedules(): Promise<ScheduleInfo[]>;

  abstract createTripIfAbsent(trip: NewTrip): Promise<boolean>;
}