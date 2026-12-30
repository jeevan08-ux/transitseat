import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ApiService } from './core/api.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private api = inject(ApiService);
  apiStatus = signal<'checking' | 'up' | 'down'>('checking');

  ngOnInit() {
    this.api.get<{ status: string }>('/health').subscribe({
      next: () => this.apiStatus.set('up'),
      error: () => this.apiStatus.set('down'),
    });
  }
}