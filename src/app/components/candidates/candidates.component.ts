import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BehaviorSubject, Observable, Subject, combineLatest } from 'rxjs';
import { takeUntil, map, debounceTime, distinctUntilChanged } from 'rxjs/operators';

interface CandidateApplication {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  position: string;
  applicationDate: Date;
  status: 'pending' | 'reviewed' | 'shortlisted' | 'interviewed' | 'offered' | 'hired' | 'rejected';
  resumeUrl: string;
  coverLetter: string;
  experience: number;
  skills: string[];
  education: string;
  expectedSalary: number;
  availability: string;
  notes: string;
  rating: number;
  interviewScheduled?: Date;
  interviewNotes?: string;
}

interface ApplicationMetrics {
  totalApplications: number;
  pendingReview: number;
  shortlisted: number;
  interviewed: number;
  hired: number;
  averageRating: number;
}

@Component({
  selector: 'app-candidates',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="candidates-portal">
      <div class="portal-header">
        <h1>Candidate Management</h1>
        <div class="header-actions">
          <button class="btn" (click)="bulkAction()">Bulk Actions</button>
          <button class="btn btn--secondary" (click)="exportApplications()">Export</button>
        </div>
      </div>

      <!-- Application Metrics -->
      <div class="metrics-grid">
        <div class="metric-card" *ngFor="let metric of metrics$ | async">
          <div class="metric-icon" [class]="'metric-' + metric.key">
            <span>{{ getMetricIcon(metric.key) }}</span>
          </div>
          <div class="metric-content">
            <h3>{{ metric.label }}</h3>
            <div class="metric-value">{{ metric.value | number }}</div>
            <div class="metric-trend" [class]="metric.trend > 0 ? 'positive' : 'negative'">
              {{ metric.trend > 0 ? '↗' : '↘' }} {{ Math.abs(metric.trend) }}%
            </div>
          </div>
        </div>
      </div>

      <!-- Filters and Search -->
      <div class="filters-panel">
        <div class="search-section">
          <input 
            type="text" 
            placeholder="Search candidates, positions, or skills..." 
            [(ngModel)]="searchQuery"
            (input)="onSearchChange()">
          <button class="btn btn--secondary" (click)="clearFilters()">Clear</button>
        </div>
        
        <div class="filter-section">
          <select [(ngModel)]="statusFilter" (change)="onFilterChange()">
            <option value="">All Statuses</option>
            <option value="pending">Pending Review</option>
            <option value="reviewed">Reviewed</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="interviewed">Interviewed</option>
            <option value="offered">Offered</option>
            <option value="hired">Hired</option>
            <option value="rejected">Rejected</option>
          </select>
          
          <select [(ngModel)]="positionFilter" (change)="onFilterChange()">
            <option value="">All Positions</option>
            <option *ngFor="let position of uniquePositions$ | async" [value]="position">
              {{ position }}
            </option>
          </select>
          
          <select [(ngModel)]="experienceFilter" (change)="onFilterChange()">
            <option value="">All Experience Levels</option>
            <option value="0-2">0-2 years</option>
            <option value="3-5">3-5 years</option>
            <option value="6-10">6-10 years</option>
            <option value="10+">10+ years</option>
          </select>
          
          <select [(ngModel)]="sortBy" (change)="onSortChange()">
            <option value="applicationDate">Application Date</option>
            <option value="name">Name</option>
            <option value="rating">Rating</option>
            <option value="experience">Experience</option>
            <option value="expectedSalary">Expected Salary</option>
          </select>
        </div>
      </div>

      <!-- Applications Table -->
      <div class="applications-table">
        <div class="table-header">
          <h2>Applications ({{ filteredApplications$ | async | length }})</h2>
          <div class="table-actions">
            <label class="checkbox-label">
              <input type="checkbox" [(ngModel)]="selectAll" (change)="toggleSelectAll()">
              Select All
            </label>
          </div>
        </div>

        <div class="table-container">
          <table class="applications-table-content">
            <thead>
              <tr>
                <th>Select</th>
                <th>Candidate</th>
                <th>Position</th>
                <th>Experience</th>
                <th>Skills</th>
                <th>Rating</th>
                <th>Status</th>
                <th>Applied</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let application of filteredApplications$ | async" 
                  [class.selected]="selectedApplications.has(application.id)"
                  [class.highlight]="application.rating >= 4">
                <td>
                  <input type="checkbox" 
                         [checked]="selectedApplications.has(application.id)"
                         (change)="toggleApplicationSelection(application.id)">
                </td>
                <td>
                  <div class="candidate-info">
                    <div class="candidate-avatar">
                      {{ application.candidateName.charAt(0).toUpperCase() }}
                    </div>
                    <div class="candidate-details">
                      <div class="candidate-name">{{ application.candidateName }}</div>
                      <div class="candidate-email">{{ application.candidateEmail }}</div>
                    </div>
                  </div>
                </td>
                <td>
                  <div class="position-info">
                    <div class="position-title">{{ application.position }}</div>
                    <div class="expected-salary">£{{ application.expectedSalary | number }}</div>
                  </div>
                </td>
                <td>
                  <div class="experience-info">
                    <span class="experience-years">{{ application.experience }} years</span>
                    <div class="education">{{ application.education }}</div>
                  </div>
                </td>
                <td>
                  <div class="skills-list">
                    <span class="skill-tag" *ngFor="let skill of application.skills.slice(0, 3)">
                      {{ skill }}
                    </span>
                    <span class="skill-more" *ngIf="application.skills.length > 3">
                      +{{ application.skills.length - 3 }} more
                    </span>
                  </div>
                </td>
                <td>
                  <div class="rating-display">
                    <div class="stars">
                      <span *ngFor="let star of getStars(application.rating)" [class]="star">★</span>
                    </div>
                    <div class="rating-number">{{ application.rating }}/5</div>
                  </div>
                </td>
                <td>
                  <select class="status-select" 
                          [value]="application.status"
                          (change)="updateApplicationStatus(application, $event)">
                    <option value="pending">Pending</option>
                    <option value="reviewed">Reviewed</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="interviewed">Interviewed</option>
                    <option value="offered">Offered</option>
                    <option value="hired">Hired</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </td>
                <td>
                  <div class="date-info">
                    <div class="application-date">{{ application.applicationDate | date:'short' }}</div>
                    <div class="availability">{{ application.availability }}</div>
                  </div>
                </td>
                <td>
                  <div class="action-buttons">
                    <button class="btn btn--small" (click)="viewApplication(application)">
                      View
                    </button>
                    <button class="btn btn--small btn--secondary" (click)="scheduleInterview(application)">
                      Interview
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Application Details Modal -->
      <div class="modal-overlay" *ngIf="selectedApplication$ | async as application" (click)="closeModal()">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ application.candidateName }} - {{ application.position }}</h3>
            <button class="btn btn--small btn--secondary" (click)="closeModal()">×</button>
          </div>
          
          <div class="modal-body">
            <div class="application-details">
              <div class="detail-section">
                <h4>Contact Information</h4>
                <div class="detail-grid">
                  <div class="detail-item">
                    <span class="label">Email:</span>
                    <span class="value">{{ application.candidateEmail }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="label">Expected Salary:</span>
                    <span class="value">£{{ application.expectedSalary | number }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="label">Availability:</span>
                    <span class="value">{{ application.availability }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="label">Education:</span>
                    <span class="value">{{ application.education }}</span>
                  </div>
                </div>
              </div>

              <div class="detail-section">
                <h4>Skills & Experience</h4>
                <div class="skills-grid">
                  <span class="skill-tag" *ngFor="let skill of application.skills">{{ skill }}</span>
                </div>
                <div class="experience-info">
                  <strong>{{ application.experience }} years of experience</strong>
                </div>
              </div>

              <div class="detail-section">
                <h4>Cover Letter</h4>
                <div class="cover-letter">
                  {{ application.coverLetter }}
                </div>
              </div>

              <div class="detail-section">
                <h4>Interview Information</h4>
                <div class="interview-info" *ngIf="application.interviewScheduled; else noInterview">
                  <div class="interview-date">
                    <strong>Scheduled:</strong> {{ application.interviewScheduled | date:'medium' }}
                  </div>
                  <div class="interview-notes" *ngIf="application.interviewNotes">
                    <strong>Notes:</strong> {{ application.interviewNotes }}
                  </div>
                </div>
                <ng-template #noInterview>
                  <p>No interview scheduled yet.</p>
                </ng-template>
              </div>

              <div class="detail-section">
                <h4>Notes</h4>
                <textarea 
                  [(ngModel)]="application.notes" 
                  placeholder="Add notes about this candidate..."
                  (blur)="updateApplicationNotes(application)">
                </textarea>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <div class="modal-actions">
              <button class="btn" (click)="scheduleInterview(application)">
                Schedule Interview
              </button>
              <button class="btn btn--secondary" (click)="updateApplicationStatus(application, { target: { value: 'shortlisted' } })">
                Shortlist
              </button>
              <button class="btn btn--secondary" (click)="updateApplicationStatus(application, { target: { value: 'rejected' } })">
                Reject
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .candidates-portal {
      padding: 2rem;
      max-width: 1400px;
      margin: 0 auto;
    }

    .portal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
    }

    .portal-header h1 {
      font-size: 2.5rem;
      font-weight: 700;
      color: white;
      margin: 0;
    }

    .header-actions {
      display: flex;
      gap: 1rem;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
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
    }

    .metric-icon {
      width: 50px;
      height: 50px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.2rem;
      color: white;
    }

    .metric-applications { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    .metric-pending { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
    .metric-shortlisted { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
    .metric-hired { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }

    .metric-content h3 {
      margin: 0 0 0.25rem 0;
      color: #666;
      font-size: 0.8rem;
      font-weight: 500;
    }

    .metric-value {
      font-size: 1.5rem;
      font-weight: 700;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .metric-trend {
      font-size: 0.7rem;
      font-weight: 600;
    }

    .metric-trend.positive {
      color: #10b981;
    }

    .metric-trend.negative {
      color: #ef4444;
    }

    .filters-panel {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      margin-bottom: 2rem;
    }

    .search-section {
      display: flex;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .search-section input {
      flex: 1;
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-size: 1rem;
    }

    .filter-section {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .filter-section select {
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      background: white;
      min-width: 150px;
    }

    .applications-table {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
    }

    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .table-header h2 {
      margin: 0;
      color: #333;
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-weight: 500;
      color: #333;
    }

    .table-container {
      overflow-x: auto;
    }

    .applications-table-content {
      width: 100%;
      border-collapse: collapse;
    }

    .applications-table-content th,
    .applications-table-content td {
      padding: 1rem;
      text-align: left;
      border-bottom: 1px solid #eee;
    }

    .applications-table-content th {
      background: #f8fafc;
      font-weight: 600;
      color: #333;
      position: sticky;
      top: 0;
    }

    .applications-table-content tr:hover {
      background: #f8fafc;
    }

    .applications-table-content tr.selected {
      background: #e0e7ff;
    }

    .applications-table-content tr.highlight {
      border-left: 4px solid #10b981;
    }

    .candidate-info {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .candidate-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 600;
      font-size: 1rem;
    }

    .candidate-name {
      font-weight: 600;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .candidate-email {
      font-size: 0.8rem;
      color: #666;
    }

    .position-title {
      font-weight: 500;
      color: #333;
      margin-bottom: 0.25rem;
    }

    .expected-salary {
      font-size: 0.8rem;
      color: #666;
    }

    .experience-years {
      font-weight: 500;
      color: #333;
    }

    .education {
      font-size: 0.8rem;
      color: #666;
      margin-top: 0.25rem;
    }

    .skills-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
    }

    .skill-tag {
      background: #e0e7ff;
      color: #3730a3;
      padding: 0.25rem 0.5rem;
      border-radius: 12px;
      font-size: 0.7rem;
      font-weight: 500;
    }

    .skill-more {
      font-size: 0.7rem;
      color: #666;
      font-style: italic;
    }

    .rating-display {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
    }

    .stars {
      display: flex;
      gap: 0.1rem;
    }

    .stars .filled {
      color: #fbbf24;
    }

    .stars .empty {
      color: #d1d5db;
    }

    .rating-number {
      font-size: 0.8rem;
      color: #666;
      font-weight: 500;
    }

    .status-select {
      padding: 0.5rem;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: white;
      font-size: 0.8rem;
    }

    .date-info {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .application-date {
      font-weight: 500;
      color: #333;
    }

    .availability {
      font-size: 0.8rem;
      color: #666;
    }

    .action-buttons {
      display: flex;
      gap: 0.5rem;
    }

    .btn--small {
      padding: 0.5rem 0.75rem;
      font-size: 0.8rem;
    }

    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 2rem;
    }

    .modal-content {
      background: white;
      border-radius: 16px;
      max-width: 800px;
      width: 100%;
      max-height: 90vh;
      overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 1px solid #eee;
    }

    .modal-header h3 {
      margin: 0;
      color: #333;
    }

    .modal-body {
      padding: 1.5rem;
    }

    .detail-section {
      margin-bottom: 2rem;
    }

    .detail-section h4 {
      margin: 0 0 1rem 0;
      color: #333;
      font-size: 1.1rem;
    }

    .detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
    }

    .detail-item {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .detail-item .label {
      font-size: 0.8rem;
      color: #666;
      font-weight: 500;
    }

    .detail-item .value {
      color: #333;
      font-weight: 500;
    }

    .skills-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1rem;
    }

    .experience-info {
      color: #333;
    }

    .cover-letter {
      background: #f8fafc;
      padding: 1rem;
      border-radius: 8px;
      line-height: 1.6;
      color: #333;
    }

    .interview-info {
      background: #f0f9ff;
      padding: 1rem;
      border-radius: 8px;
      border-left: 4px solid #3b82f6;
    }

    .interview-date,
    .interview-notes {
      margin-bottom: 0.5rem;
    }

    .detail-section textarea {
      width: 100%;
      min-height: 100px;
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-family: inherit;
      resize: vertical;
    }

    .modal-footer {
      padding: 1.5rem;
      border-top: 1px solid #eee;
    }

    .modal-actions {
      display: flex;
      gap: 1rem;
      justify-content: flex-end;
    }

    @media (max-width: 768px) {
      .candidates-portal {
        padding: 1rem;
      }

      .portal-header {
        flex-direction: column;
        gap: 1rem;
        text-align: center;
      }

      .search-section {
        flex-direction: column;
      }

      .filter-section {
        flex-direction: column;
      }

      .filter-section select {
        width: 100%;
      }

      .table-container {
        font-size: 0.8rem;
      }

      .applications-table-content th,
      .applications-table-content td {
        padding: 0.5rem;
      }

      .modal-overlay {
        padding: 1rem;
      }

      .modal-actions {
        flex-direction: column;
      }
    }
  `]
})
export class CandidatesComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private applications$ = new BehaviorSubject<CandidateApplication[]>([]);
  private selectedApplication$ = new BehaviorSubject<CandidateApplication | null>(null);
  private searchQuery$ = new BehaviorSubject<string>('');
  private statusFilter$ = new BehaviorSubject<string>('');
  private positionFilter$ = new BehaviorSubject<string>('');
  private experienceFilter$ = new BehaviorSubject<string>('');
  private sortBy$ = new BehaviorSubject<string>('applicationDate');

  // Public observables
  filteredApplications$: Observable<CandidateApplication[]>;
  uniquePositions$: Observable<string[]>;
  metrics$: Observable<ApplicationMetrics[]>;

  // Component state
  searchQuery = '';
  statusFilter = '';
  positionFilter = '';
  experienceFilter = '';
  sortBy = 'applicationDate';
  selectAll = false;
  selectedApplications = new Set<string>();

  Math = Math;

  constructor() {
    this.initializeObservables();
    this.loadMockData();
  }

  ngOnInit() {
    // Component initialization
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeObservables() {
    // Filtered applications with reactive filtering and sorting
    this.filteredApplications$ = combineLatest([
      this.applications$,
      this.searchQuery$.pipe(debounceTime(300), distinctUntilChanged()),
      this.statusFilter$,
      this.positionFilter$,
      this.experienceFilter$,
      this.sortBy$
    ]).pipe(
      map(([applications, searchQuery, status, position, experience, sortBy]) => {
        let filtered = applications;

        // Apply search filter
        if (searchQuery) {
          filtered = filtered.filter(app =>
            app.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            app.candidateEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
            app.position.toLowerCase().includes(searchQuery.toLowerCase()) ||
            app.skills.some(skill => skill.toLowerCase().includes(searchQuery.toLowerCase()))
          );
        }

        // Apply status filter
        if (status) {
          filtered = filtered.filter(app => app.status === status);
        }

        // Apply position filter
        if (position) {
          filtered = filtered.filter(app => app.position === position);
        }

        // Apply experience filter
        if (experience) {
          filtered = filtered.filter(app => {
            const exp = app.experience;
            switch (experience) {
              case '0-2': return exp >= 0 && exp <= 2;
              case '3-5': return exp >= 3 && exp <= 5;
              case '6-10': return exp >= 6 && exp <= 10;
              case '10+': return exp > 10;
              default: return true;
            }
          });
        }

        // Apply sorting
        filtered.sort((a, b) => {
          switch (sortBy) {
            case 'name':
              return a.candidateName.localeCompare(b.candidateName);
            case 'rating':
              return b.rating - a.rating;
            case 'experience':
              return b.experience - a.experience;
            case 'expectedSalary':
              return b.expectedSalary - a.expectedSalary;
            case 'applicationDate':
            default:
              return new Date(b.applicationDate).getTime() - new Date(a.applicationDate).getTime();
          }
        });

        return filtered;
      }),
      takeUntil(this.destroy$)
    );

    // Unique positions for filter dropdown
    this.uniquePositions$ = this.applications$.pipe(
      map(applications => {
        const positions = applications.map(app => app.position);
        return [...new Set(positions)].sort();
      }),
      takeUntil(this.destroy$)
    );

    // Metrics calculation
    this.metrics$ = this.applications$.pipe(
      map(applications => {
        const totalApplications = applications.length;
        const pendingReview = applications.filter(app => app.status === 'pending').length;
        const shortlisted = applications.filter(app => app.status === 'shortlisted').length;
        const interviewed = applications.filter(app => app.status === 'interviewed').length;
        const hired = applications.filter(app => app.status === 'hired').length;
        const averageRating = applications.reduce((sum, app) => sum + app.rating, 0) / applications.length;

        return [
          {
            key: 'applications',
            label: 'Total Applications',
            value: totalApplications,
            trend: 12.5
          },
          {
            key: 'pending',
            label: 'Pending Review',
            value: pendingReview,
            trend: -5.2
          },
          {
            key: 'shortlisted',
            label: 'Shortlisted',
            value: shortlisted,
            trend: 8.7
          },
          {
            key: 'hired',
            label: 'Hired',
            value: hired,
            trend: 15.3
          }
        ];
      }),
      takeUntil(this.destroy$)
    );
  }

  private loadMockData() {
    const mockApplications: CandidateApplication[] = [
      {
        id: '1',
        candidateId: 'c1',
        candidateName: 'Alice Johnson',
        candidateEmail: 'alice.johnson@email.com',
        position: 'Senior Angular Developer',
        applicationDate: new Date('2024-01-15'),
        status: 'shortlisted',
        resumeUrl: '/resumes/alice-johnson.pdf',
        coverLetter: 'I am excited to apply for the Senior Angular Developer position. With 6 years of experience in frontend development, I have worked extensively with Angular, TypeScript, and modern web technologies.',
        experience: 6,
        skills: ['Angular', 'TypeScript', 'RxJS', 'Node.js', 'MongoDB', 'Docker'],
        education: 'BSc Computer Science, University of London',
        expectedSalary: 75000,
        availability: '2 weeks notice',
        notes: 'Strong technical skills, good communication. Ready for technical interview.',
        rating: 4,
        interviewScheduled: new Date('2024-01-25T10:00:00'),
        interviewNotes: 'Technical interview scheduled with development team.'
      },
      {
        id: '2',
        candidateId: 'c2',
        candidateName: 'Bob Smith',
        candidateEmail: 'bob.smith@email.com',
        position: 'Frontend Developer',
        applicationDate: new Date('2024-01-18'),
        status: 'pending',
        resumeUrl: '/resumes/bob-smith.pdf',
        coverLetter: 'I am a passionate frontend developer with 3 years of experience in React and Angular. I am eager to contribute to your team and grow my skills.',
        experience: 3,
        skills: ['React', 'Angular', 'JavaScript', 'CSS', 'HTML', 'Git'],
        education: 'BSc Software Engineering, Manchester University',
        expectedSalary: 45000,
        availability: 'Immediate',
        notes: 'Good portfolio, needs more Angular experience.',
        rating: 3
      },
      {
        id: '3',
        candidateId: 'c3',
        candidateName: 'Carol Davis',
        candidateEmail: 'carol.davis@email.com',
        position: 'Full Stack Developer',
        applicationDate: new Date('2024-01-20'),
        status: 'interviewed',
        resumeUrl: '/resumes/carol-davis.pdf',
        coverLetter: 'Experienced full-stack developer with 8 years of experience. I have worked with various technologies and am comfortable with both frontend and backend development.',
        experience: 8,
        skills: ['Angular', 'Node.js', 'PostgreSQL', 'Docker', 'AWS', 'Python'],
        education: 'MSc Computer Science, Cambridge University',
        expectedSalary: 85000,
        availability: '1 month notice',
        notes: 'Excellent candidate, strong technical background. Interview went very well.',
        rating: 5,
        interviewScheduled: new Date('2024-01-22T14:00:00'),
        interviewNotes: 'Technical interview completed. Candidate demonstrated strong problem-solving skills and deep understanding of Angular architecture.'
      }
    ];

    this.applications$.next(mockApplications);
  }

  getMetricIcon(key: string): string {
    const icons: { [key: string]: string } = {
      'applications': '📋',
      'pending': '⏳',
      'shortlisted': '⭐',
      'hired': '✅'
    };
    return icons[key] || '📊';
  }

  getStars(rating: number): string[] {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(i <= rating ? 'filled' : 'empty');
    }
    return stars;
  }

  onSearchChange() {
    this.searchQuery$.next(this.searchQuery);
  }

  onFilterChange() {
    this.statusFilter$.next(this.statusFilter);
    this.positionFilter$.next(this.positionFilter);
    this.experienceFilter$.next(this.experienceFilter);
  }

  onSortChange() {
    this.sortBy$.next(this.sortBy);
  }

  clearFilters() {
    this.searchQuery = '';
    this.statusFilter = '';
    this.positionFilter = '';
    this.experienceFilter = '';
    this.onSearchChange();
    this.onFilterChange();
  }

  toggleSelectAll() {
    if (this.selectAll) {
      this.filteredApplications$.pipe(takeUntil(this.destroy$)).subscribe(applications => {
        applications.forEach(app => this.selectedApplications.add(app.id));
      });
    } else {
      this.selectedApplications.clear();
    }
  }

  toggleApplicationSelection(applicationId: string) {
    if (this.selectedApplications.has(applicationId)) {
      this.selectedApplications.delete(applicationId);
    } else {
      this.selectedApplications.add(applicationId);
    }
  }

  updateApplicationStatus(application: CandidateApplication, event: any) {
    const newStatus = event.target.value;
    const applications = this.applications$.value;
    const updatedApplications = applications.map(app =>
      app.id === application.id ? { ...app, status: newStatus } : app
    );
    this.applications$.next(updatedApplications);
  }

  updateApplicationNotes(application: CandidateApplication) {
    const applications = this.applications$.value;
    const updatedApplications = applications.map(app =>
      app.id === application.id ? { ...app, notes: application.notes } : app
    );
    this.applications$.next(updatedApplications);
  }

  viewApplication(application: CandidateApplication) {
    this.selectedApplication$.next(application);
  }

  closeModal() {
    this.selectedApplication$.next(null);
  }

  scheduleInterview(application: CandidateApplication) {
    const interviewDate = new Date();
    interviewDate.setDate(interviewDate.getDate() + 7);
    
    const applications = this.applications$.value;
    const updatedApplications = applications.map(app =>
      app.id === application.id 
        ? { 
            ...app, 
            status: 'interviewed',
            interviewScheduled: interviewDate,
            interviewNotes: 'Interview scheduled via recruitment portal'
          } 
        : app
    );
    this.applications$.next(updatedApplications);
    
    this.closeModal();
  }

  bulkAction() {
    console.log('Bulk action on selected applications:', Array.from(this.selectedApplications));
  }

  exportApplications() {
    console.log('Exporting applications data');
  }
}
