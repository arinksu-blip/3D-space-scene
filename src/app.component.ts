import { Component, ChangeDetectionStrategy, AfterViewInit, ElementRef, ViewChild, OnDestroy } from '@angular/core';
import { SceneService } from './services/scene.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onKeyDown($event)',
    '(window:keyup)': 'onKeyUp($event)',
    '(window:mousemove)': 'onMouseMove($event)',
    '(window:resize)': 'onResize($event)',
  }
})
export class AppComponent implements AfterViewInit, OnDestroy {
  @ViewChild('sceneCanvas', { static: true }) private canvasRef!: ElementRef<HTMLCanvasElement>;
  
  protected loading = this.sceneService.loading;
  protected loadingMessage = this.sceneService.loadingMessage;
  protected crashed = this.sceneService.crashed;

  constructor(private sceneService: SceneService) {}

  ngAfterViewInit(): void {
    this.sceneService.init(this.canvasRef.nativeElement);
    this.sceneService.animate();
  }

  ngOnDestroy(): void {
    this.sceneService.destroy();
  }

  onKeyDown(event: KeyboardEvent) {
    this.sceneService.handleKeyDown(event);
  }

  onKeyUp(event: KeyboardEvent) {
    this.sceneService.handleKeyUp(event);
  }

  onMouseMove(event: MouseEvent) {
    this.sceneService.handleMouseMove(event);
  }

  onResize() {
    this.sceneService.handleResize();
  }
}
