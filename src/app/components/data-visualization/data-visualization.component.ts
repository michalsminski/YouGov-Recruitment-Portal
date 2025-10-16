import { Component, ElementRef, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, combineLatest } from 'rxjs';
import { takeUntil, map, switchMap, debounceTime } from 'rxjs/operators';
import * as THREE from 'three';

interface DataPoint {
  id: string;
  country: string;
  region: string;
  value: number;
  latitude: number;
  longitude: number;
  timestamp: string;
  category: string;
}

interface VisualizationConfig {
  showConnections: boolean;
  particleSize: number;
  animationSpeed: number;
  colorScheme: 'default' | 'heatmap' | 'category';
}

@Component({
  selector: 'app-data-visualization',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="visualization-container">
      <div class="controls-panel">
        <h2>Global User Interaction Data</h2>
        <div class="controls">
          <div class="control-group">
            <label>Show Connections:</label>
            <input type="checkbox" [(ngModel)]="config.showConnections" (change)="updateConfig()">
          </div>
          <div class="control-group">
            <label>Particle Size:</label>
            <input type="range" min="0.5" max="3" step="0.1" [(ngModel)]="config.particleSize" (input)="updateConfig()">
            <span>{{ config.particleSize }}</span>
          </div>
          <div class="control-group">
            <label>Animation Speed:</label>
            <input type="range" min="0.1" max="2" step="0.1" [(ngModel)]="config.animationSpeed" (input)="updateConfig()">
            <span>{{ config.animationSpeed }}</span>
          </div>
          <div class="control-group">
            <label>Color Scheme:</label>
            <select [(ngModel)]="config.colorScheme" (change)="updateConfig()">
              <option value="default">Default</option>
              <option value="heatmap">Heatmap</option>
              <option value="category">Category</option>
            </select>
          </div>
        </div>
        <div class="stats">
          <div class="stat">
            <span class="stat-label">Total Data Points:</span>
            <span class="stat-value">{{ dataPoints.length }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">Active Regions:</span>
            <span class="stat-value">{{ uniqueRegions }}</span>
          </div>
          <div class="stat">
            <span class="stat-label">Avg Value:</span>
            <span class="stat-value">{{ averageValue | number:'1.1-1' }}</span>
          </div>
        </div>
      </div>
      
      <div class="visualization-canvas" #canvasContainer></div>
      
      <div class="loading" *ngIf="isLoading">
        <div class="loading__spinner"></div>
        <p>Loading global data...</p>
      </div>
    </div>
  `,
  styles: [`
    .visualization-container {
      display: grid;
      grid-template-columns: 300px 1fr;
      height: calc(100vh - 80px);
      gap: 1rem;
      padding: 1rem;
    }

    .controls-panel {
      background: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-radius: 16px;
      padding: 1.5rem;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
      overflow-y: auto;
    }

    .controls-panel h2 {
      margin-bottom: 1.5rem;
      color: #333;
      font-size: 1.25rem;
    }

    .controls {
      margin-bottom: 2rem;
    }

    .control-group {
      margin-bottom: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .control-group label {
      font-weight: 500;
      color: #555;
      font-size: 0.9rem;
    }

    .control-group input, .control-group select {
      padding: 0.5rem;
      border: 1px solid #ddd;
      border-radius: 6px;
      background: white;
    }

    .control-group input[type="range"] {
      padding: 0;
    }

    .stats {
      border-top: 1px solid #eee;
      padding-top: 1rem;
    }

    .stat {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.5rem;
    }

    .stat-label {
      color: #666;
      font-size: 0.9rem;
    }

    .stat-value {
      font-weight: 600;
      color: #333;
    }

    .visualization-canvas {
      background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
      border-radius: 16px;
      position: relative;
      overflow: hidden;
    }

    .loading {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-align: center;
      color: white;
    }

    .loading p {
      margin-top: 1rem;
      font-size: 1.1rem;
    }

    @media (max-width: 768px) {
      .visualization-container {
        grid-template-columns: 1fr;
        grid-template-rows: auto 1fr;
      }
      
      .controls-panel {
        max-height: 300px;
      }
    }
  `]
})
export class DataVisualizationComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('canvasContainer', { static: true }) canvasContainer!: ElementRef;

  private destroy$ = new Subject<void>();
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private animationId!: number;
  private dataPoints: DataPoint[] = [];
  private particles: THREE.Points[] = [];
  private connections: THREE.Line[] = [];
  private clock = new THREE.Clock();

  config: VisualizationConfig = {
    showConnections: true,
    particleSize: 1.5,
    animationSpeed: 1,
    colorScheme: 'default'
  };

  config$ = new BehaviorSubject<VisualizationConfig>(this.config);
  isLoading = true;

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadData();
  }

  ngAfterViewInit() {
    this.initThreeJS();
    this.setupAnimation();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    if (this.renderer) {
      this.renderer.dispose();
    }
  }

  private loadData() {
    // Simulate loading global user interaction data
    this.http.get<DataPoint[]>('/assets/mock-data.json').pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (data) => {
        this.dataPoints = data;
        this.isLoading = false;
        this.createVisualization();
      },
      error: () => {
        // Fallback to mock data if file doesn't exist
        this.dataPoints = this.generateMockData();
        this.isLoading = false;
        this.createVisualization();
      }
    });
  }

  private generateMockData(): DataPoint[] {
    const countries = ['USA', 'UK', 'Germany', 'France', 'Japan', 'Australia', 'Canada', 'Brazil', 'India', 'China'];
    const regions = ['North America', 'Europe', 'Asia', 'Oceania', 'South America'];
    const categories = ['Social', 'News', 'Commerce', 'Entertainment', 'Education'];
    
    return Array.from({ length: 200 }, (_, i) => ({
      id: `point-${i}`,
      country: countries[Math.floor(Math.random() * countries.length)],
      region: regions[Math.floor(Math.random() * regions.length)],
      value: Math.random() * 1000 + 100,
      latitude: (Math.random() - 0.5) * 180,
      longitude: (Math.random() - 0.5) * 360,
      timestamp: new Date(Date.now() - Math.random() * 86400000).toISOString(),
      category: categories[Math.floor(Math.random() * categories.length)]
    }));
  }

  private initThreeJS() {
    const container = this.canvasContainer.nativeElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1e3c72);

    // Camera
    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    this.camera.position.set(0, 0, 5);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(this.renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(1, 1, 1);
    this.scene.add(directionalLight);

    // Controls
    this.setupControls();

    // Handle resize
    window.addEventListener('resize', () => this.onWindowResize());
  }

  private setupControls() {
    let isMouseDown = false;
    let mouseX = 0, mouseY = 0;

    this.renderer.domElement.addEventListener('mousedown', (event) => {
      isMouseDown = true;
      mouseX = event.clientX;
      mouseY = event.clientY;
    });

    this.renderer.domElement.addEventListener('mouseup', () => {
      isMouseDown = false;
    });

    this.renderer.domElement.addEventListener('mousemove', (event) => {
      if (!isMouseDown) return;

      const deltaX = event.clientX - mouseX;
      const deltaY = event.clientY - mouseY;

      this.camera.position.x += deltaX * 0.01;
      this.camera.position.y -= deltaY * 0.01;
      this.camera.lookAt(0, 0, 0);

      mouseX = event.clientX;
      mouseY = event.clientY;
    });

    this.renderer.domElement.addEventListener('wheel', (event) => {
      this.camera.position.z += event.deltaY * 0.01;
      this.camera.position.z = Math.max(1, Math.min(20, this.camera.position.z));
    });
  }

  private createVisualization() {
    this.clearVisualization();
    this.createParticles();
    if (this.config.showConnections) {
      this.createConnections();
    }
  }

  private createParticles() {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.dataPoints.length * 3);
    const colors = new Float32Array(this.dataPoints.length * 3);
    const sizes = new Float32Array(this.dataPoints.length);

    this.dataPoints.forEach((point, i) => {
      const index = i * 3;
      
      // Convert lat/lng to 3D coordinates on a sphere
      const phi = (90 - point.latitude) * (Math.PI / 180);
      const theta = (point.longitude + 180) * (Math.PI / 180);
      const radius = 2;

      positions[index] = radius * Math.sin(phi) * Math.cos(theta);
      positions[index + 1] = radius * Math.cos(phi);
      positions[index + 2] = radius * Math.sin(phi) * Math.sin(theta);

      // Color based on configuration
      const color = this.getColorForPoint(point);
      colors[index] = color.r;
      colors[index + 1] = color.g;
      colors[index + 2] = color.b;

      sizes[i] = (point.value / 1000) * this.config.particleSize;
    });

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.8
    });

    const points = new THREE.Points(geometry, material);
    this.scene.add(points);
    this.particles.push(points);
  }

  private createConnections() {
    const connectionGeometry = new THREE.BufferGeometry();
    const positions: number[] = [];

    // Create connections between nearby points
    for (let i = 0; i < this.dataPoints.length; i++) {
      for (let j = i + 1; j < this.dataPoints.length; j++) {
        const point1 = this.dataPoints[i];
        const point2 = this.dataPoints[j];
        
        // Calculate distance between points
        const distance = this.calculateDistance(point1, point2);
        
        if (distance < 0.5) { // Connect nearby points
          const pos1 = this.latLngToVector3(point1.latitude, point1.longitude, 2);
          const pos2 = this.latLngToVector3(point2.latitude, point2.longitude, 2);
          
          positions.push(pos1.x, pos1.y, pos1.z);
          positions.push(pos2.x, pos2.y, pos2.z);
        }
      }
    }

    connectionGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));

    const connectionMaterial = new THREE.LineBasicMaterial({
      color: 0x00ff88,
      transparent: true,
      opacity: 0.3
    });

    const connections = new THREE.LineSegments(connectionGeometry, connectionMaterial);
    this.scene.add(connections);
    this.connections.push(connections);
  }

  private getColorForPoint(point: DataPoint): THREE.Color {
    switch (this.config.colorScheme) {
      case 'heatmap':
        const intensity = point.value / 1000;
        return new THREE.Color(intensity, 1 - intensity, 0);
      case 'category':
        const categoryColors: { [key: string]: THREE.Color } = {
          'Social': new THREE.Color(0xff6b6b),
          'News': new THREE.Color(0x4ecdc4),
          'Commerce': new THREE.Color(0x45b7d1),
          'Entertainment': new THREE.Color(0xf9ca24),
          'Education': new THREE.Color(0x6c5ce7)
        };
        return categoryColors[point.category] || new THREE.Color(0xffffff);
      default:
        return new THREE.Color(0x00ff88);
    }
  }

  private latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);
    
    return new THREE.Vector3(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    );
  }

  private calculateDistance(point1: DataPoint, point2: DataPoint): number {
    const pos1 = this.latLngToVector3(point1.latitude, point1.longitude, 2);
    const pos2 = this.latLngToVector3(point2.latitude, point2.longitude, 2);
    return pos1.distanceTo(pos2);
  }

  private clearVisualization() {
    this.particles.forEach(particle => this.scene.remove(particle));
    this.connections.forEach(connection => this.scene.remove(connection));
    this.particles = [];
    this.connections = [];
  }

  private setupAnimation() {
    const animate = () => {
      this.animationId = requestAnimationFrame(animate);
      
      const elapsedTime = this.clock.getElapsedTime() * this.config.animationSpeed;
      
      // Rotate the entire scene
      this.scene.rotation.y = elapsedTime * 0.1;
      
      // Animate particles
      this.particles.forEach(particle => {
        particle.rotation.y = elapsedTime * 0.05;
      });

      this.renderer.render(this.scene, this.camera);
    };

    animate();
  }

  private onWindowResize() {
    const container = this.canvasContainer.nativeElement;
    const width = container.clientWidth;
    const height = container.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  updateConfig() {
    this.config$.next(this.config);
    this.createVisualization();
  }

  get uniqueRegions(): number {
    return new Set(this.dataPoints.map(p => p.region)).size;
  }

  get averageValue(): number {
    return this.dataPoints.reduce((sum, p) => sum + p.value, 0) / this.dataPoints.length;
  }
}
