import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { DataVisualizationComponent } from './data-visualization.component';

describe('DataVisualizationComponent', () => {
  let component: DataVisualizationComponent;
  let fixture: ComponentFixture<DataVisualizationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataVisualizationComponent, HttpClientTestingModule]
    }).compileComponents();

    fixture = TestBed.createComponent(DataVisualizationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with default configuration', () => {
    expect(component.config.showConnections).toBe(true);
    expect(component.config.particleSize).toBe(1.5);
    expect(component.config.animationSpeed).toBe(1);
    expect(component.config.colorScheme).toBe('default');
  });

  it('should update configuration', () => {
    component.config.showConnections = false;
    component.config.particleSize = 2.0;
    component.config.animationSpeed = 1.5;
    component.config.colorScheme = 'heatmap';
    
    component.updateConfig();
    
    expect(component.config.showConnections).toBe(false);
    expect(component.config.particleSize).toBe(2.0);
    expect(component.config.animationSpeed).toBe(1.5);
    expect(component.config.colorScheme).toBe('heatmap');
  });

  it('should calculate unique regions correctly', () => {
    component.dataPoints = [
      { id: '1', country: 'USA', region: 'North America', value: 100, latitude: 0, longitude: 0, timestamp: '', category: 'test' },
      { id: '2', country: 'UK', region: 'Europe', value: 200, latitude: 0, longitude: 0, timestamp: '', category: 'test' },
      { id: '3', country: 'USA', region: 'North America', value: 150, latitude: 0, longitude: 0, timestamp: '', category: 'test' }
    ];
    
    expect(component.uniqueRegions).toBe(2);
  });

  it('should calculate average value correctly', () => {
    component.dataPoints = [
      { id: '1', country: 'USA', region: 'North America', value: 100, latitude: 0, longitude: 0, timestamp: '', category: 'test' },
      { id: '2', country: 'UK', region: 'Europe', value: 200, latitude: 0, longitude: 0, timestamp: '', category: 'test' },
      { id: '3', country: 'USA', region: 'North America', value: 300, latitude: 0, longitude: 0, timestamp: '', category: 'test' }
    ];
    
    expect(component.averageValue).toBe(200);
  });

  it('should handle empty data points', () => {
    component.dataPoints = [];
    expect(component.uniqueRegions).toBe(0);
    expect(component.averageValue).toBeNaN();
  });

  it('should generate mock data with correct structure', () => {
    const mockData = component['generateMockData']();
    
    expect(mockData.length).toBe(200);
    expect(mockData[0]).toHaveProperty('id');
    expect(mockData[0]).toHaveProperty('country');
    expect(mockData[0]).toHaveProperty('region');
    expect(mockData[0]).toHaveProperty('value');
    expect(mockData[0]).toHaveProperty('latitude');
    expect(mockData[0]).toHaveProperty('longitude');
    expect(mockData[0]).toHaveProperty('timestamp');
    expect(mockData[0]).toHaveProperty('category');
  });

  it('should convert lat/lng to 3D coordinates', () => {
    const vector = component['latLngToVector3'](0, 0, 2);
    
    expect(vector).toBeDefined();
    expect(vector.x).toBeCloseTo(0, 5);
    expect(vector.y).toBeCloseTo(2, 5);
    expect(vector.z).toBeCloseTo(0, 5);
  });

  it('should calculate distance between points', () => {
    const point1 = {
      id: '1',
      country: 'USA',
      region: 'North America',
      value: 100,
      latitude: 0,
      longitude: 0,
      timestamp: '',
      category: 'test'
    };
    
    const point2 = {
      id: '2',
      country: 'UK',
      region: 'Europe',
      value: 200,
      latitude: 0,
      longitude: 0,
      timestamp: '',
      category: 'test'
    };
    
    const distance = component['calculateDistance'](point1, point2);
    expect(distance).toBe(0); // Same coordinates should have 0 distance
  });

  it('should handle component destruction', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');
    
    component.ngOnDestroy();
    
    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });
});
