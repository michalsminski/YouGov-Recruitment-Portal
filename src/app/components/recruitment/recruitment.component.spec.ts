import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RecruitmentComponent } from './recruitment.component';

describe('RecruitmentComponent', () => {
  let component: RecruitmentComponent;
  let fixture: ComponentFixture<RecruitmentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecruitmentComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(RecruitmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.searchTerm).toBe('');
    expect(component.selectedStatus).toBe('');
    expect(component.selectedPosition).toBe('');
    expect(component.sortBy).toBe('appliedDate');
    expect(component.viewMode).toBe('list');
  });

  it('should get correct metric icons', () => {
    expect(component.getMetricIcon('applications')).toBe('📋');
    expect(component.getMetricIcon('positions')).toBe('💼');
    expect(component.getMetricIcon('hired')).toBe('✅');
    expect(component.getMetricIcon('time')).toBe('⏱️');
  });

  it('should generate correct star ratings', () => {
    const stars3 = component.getStars(3);
    expect(stars3).toEqual(['filled', 'filled', 'filled', 'empty', 'empty']);
    
    const stars5 = component.getStars(5);
    expect(stars5).toEqual(['filled', 'filled', 'filled', 'filled', 'filled']);
    
    const stars0 = component.getStars(0);
    expect(stars0).toEqual(['empty', 'empty', 'empty', 'empty', 'empty']);
  });

  it('should update search term', () => {
    component.searchTerm = 'test search';
    component.onSearchChange();
    expect(component.searchTerm).toBe('test search');
  });

  it('should update filters', () => {
    component.selectedStatus = 'interview';
    component.selectedPosition = 'Developer';
    component.onFilterChange();
    
    expect(component.selectedStatus).toBe('interview');
    expect(component.selectedPosition).toBe('Developer');
  });

  it('should update sort order', () => {
    component.sortBy = 'rating';
    component.onSortChange();
    expect(component.sortBy).toBe('rating');
  });

  it('should set view mode', () => {
    component.setViewMode('grid');
    expect(component.viewMode).toBe('grid');
    
    component.setViewMode('list');
    expect(component.viewMode).toBe('list');
  });

  it('should select candidate', () => {
    const mockCandidate = {
      id: '1',
      name: 'Test Candidate',
      email: 'test@email.com',
      position: 'Developer',
      status: 'applied' as const,
      experience: 3,
      skills: ['Angular', 'TypeScript'],
      appliedDate: new Date(),
      lastContact: new Date(),
      notes: '',
      rating: 4
    };
    
    component.selectCandidate(mockCandidate);
    // The actual implementation would update the selected candidate observable
    expect(component['selectedCandidate$'].value).toBe(mockCandidate);
  });

  it('should close candidate details', () => {
    component.closeCandidateDetails();
    expect(component['selectedCandidate$'].value).toBeNull();
  });

  it('should update candidate status', () => {
    const mockCandidate = {
      id: '1',
      name: 'Test Candidate',
      email: 'test@email.com',
      position: 'Developer',
      status: 'applied' as const,
      experience: 3,
      skills: ['Angular', 'TypeScript'],
      appliedDate: new Date(),
      lastContact: new Date(),
      notes: '',
      rating: 4
    };
    
    const initialCandidates = component['candidates$'].value;
    component.updateCandidateStatus(mockCandidate, 'interview');
    
    const updatedCandidates = component['candidates$'].value;
    const updatedCandidate = updatedCandidates.find(c => c.id === '1');
    expect(updatedCandidate?.status).toBe('interview');
  });

  it('should handle component destruction', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');
    
    component.ngOnDestroy();
    
    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });
});
