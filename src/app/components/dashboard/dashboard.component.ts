import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest, interval, timer } from 'rxjs';
import { takeUntil, map, switchMap, debounceTime, distinctUntilChanged, startWith, catchError } from 'rxjs/operators';

interface DashboardMetrics {
  totalUsers: number;
  activeSessions: number;
  dataPoints: number;
  systemHealth: number;
  lastUpdated: Date;
}

interface RealTimeData {
  timestamp: Date;
  value: number;
  category: string;
  region: string;
}

interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor: string[];
    borderColor: string[];
  }[];
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dashboard">
      <div class="dashboard-header">
        <h1>Executive Dashboard</h1>
        <div class="last-updated">
          Last updated: {{ lastUpdated$ | async | date:'medium' }}
        </div>
      </div>

      <div class="metrics-grid">
        <div class="metric-card" *ngFor="let metric of metrics$ | async">
          <div class="metric-icon" [class]="'icon-' + metric.key">
            <span>{{ getMetricIcon(metric.key) }}</span>
          </div>
          <div class="metric-content">
            <h3>{{ metric.label }}</h3>
            <div class="metric-value">{{ metric.value | number }}</div>
            <div class="metric-change" [class]="metric.trend > 0 ? 'positive' : 'negative'">
              <span>{{ metric.trend > 0 ? '↗' : '↘' }}</span>
              {{ Math.abs(metric.trend) }}%
            </div>
          </div>
        </div>
      </div>

      <div class="dashboard-content">
        <div class="chart-section">
          <div class="card">
            <h2>Real-time Data Stream</h2>
            <div class="chart-container">
              <canvas #realtimeChart width="400" height="200"></canvas>
            </div>
            <div class="chart-controls">
              <button 
                class="btn" 
                [class.btn--secondary]="!isRealTimeEnabled"
                (click)="toggleRealTime()">
                {{ isRealTimeEnabled ? 'Pause' : 'Resume' }} Real-time
              </button>
              <select [(ngModel)]="selectedRegion" (change)="updateRegionFilter()">
                <option value="">All Regions</option>
                <option value="North America">North America</option>
                <option value="Europe">Europe</option>
                <option value="Asia">Asia</option>
                <option value="Oceania">Oceania</option>
              </select>
            </div>
          </div>
        </div>

        <div class="data-section">
          <div class="card">
            <h2>Recent Activity</h2>
            <div class="activity-list">
              <div 
                class="activity-item" 
                *ngFor="let activity of recentActivity$ | async"
                [class]="'activity-' + activity.type">
                <div class="activity-icon">{{ getActivityIcon(activity.type) }}</div>
                <div class="activity-content">
                  <div class="activity-title">{{ activity.title }}</div>
                  <div class="activity-time">{{ activity.timestamp | date:'short' }}</div>
                </div>
                <div class="activity-value">{{ activity.value }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="alerts-section">
        <div class="card">
          <h2>System Alerts</h2>
          <div class="alerts-list">
            <div 
              class="alert-item" 
              *ngFor="let alert of alerts$ | async"
              [class]="'alert-' + alert.severity">
              <div class="alert-icon">{{ getAlertIcon(alert.severity) }}</div>
              <div class="alert-content">
                <div class="alert-title">{{ alert.title }}</div>
                <div class="alert-message">{{ alert.message }}</div>
              </div>
              <div class="alert-time">{{ alert.timestamp | date:'short' }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .dashboard {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
    }

    .dashboard-header h1 {
      font-size: 2.5rem;
      font-weight: 700;
      color: white;
      margin: 0;
    }

    .last-updated {
      color: rgba(255, 255, 255, 0.8);
      font-size: 0.9rem;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
      margin-bottom: 2rem;
    }

    .metric-card {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      display: flex;
      align-items: center;
      gap: 1rem;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      transition: transform 0.3s ease;
    }

    .metric-card:hover {
      transform: translateY(-5px);
    }

    .metric-icon {
      width: 60px;
      height: 60px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.5rem;
      color: white;
    }

    .icon-users { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .icon-sessions { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
    .icon-data { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
    .icon-health { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }

    .metric-content h3 {
      margin: 0 0 0.5rem 0;
      color: #666;
      font-size: 0.9rem;
      font-weight: 500;
    }

    .metric-value {
      font-size: 2rem;
      font-weight: 700;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .metric-change {
      font-size: 0.8rem;
      font-weight: 600;
    }

    .metric-change.positive {
      color: #10b981;
    }

    .metric-change.negative {
      color: #ef4444;
    }

    .dashboard-content {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 2rem;
      margin-bottom: 2rem;
    }

    .chart-container {
      height: 300px;
      margin: 1rem 0;
      background: #f8fafc;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .chart-controls {
      display: flex;
      gap: 1rem;
      align-items: center;
    }

    .chart-controls select {
      padding: 0.5rem;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: white;
    }

    .activity-list {
      max-height: 300px;
      overflow-y: auto;
    }

    .activity-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
      border-bottom: 1px solid #eee;
    }

    .activity-item:last-child {
      border-bottom: none;
    }

    .activity-icon {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      color: white;
    }

    .activity-login { background: #10b981; }
    .activity-data { background: #3b82f6; }
    .activity-error { background: #ef4444; }
    .activity-system { background: #8b5cf6; }

    .activity-content {
      flex: 1;
    }

    .activity-title {
      font-weight: 500;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .activity-time {
      font-size: 0.8rem;
      color: #666;
    }

    .activity-value {
      font-weight: 600;
      color: #333;
    }

    .alerts-section {
      margin-top: 2rem;
    }

    .alerts-list {
      max-height: 400px;
      overflow-y: auto;
    }

    .alert-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
      border-radius: 8px;
      margin-bottom: 0.5rem;
    }

    .alert-info { background: rgba(59, 130, 246, 0.1); border-left: 4px solid #3b82f6; }
    .alert-warning { background: rgba(245, 158, 11, 0.1); border-left: 4px solid #f59e0b; }
    .alert-error { background: rgba(239, 68, 68, 0.1); border-left: 4px solid #ef4444; }

    .alert-icon {
      width: 40px;
      height: 40px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      color: white;
    }

    .alert-info .alert-icon { background: #3b82f6; }
    .alert-warning .alert-icon { background: #f59e0b; }
    .alert-error .alert-icon { background: #ef4444; }

    .alert-content {
      flex: 1;
    }

    .alert-title {
      font-weight: 600;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .alert-message {
      color: #666;
      font-size: 0.9rem;
    }

    .alert-time {
      font-size: 0.8rem;
      color: #666;
    }

    @media (max-width: 768px) {
      .dashboard {
        padding: 1rem;
      }

      .dashboard-header {
        flex-direction: column;
        gap: 1rem;
        text-align: center;
      }

      .dashboard-content {
        grid-template-columns: 1fr;
      }

      .metrics-grid {
        grid-template-columns: 1fr;
      }
    }
  `]
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private realTimeData$ = new BehaviorSubject<RealTimeData[]>([]);
  private isRealTimeEnabled$ = new BehaviorSubject<boolean>(true);
  private selectedRegion$ = new BehaviorSubject<string>('');

  // Observable streams
  metrics$: Observable<any[]>;
  recentActivity$: Observable<any[]>;
  alerts$: Observable<any[]>;
  lastUpdated$: Observable<Date>;

  isRealTimeEnabled = true;
  selectedRegion = '';
  Math = Math;

  constructor(private http: HttpClient) {
    this.initializeObservables();
  }

  ngOnInit() {
    this.startRealTimeDataStream();
    this.loadInitialData();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeObservables() {
    // Metrics observable with reactive updates
    this.metrics$ = interval(5000).pipe(
      startWith(0),
      switchMap(() => this.generateMetrics()),
      takeUntil(this.destroy$)
    );

    // Recent activity with filtering
    this.recentActivity$ = combineLatest([
      this.realTimeData$,
      this.selectedRegion$
    ]).pipe(
      map(([data, region]) => 
        data
          .filter(item => !region || item.region === region)
          .slice(-10)
          .map(item => ({
            type: this.getActivityType(item.category),
            title: `${item.category} activity in ${item.region}`,
            timestamp: item.timestamp,
            value: item.value.toFixed(0)
          }))
      ),
      takeUntil(this.destroy$)
    );

    // System alerts
    this.alerts$ = interval(10000).pipe(
      startWith(0),
      switchMap(() => this.generateAlerts()),
      takeUntil(this.destroy$)
    );

    // Last updated timestamp
    this.lastUpdated$ = interval(1000).pipe(
      map(() => new Date()),
      takeUntil(this.destroy$)
    );
  }

  private startRealTimeDataStream() {
    this.isRealTimeEnabled$.pipe(
      switchMap(enabled => 
        enabled 
          ? interval(2000).pipe(
              map(() => this.generateRealTimeDataPoint()),
              takeUntil(this.destroy$)
            )
          : []
      ),
      takeUntil(this.destroy$)
    ).subscribe(newDataPoint => {
      const currentData = this.realTimeData$.value;
      const updatedData = [...currentData.slice(-50), newDataPoint]; // Keep last 50 points
      this.realTimeData$.next(updatedData);
    });
  }

  private generateRealTimeDataPoint(): RealTimeData {
    const categories = ['Social', 'News', 'Commerce', 'Entertainment', 'Education'];
    const regions = ['North America', 'Europe', 'Asia', 'Oceania', 'South America'];
    
    return {
      timestamp: new Date(),
      value: Math.random() * 1000 + 100,
      category: categories[Math.floor(Math.random() * categories.length)],
      region: regions[Math.floor(Math.random() * regions.length)]
    };
  }

  private generateMetrics(): Observable<any[]> {
    return new Observable(observer => {
      const metrics = [
        {
          key: 'users',
          label: 'Total Users',
          value: Math.floor(Math.random() * 100000) + 500000,
          trend: (Math.random() - 0.5) * 10
        },
        {
          key: 'sessions',
          label: 'Active Sessions',
          value: Math.floor(Math.random() * 10000) + 50000,
          trend: (Math.random() - 0.5) * 15
        },
        {
          key: 'data',
          label: 'Data Points',
          value: Math.floor(Math.random() * 1000000) + 5000000,
          trend: (Math.random() - 0.5) * 8
        },
        {
          key: 'health',
          label: 'System Health',
          value: Math.floor(Math.random() * 20) + 80,
          trend: (Math.random() - 0.5) * 5
        }
      ];
      observer.next(metrics);
      observer.complete();
    });
  }

  private generateAlerts(): Observable<any[]> {
    return new Observable(observer => {
      const alerts = [
        {
          severity: 'info',
          title: 'System Update',
          message: 'Scheduled maintenance completed successfully',
          timestamp: new Date(Date.now() - Math.random() * 3600000)
        },
        {
          severity: 'warning',
          title: 'High Load',
          message: 'Server load is above 80% in North America region',
          timestamp: new Date(Date.now() - Math.random() * 1800000)
        },
        {
          severity: 'error',
          title: 'API Error',
          message: 'Temporary API connectivity issues detected',
          timestamp: new Date(Date.now() - Math.random() * 900000)
        }
      ];
      observer.next(alerts);
      observer.complete();
    });
  }

  private loadInitialData() {
    // Load initial real-time data
    const initialData = Array.from({ length: 20 }, () => this.generateRealTimeDataPoint());
    this.realTimeData$.next(initialData);
  }

  private getActivityType(category: string): string {
    const typeMap: { [key: string]: string } = {
      'Social': 'login',
      'News': 'data',
      'Commerce': 'data',
      'Entertainment': 'data',
      'Education': 'system'
    };
    return typeMap[category] || 'data';
  }

  getMetricIcon(key: string): string {
    const icons: { [key: string]: string } = {
      'users': '👥',
      'sessions': '🔄',
      'data': '📊',
      'health': '💚'
    };
    return icons[key] || '📈';
  }

  getActivityIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'login': '🔐',
      'data': '📊',
      'error': '⚠️',
      'system': '⚙️'
    };
    return icons[type] || '📈';
  }

  getAlertIcon(severity: string): string {
    const icons: { [key: string]: string } = {
      'info': 'ℹ️',
      'warning': '⚠️',
      'error': '❌'
    };
    return icons[severity] || 'ℹ️';
  }

  toggleRealTime() {
    this.isRealTimeEnabled = !this.isRealTimeEnabled;
    this.isRealTimeEnabled$.next(this.isRealTimeEnabled);
  }

  updateRegionFilter() {
    this.selectedRegion$.next(this.selectedRegion);
  }
}
