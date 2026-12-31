export type BusType = 'SEATER' | 'SLEEPER';
export type TripSort = 'departure' | 'price';

export interface TripSearchQuery {
  from: string;
  to: string;
  date: string;
  busType?: BusType;
  sort?: TripSort;
  page?: number;
  pageSize?: number;
}

export interface TripSummary {
  id: number;
  originCity: string;
  destinationCity: string;
  departureAt: string;
  arrivalAt: string;
  busName: string;
  busType: BusType;
  price: number;
  availableSeats: number;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface TripSearchResult {
  items: TripSummary[];
  meta: PageMeta;
}

export interface StopOption {
  id: number;
  name: string;
  offsetMinutes: number;
}

export interface TripStops {
  boarding: StopOption[];
  dropping: StopOption[];
}