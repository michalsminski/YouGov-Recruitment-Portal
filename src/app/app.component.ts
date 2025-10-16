import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <nav class="nav">
      <div class="container nav__container">
        <a routerLink="/dashboard" class="nav__logo">YouGov Portfolio</a>
        <ul class="nav__links">
          <li><a routerLink="/dashboard" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" class="nav__link">Dashboard</a></li>
          <li><a routerLink="/data-visualization" routerLinkActive="active" class="nav__link">3D Visualization</a></li>
          <li><a routerLink="/recruitment" routerLinkActive="active" class="nav__link">Recruitment</a></li>
          <li><a routerLink="/candidates" routerLinkActive="active" class="nav__link">Candidates</a></li>
        </ul>
      </div>
    </nav>
    
    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: []
})
export class AppComponent {
  title = 'YouGov Portfolio Project';
}
