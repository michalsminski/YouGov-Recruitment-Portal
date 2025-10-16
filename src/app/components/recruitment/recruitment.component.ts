import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BehaviorSubject, Observable, Subject, combineLatest } from 'rxjs';
import { takeUntil, map, debounceTime, distinctUntilChanged, startWith } from 'rxjs/operators';

interface Candidate {
  id: string;
  name: string;
  email: string;
  position: string;
  status: 'applied' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected';
  experience: number;
  skills: string[];
  appliedDate: Date;
  lastContact: Date;
  notes: string;
  rating: number;
}

interface Position {
  id: string;
  title: string;
  department: string;
  level: 'junior' | 'mid' | 'senior' | 'lead';
  location: string;
  status: 'open' | 'closed' | 'on-hold';
  requirements: string[];
  description: string;
  postedDate: Date;
}

interface RecruitmentMetrics {
  totalApplications: number;
  activePositions: number;
  hiredThisMonth: number;
  averageTimeToHire: number;
  conversionRate: number;
}

@Component({
  selector: 'app-recruitment',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="recruitment-portal">
      <div class="portal-header">
        <h1>Recruitment Portal</h1>
        <div class="header-actions">
          <button class="btn" (click)="openNewPositionModal()">+ New Position</button>
          <button class="btn btn--secondary" (click)="exportData()">Export Data</button>
        </div>
      </div>

      <!-- Metrics Overview -->
      <div class="metrics-overview">
        <div class="metric-card" *ngFor="let metric of metrics$ | async">
          <div class="metric-icon" [class]="'metric-' + metric.key">
            <span>{{ getMetricIcon(metric.key) }}</span>
          </div>
          <div class="metric-content">
            <h3>{{ metric.label }}</h3>
            <div class="metric-value">{{ metric.value | number }}</div>
            <div class="metric-subtitle">{{ metric.subtitle }}</div>
          </div>
        </div>
      </div>

      <!-- Filters and Search -->
      <div class="filters-section">
        <div class="search-box">
          <input 
            type="text" 
            placeholder="Search candidates..." 
            [(ngModel)]="searchTerm"
            (input)="onSearchChange()">
        </div>
        <div class="filter-controls">
          <select [(ngModel)]="selectedStatus" (change)="onFilterChange()">
            <option value="">All Statuses</option>
            <option value="applied">Applied</option>
            <option value="screening">Screening</option>
            <option value="interview">Interview</option>
            <option value="offer">Offer</option>
            <option value="hired">Hired</option>
            <option value="rejected">Rejected</option>
          </select>
          <select [(ngModel)]="selectedPosition" (change)="onFilterChange()">
            <option value="">All Positions</option>
            <option *ngFor="let position of positions$ | async" [value]="position.id">
              {{ position.title }}
            </option>
          </select>
          <select [(ngModel)]="sortBy" (change)="onSortChange()">
            <option value="appliedDate">Applied Date</option>
            <option value="name">Name</option>
            <option value="rating">Rating</option>
            <option value="experience">Experience</option>
          </select>
        </div>
      </div>

      <!-- Main Content -->
      <div class="main-content">
        <!-- Candidates List -->
        <div class="candidates-section">
          <div class="section-header">
            <h2>Candidates ({{ filteredCandidates$ | async | length }})</h2>
            <div class="view-toggle">
              <button 
                class="btn btn--secondary" 
                [class.active]="viewMode === 'list'"
                (click)="setViewMode('list')">
                List
              </button>
              <button 
                class="btn btn--secondary" 
                [class.active]="viewMode === 'grid'"
                (click)="setViewMode('grid')">
                Grid
              </button>
            </div>
          </div>

          <div class="candidates-container" [class]="'view-' + viewMode">
            <div 
              class="candidate-card" 
              *ngFor="let candidate of filteredCandidates$ | async"
              (click)="selectCandidate(candidate)">
              <div class="candidate-header">
                <div class="candidate-avatar">
                  {{ candidate.name.charAt(0).toUpperCase() }}
                </div>
                <div class="candidate-info">
                  <h3>{{ candidate.name }}</h3>
                  <p>{{ candidate.position }}</p>
                  <div class="candidate-rating">
                    <span *ngFor="let star of getStars(candidate.rating)" [class]="star">★</span>
                  </div>
                </div>
                <div class="candidate-status" [class]="'status-' + candidate.status">
                  {{ candidate.status | titlecase }}
                </div>
              </div>
              
              <div class="candidate-details">
                <div class="detail-item">
                  <span class="label">Experience:</span>
                  <span class="value">{{ candidate.experience }} years</span>
                </div>
                <div class="detail-item">
                  <span class="label">Applied:</span>
                  <span class="value">{{ candidate.appliedDate | date:'short' }}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Skills:</span>
                  <span class="value">{{ candidate.skills.slice(0, 3).join(', ') }}</span>
                </div>
              </div>

              <div class="candidate-actions">
                <button class="btn btn--small" (click)="updateCandidateStatus(candidate, 'interview')">
                  Schedule Interview
                </button>
                <button class="btn btn--small btn--secondary" (click)="viewCandidateDetails(candidate)">
                  View Details
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Selected Candidate Details -->
        <div class="candidate-details-panel" *ngIf="selectedCandidate$ | async as candidate">
          <div class="panel-header">
            <h3>{{ candidate.name }}</h3>
            <button class="btn btn--small btn--secondary" (click)="closeCandidateDetails()">×</button>
          </div>
          
          <div class="panel-content">
            <div class="detail-section">
              <h4>Contact Information</h4>
              <div class="detail-grid">
                <div class="detail-item">
                  <span class="label">Email:</span>
                  <span class="value">{{ candidate.email }}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Position:</span>
                  <span class="value">{{ candidate.position }}</span>
                </div>
                <div class="detail-item">
                  <span class="label">Experience:</span>
                  <span class="value">{{ candidate.experience }} years</span>
                </div>
                <div class="detail-item">
                  <span class="label">Status:</span>
                  <span class="value status-badge" [class]="'status-' + candidate.status">
                    {{ candidate.status | titlecase }}
                  </span>
                </div>
              </div>
            </div>

            <div class="detail-section">
              <h4>Skills</h4>
              <div class="skills-list">
                <span class="skill-tag" *ngFor="let skill of candidate.skills">{{ skill }}</span>
              </div>
            </div>

            <div class="detail-section">
              <h4>Timeline</h4>
              <div class="timeline">
                <div class="timeline-item">
                  <div class="timeline-date">{{ candidate.appliedDate | date:'short' }}</div>
                  <div class="timeline-content">Application submitted</div>
                </div>
                <div class="timeline-item" *ngIf="candidate.lastContact">
                  <div class="timeline-date">{{ candidate.lastContact | date:'short' }}</div>
                  <div class="timeline-content">Last contact</div>
                </div>
              </div>
            </div>

            <div class="detail-section">
              <h4>Notes</h4>
              <textarea 
                [(ngModel)]="candidate.notes" 
                placeholder="Add notes about this candidate..."
                (blur)="updateCandidateNotes(candidate)">
              </textarea>
            </div>

            <div class="detail-section">
              <h4>Actions</h4>
              <div class="action-buttons">
                <button class="btn" (click)="updateCandidateStatus(candidate, 'interview')">
                  Schedule Interview
                </button>
                <button class="btn btn--secondary" (click)="updateCandidateStatus(candidate, 'offer')">
                  Make Offer
                </button>
                <button class="btn btn--secondary" (click)="updateCandidateStatus(candidate, 'rejected')">
                  Reject
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .recruitment-portal {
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

    .metrics-overview {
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
    .metric-positions { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
    .metric-hired { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
    .metric-time { background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%); }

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

    .metric-subtitle {
      font-size: 0.7rem;
      color: #888;
    }

    .filters-section {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      margin-bottom: 2rem;
      display: flex;
      gap: 1rem;
      align-items: center;
      flex-wrap: wrap;
    }

    .search-box input {
      flex: 1;
      min-width: 200px;
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      font-size: 1rem;
    }

    .filter-controls {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
    }

    .filter-controls select {
      padding: 0.75rem;
      border: 1px solid #ddd;
      border-radius: 8px;
      background: white;
      min-width: 150px;
    }

    .main-content {
      display: grid;
      grid-template-columns: 1fr 400px;
      gap: 2rem;
    }

    .candidates-section {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
    }

    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
    }

    .section-header h2 {
      margin: 0;
      color: #333;
    }

    .view-toggle {
      display: flex;
      gap: 0.5rem;
    }

    .view-toggle .btn.active {
      background: #667eea;
      color: white;
    }

    .candidates-container {
      display: grid;
      gap: 1rem;
    }

    .candidates-container.view-list {
      grid-template-columns: 1fr;
    }

    .candidates-container.view-grid {
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    }

    .candidate-card {
      background: white;
      border-radius: 12px;
      padding: 1.5rem;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
      cursor: pointer;
      transition: all 0.3s ease;
      border: 2px solid transparent;
    }

    .candidate-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
      border-color: #667eea;
    }

    .candidate-header {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1rem;
    }

    .candidate-avatar {
      width: 50px;
      height: 50px;
      border-radius: 50%;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 600;
      font-size: 1.2rem;
    }

    .candidate-info {
      flex: 1;
    }

    .candidate-info h3 {
      margin: 0 0 0.25rem 0;
      color: #333;
      font-size: 1.1rem;
    }

    .candidate-info p {
      margin: 0 0 0.5rem 0;
      color: #666;
      font-size: 0.9rem;
    }

    .candidate-rating {
      display: flex;
      gap: 0.25rem;
    }

    .candidate-rating .filled {
      color: #fbbf24;
    }

    .candidate-rating .empty {
      color: #d1d5db;
    }

    .candidate-status {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 500;
      text-transform: uppercase;
    }

    .status-applied { background: #dbeafe; color: #1e40af; }
    .status-screening { background: #fef3c7; color: #92400e; }
    .status-interview { background: #e0e7ff; color: #3730a3; }
    .status-offer { background: #dcfce7; color: #166534; }
    .status-hired { background: #d1fae5; color: #065f46; }
    .status-rejected { background: #fee2e2; color: #991b1b; }

    .candidate-details {
      margin-bottom: 1rem;
    }

    .detail-item {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.5rem;
      font-size: 0.9rem;
    }

    .detail-item .label {
      color: #666;
    }

    .detail-item .value {
      color: #333;
      font-weight: 500;
    }

    .candidate-actions {
      display: flex;
      gap: 0.5rem;
    }

    .btn--small {
      padding: 0.5rem 1rem;
      font-size: 0.8rem;
    }

    .candidate-details-panel {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      height: fit-content;
      position: sticky;
      top: 2rem;
    }

    .panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid #eee;
    }

    .panel-header h3 {
      margin: 0;
      color: #333;
    }

    .detail-section {
      margin-bottom: 1.5rem;
    }

    .detail-section h4 {
      margin: 0 0 1rem 0;
      color: #333;
      font-size: 1rem;
    }

    .detail-grid {
      display: grid;
      gap: 0.75rem;
    }

    .skills-list {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }

    .skill-tag {
      background: #e0e7ff;
      color: #3730a3;
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 500;
    }

    .timeline {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .timeline-item {
      display: flex;
      gap: 1rem;
      align-items: center;
    }

    .timeline-date {
      font-size: 0.8rem;
      color: #666;
      min-width: 80px;
    }

    .timeline-content {
      color: #333;
      font-size: 0.9rem;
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

    .action-buttons {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .status-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.8rem;
      font-weight: 500;
      text-transform: uppercase;
    }

    @media (max-width: 768px) {
      .recruitment-portal {
        padding: 1rem;
      }

      .portal-header {
        flex-direction: column;
        gap: 1rem;
        text-align: center;
      }

      .main-content {
        grid-template-columns: 1fr;
      }

      .filters-section {
        flex-direction: column;
        align-items: stretch;
      }

      .filter-controls {
        justify-content: stretch;
      }

      .filter-controls select {
        flex: 1;
      }
    }
  `]
})
export class RecruitmentComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private candidates$ = new BehaviorSubject<Candidate[]>([]);
  private positions$ = new BehaviorSubject<Position[]>([]);
  private selectedCandidate$ = new BehaviorSubject<Candidate | null>(null);
  private searchTerm$ = new BehaviorSubject<string>('');
  private statusFilter$ = new BehaviorSubject<string>('');
  private positionFilter$ = new BehaviorSubject<string>('');
  private sortBy$ = new BehaviorSubject<string>('appliedDate');

  // Public observables
  filteredCandidates$: Observable<Candidate[]>;
  metrics$: Observable<RecruitmentMetrics[]>;

  // Component state
  searchTerm = '';
  selectedStatus = '';
  selectedPosition = '';
  sortBy = 'appliedDate';
  viewMode: 'list' | 'grid' = 'list';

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
    // Filtered candidates with reactive filtering and sorting
    this.filteredCandidates$ = combineLatest([
      this.candidates$,
      this.searchTerm$.pipe(debounceTime(300), distinctUntilChanged()),
      this.statusFilter$,
      this.positionFilter$,
      this.sortBy$
    ]).pipe(
      map(([candidates, searchTerm, status, position, sortBy]) => {
        let filtered = candidates;

        // Apply search filter
        if (searchTerm) {
          filtered = filtered.filter(candidate =>
            candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            candidate.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            candidate.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
            candidate.skills.some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()))
          );
        }

        // Apply status filter
        if (status) {
          filtered = filtered.filter(candidate => candidate.status === status);
        }

        // Apply position filter
        if (position) {
          filtered = filtered.filter(candidate => candidate.position === position);
        }

        // Apply sorting
        filtered.sort((a, b) => {
          switch (sortBy) {
            case 'name':
              return a.name.localeCompare(b.name);
            case 'rating':
              return b.rating - a.rating;
            case 'experience':
              return b.experience - a.experience;
            case 'appliedDate':
            default:
              return new Date(b.appliedDate).getTime() - new Date(a.appliedDate).getTime();
          }
        });

        return filtered;
      }),
      takeUntil(this.destroy$)
    );

    // Metrics calculation
    this.metrics$ = combineLatest([
      this.candidates$,
      this.positions$
    ]).pipe(
      map(([candidates, positions]) => {
        const totalApplications = candidates.length;
        const activePositions = positions.filter(p => p.status === 'open').length;
        const hiredThisMonth = candidates.filter(c => 
          c.status === 'hired' && 
          new Date(c.appliedDate).getMonth() === new Date().getMonth()
        ).length;
        const averageTimeToHire = this.calculateAverageTimeToHire(candidates);
        const conversionRate = (hiredThisMonth / totalApplications) * 100;

        return [
          {
            key: 'applications',
            label: 'Total Applications',
            value: totalApplications,
            subtitle: 'All time'
          },
          {
            key: 'positions',
            label: 'Active Positions',
            value: activePositions,
            subtitle: 'Currently open'
          },
          {
            key: 'hired',
            label: 'Hired This Month',
            value: hiredThisMonth,
            subtitle: 'New hires'
          },
          {
            key: 'time',
            label: 'Avg Time to Hire',
            value: averageTimeToHire,
            subtitle: 'Days'
          }
        ];
      }),
      takeUntil(this.destroy$)
    );
  }

  private loadMockData() {
    // Mock candidates data
    const mockCandidates: Candidate[] = [
      {
        id: '1',
        name: 'John Smith',
        email: 'john.smith@email.com',
        position: 'Senior Angular Developer',
        status: 'interview',
        experience: 5,
        skills: ['Angular', 'TypeScript', 'RxJS', 'Node.js', 'MongoDB'],
        appliedDate: new Date('2024-01-15'),
        lastContact: new Date('2024-01-20'),
        notes: 'Strong technical background, good communication skills.',
        rating: 4
      },
      {
        id: '2',
        name: 'Sarah Johnson',
        email: 'sarah.johnson@email.com',
        position: 'Frontend Developer',
        status: 'screening',
        experience: 3,
        skills: ['React', 'JavaScript', 'CSS', 'HTML', 'Git'],
        appliedDate: new Date('2024-01-18'),
        lastContact: new Date('2024-01-19'),
        notes: 'Good portfolio, needs more Angular experience.',
        rating: 3
      },
      {
        id: '3',
        name: 'Michael Brown',
        email: 'michael.brown@email.com',
        position: 'Full Stack Developer',
        status: 'offer',
        experience: 7,
        skills: ['Angular', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
        appliedDate: new Date('2024-01-10'),
        lastContact: new Date('2024-01-22'),
        notes: 'Excellent candidate, ready to make offer.',
        rating: 5
      }
    ];

    // Mock positions data
    const mockPositions: Position[] = [
      {
        id: '1',
        title: 'Senior Angular Developer',
        department: 'Engineering',
        level: 'senior',
        location: 'Remote',
        status: 'open',
        requirements: ['Angular', 'TypeScript', '5+ years experience'],
        description: 'Looking for a senior Angular developer to join our team.',
        postedDate: new Date('2024-01-01')
      },
      {
        id: '2',
        title: 'Frontend Developer',
        department: 'Engineering',
        level: 'mid',
        location: 'London',
        status: 'open',
        requirements: ['React/Angular', 'JavaScript', '3+ years experience'],
        description: 'Frontend developer position with modern tech stack.',
        postedDate: new Date('2024-01-05')
      }
    ];

    this.candidates$.next(mockCandidates);
    this.positions$.next(mockPositions);
  }

  private calculateAverageTimeToHire(candidates: Candidate[]): number {
    const hiredCandidates = candidates.filter(c => c.status === 'hired');
    if (hiredCandidates.length === 0) return 0;

    const totalDays = hiredCandidates.reduce((sum, candidate) => {
      const appliedDate = new Date(candidate.appliedDate);
      const hiredDate = new Date(candidate.lastContact);
      return sum + Math.ceil((hiredDate.getTime() - appliedDate.getTime()) / (1000 * 60 * 60 * 24));
    }, 0);

    return Math.round(totalDays / hiredCandidates.length);
  }

  getMetricIcon(key: string): string {
    const icons: { [key: string]: string } = {
      'applications': '📋',
      'positions': '💼',
      'hired': '✅',
      'time': '⏱️'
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
    this.searchTerm$.next(this.searchTerm);
  }

  onFilterChange() {
    this.statusFilter$.next(this.selectedStatus);
    this.positionFilter$.next(this.selectedPosition);
  }

  onSortChange() {
    this.sortBy$.next(this.sortBy);
  }

  setViewMode(mode: 'list' | 'grid') {
    this.viewMode = mode;
  }

  selectCandidate(candidate: Candidate) {
    this.selectedCandidate$.next(candidate);
  }

  closeCandidateDetails() {
    this.selectedCandidate$.next(null);
  }

  updateCandidateStatus(candidate: Candidate, newStatus: Candidate['status']) {
    const candidates = this.candidates$.value;
    const updatedCandidates = candidates.map(c =>
      c.id === candidate.id
        ? { ...c, status: newStatus, lastContact: new Date() }
        : c
    );
    this.candidates$.next(updatedCandidates);
  }

  updateCandidateNotes(candidate: Candidate) {
    const candidates = this.candidates$.value;
    const updatedCandidates = candidates.map(c =>
      c.id === candidate.id ? { ...c, notes: candidate.notes } : c
    );
    this.candidates$.next(updatedCandidates);
  }

  viewCandidateDetails(candidate: Candidate) {
    this.selectCandidate(candidate);
  }

  openNewPositionModal() {
    // Implementation for new position modal
    console.log('Opening new position modal');
  }

  exportData() {
    // Implementation for data export
    console.log('Exporting recruitment data');
  }
}
