import { Routes } from '@angular/router';
import { CheckoutPage } from './bookings/checkout-page';
import { authGuard, guestGuard } from './core/auth.guards';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { SeatMapPage } from './seats/seat-map-page';
import { TripSearchPage } from './trips/trip-search-page';


export const routes: Routes = [
  { path: '', component: TripSearchPage  },
  { path: 'trips/:id/checkout', component: CheckoutPage, canActivate: [authGuard] },
  { path: 'trips/:id', component: SeatMapPage },
  { path: 'login', component: Login, canActivate: [guestGuard] },
  { path: 'register', component: Register, canActivate: [guestGuard] },
  { path: '**', redirectTo: '' },
];