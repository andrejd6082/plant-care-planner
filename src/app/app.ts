import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SyncStatus } from './sync/sync-status';

@Component({
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SyncStatus],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {}
