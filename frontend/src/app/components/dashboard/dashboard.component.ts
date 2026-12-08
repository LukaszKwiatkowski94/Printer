import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [RouterOutlet],
    template: `
    <div class="dashboard-container">
      <h1>Dashboard (Phase 6)</h1>
      <router-outlet></router-outlet>
    </div>
  `,
    styleUrls: []
})
export class DashboardComponent {
}
