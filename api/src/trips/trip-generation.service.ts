import { Injectable, Logger } from '@nestjs/common';
import { planTrips } from './trip-dates';
import { TripGenerationStore } from './trip-generation-store';

export interface GenerationResult {
  created: number;
  skipped: number;
  failedSchedules: number[];
}

@Injectable()
export class TripGenerationService {
  private readonly logger = new Logger(TripGenerationService.name);

  constructor(private readonly store: TripGenerationStore) {}

  async generate(
    now: Date = new Date(),
    horizonDays = 30,
  ): Promise<GenerationResult> {
    const result: GenerationResult = { created: 0, skipped: 0, failedSchedules: [] };

    for (const schedule of await this.store.findActiveSchedules()) {
      try {
        const planned = planTrips({
          daysOfWeek: schedule.daysOfWeek,
          departureTime: schedule.departureTime,
          durationMinutes: schedule.durationMinutes,
          from: now,
          horizonDays,
        });
        for (const trip of planned) {
          const created = await this.store.createTripIfAbsent({
            scheduleId: schedule.id,
            tripDate: trip.tripDate,
            departureAt: trip.departureAt,
            arrivalAt: trip.arrivalAt,
            price: schedule.price,
            seatLabels: schedule.seatLabels,
          });
          if (created) result.created++;
          else result.skipped++;
        }
      } catch (error) {
        result.failedSchedules.push(schedule.id);
        this.logger.warn(
          `Schedule ${schedule.id} failed: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    return result;
  }
}