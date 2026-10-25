// src/app/pages/home/home.component.ts
import { Component, HostListener, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { Classroom } from '../../core/models/classroom.model';
import { Building } from '../../core/models/building.model';
import { ClassroomService } from '../../core/services/classroom.service';
import { BuildingService } from '../../core/services/building.service';
import { ClassroomModalComponent } from './classroom-modal/classroom-modal.component';

type SlideDirection = 'next' | 'prev' | 'none';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ClassroomModalComponent, UpperCasePipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit, OnDestroy {
  private classroomService = inject(ClassroomService);
  private buildingService  = inject(BuildingService);

  // ── Edificios / Carrusel ──
  buildings            = this.buildingService.buildings;
  buildingsError       = this.buildingService.error;
  currentBuildingIndex = signal(0);
  currentBuilding      = computed<Building | null>(() => this.buildings()[this.currentBuildingIndex()] ?? null);
  /** Lista de 0/1 elementos: al cambiar el id, Angular recrea el nodo y dispara la animación CSS de entrada. */
  currentBuildingView  = computed(() => {
    const b = this.currentBuilding();
    return b ? [b] : [];
  });
  slideDirection = signal<SlideDirection>('none');
  switching      = signal(false);
  canNavigate    = computed(() => this.buildings().length > 1 && !this.switching());

  // ── Aulas ──
  classrooms  = this.classroomService.classrooms;
  topRow      = computed(() => this.classrooms().filter(c => c.row === 'top').sort((a, b) => a.col - b.col));
  bottomRow   = computed(() => this.classrooms().filter(c => c.row === 'bottom').sort((a, b) => a.col - b.col));

  selectedClassroom = signal<Classroom | null>(null);
  loading           = signal(true);

  activeCount      = computed(() => this.classrooms().filter(c => c.status === 'active').length);
  inactiveCount    = computed(() => this.classrooms().filter(c => c.status === 'inactive').length);
  maintenanceCount = computed(() => this.classrooms().filter(c => c.status === 'maintenance').length);

  private pollTimer?: ReturnType<typeof setInterval>;
  private readonly POLL_INTERVAL_MS = 15_000;

  ngOnInit(): void {
    this.buildingService.getAll().subscribe(list => {
      if (list.length === 0) {
        this.loading.set(false);
        return;
      }
      this.goToBuilding(0, 'none');
    });

    // Polling inteligente: getAll() respeta el edificio activo (currentBuildingId).
    this.pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible' && !this.switching() && this.currentBuilding()) {
        this.classroomService.getAll().subscribe();
      }
    }, this.POLL_INTERVAL_MS);
  }

  ngOnDestroy(): void {
    clearInterval(this.pollTimer);
  }

  // ── Navegación del carrusel ──
  nextBuilding(): void {
    if (!this.canNavigate()) return;
    const total = this.buildings().length;
    this.goToBuilding((this.currentBuildingIndex() + 1) % total, 'next');
  }

  prevBuilding(): void {
    if (!this.canNavigate()) return;
    const total = this.buildings().length;
    this.goToBuilding((this.currentBuildingIndex() - 1 + total) % total, 'prev');
  }

  selectBuilding(index: number): void {
    if (index === this.currentBuildingIndex() || this.switching()) return;
    this.goToBuilding(index, index > this.currentBuildingIndex() ? 'next' : 'prev');
  }

  /**
   * Carga primero las aulas del edificio destino y, al llegar,
   * cambia el índice → la vista entra animada ya con los datos correctos.
   */
  private goToBuilding(index: number, direction: SlideDirection): void {
    const target = this.buildings()[index];
    if (!target) return;

    this.switching.set(true);
    this.classroomService.getByBuilding(target.id).subscribe({
      next: () => {
        this.slideDirection.set(direction);
        this.currentBuildingIndex.set(index);
      },
      error: err => {
        console.error('[Home] Error al cargar aulas del edificio', err);
        this.switching.set(false);
        this.loading.set(false);
      },
      complete: () => {
        this.switching.set(false);
        this.loading.set(false);
      },
    });
  }

  /** Flechas del teclado ← → (desactivadas con el modal abierto). */
  @HostListener('window:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (this.selectedClassroom()) return;
    const tag = (event.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'ArrowRight') this.nextBuilding();
    if (event.key === 'ArrowLeft')  this.prevBuilding();
  }

  // ── Modal ──
  selectClassroom(classroom: Classroom): void {
    this.selectedClassroom.set(classroom);
  }

  closeModal(): void {
    this.selectedClassroom.set(null);
  }

  onClassroomUpdated(updated: Classroom): void {
    this.selectedClassroom.set(null);
    this.classroomService.getAll().subscribe();
  }
}
