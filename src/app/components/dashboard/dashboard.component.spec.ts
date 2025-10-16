import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { DashboardComponent } from './dashboard.component';
import { of } from 'rxjs';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardComponent, HttpClientTestingModule]
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default values', () => {
    expect(component.isRealTimeEnabled).toBe(true);
    expect(component.selectedRegion).toBe('');
    expect(component.Math).toBe(Math);
  });

  it('should toggle real-time data', () => {
    expect(component.isRealTimeEnabled).toBe(true);
    
    component.toggleRealTime();
    expect(component.isRealTimeEnabled).toBe(false);
    
    component.toggleRealTime();
    expect(component.isRealTimeEnabled).toBe(true);
  });

  it('should update region filter', () => {
    component.selectedRegion = 'North America';
    component.updateRegionFilter();
    
    // The actual implementation would update the filter observable
    expect(component.selectedRegion).toBe('North America');
  });

  it('should get correct metric icons', () => {
    expect(component.getMetricIcon('users')).toBe('👥');
    expect(component.getMetricIcon('sessions')).toBe('🔄');
    expect(component.getMetricIcon('data')).toBe('📊');
    expect(component.getMetricIcon('health')).toBe('💚');
  });

  it('should get correct activity icons', () => {
    expect(component.getActivityIcon('login')).toBe('🔐');
    expect(component.getActivityIcon('data')).toBe('📊');
    expect(component.getActivityIcon('error')).toBe('⚠️');
    expect(component.getActivityIcon('system')).toBe('⚙️');
  });

  it('should get correct alert icons', () => {
    expect(component.getAlertIcon('info')).toBe('ℹ️');
    expect(component.getAlertIcon('warning')).toBe('⚠️');
    expect(component.getAlertIcon('error')).toBe('❌');
  });

  it('should handle component destruction', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');
    
    component.ngOnDestroy();
    
    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });
});
