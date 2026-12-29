import {
  InventoryStore, NewBus, NewRoute, NewSchedule,
  StoredBus, StoredRoute, StoredSchedule,
} from '../inventory-store';

const copyRoute = (r: StoredRoute): StoredRoute => ({
  ...r,
  stops: r.stops.map((s) => ({ ...s })),
});
const copySchedule = (s: StoredSchedule): StoredSchedule => ({
  ...s,
  daysOfWeek: [...s.daysOfWeek],
});

export class InMemoryInventoryStore extends InventoryStore {
  private buses: StoredBus[] = [];
  private routes: StoredRoute[] = [];
  private schedules: StoredSchedule[] = [];
  private nextId = { bus: 1, route: 1, schedule: 1 };

  setBusActive(id: number, isActive: boolean): void {
    const bus = this.buses.find((b) => b.id === id);
    if (bus) bus.isActive = isActive;
  }

  async findBusByRegistration(registrationNo: string): Promise<StoredBus | null> {
    const bus = this.buses.find((b) => b.registrationNo === registrationNo);
    return bus ? { ...bus } : null;
  }

  async findBus(id: number): Promise<StoredBus | null> {
    const bus = this.buses.find((b) => b.id === id);
    return bus ? { ...bus } : null;
  }

  async createBus(input: NewBus): Promise<StoredBus> {
    const bus: StoredBus = {
      id: this.nextId.bus++,
      operatorId: input.operatorId,
      name: input.name,
      registrationNo: input.registrationNo,
      type: input.type,
      isActive: true,
      seatCount: input.seats.length,
    };
    this.buses.push(bus);
    return { ...bus };
  }

  async findRouteByCities(origin: string, destination: string): Promise<StoredRoute | null> {
    const route = this.routes.find(
      (r) =>
        r.originCity.toLowerCase() === origin.toLowerCase() &&
        r.destinationCity.toLowerCase() === destination.toLowerCase(),
    );
    return route ? copyRoute(route) : null;
  }

  async findRoute(id: number): Promise<StoredRoute | null> {
    const route = this.routes.find((r) => r.id === id);
    return route ? copyRoute(route) : null;
  }

    async createRoute(input: NewRoute): Promise<StoredRoute> {
        const route: StoredRoute = {
        id: this.nextId.route++,
        originCity: input.originCity,
        destinationCity: input.destinationCity,
        distanceKm: input.distanceKm,
        durationMinutes: input.durationMinutes,
        stops: input.stops.map((s) => ({ ...s })),
        };
        this.routes.push(route);
        return copyRoute(route);
    }

  async listSchedulesForBus(busId: number): Promise<StoredSchedule[]> {
    return this.schedules.filter((s) => s.busId === busId).map(copySchedule);
  }

  async createSchedule(input: NewSchedule): Promise<StoredSchedule> {
    const schedule: StoredSchedule = {
      id: this.nextId.schedule++,
      ...input,
      daysOfWeek: [...input.daysOfWeek],
      isActive: true,
    };
    this.schedules.push(schedule);
    return copySchedule(schedule);
  }
}