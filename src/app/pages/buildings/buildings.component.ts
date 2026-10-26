import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Building } from '../../core/models/building.model';
import { BuildingService } from '../../core/services/building.service';

@Component({
  selector: 'app-buildings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './buildings.component.html',
  styleUrl: './buildings.component.scss',
})
export class BuildingsComponent implements OnInit {
  private service = inject(BuildingService);

  buildings   = this.service.buildings;
  loading     = signal(true);
  searchQuery = signal('');
  showModal   = signal(false);
  editingItem = signal<Building | null>(null);
  saveLoading = signal(false);
  errorMessage = signal<string | null>(null);

  formData: Partial<Building> & { numAulas?: number } = this.emptyForm();

  filtered = computed(() => {
    const q = this.searchQuery().toLowerCase();
    return !q
      ? this.buildings()
      : this.buildings().filter(b =>
          `${b.nombre} ${b.codigo} ${b.direccion}`.toLowerCase().includes(q)
        );
  });

  ngOnInit(): void {
    this.loadBuildings();
  }

  loadBuildings(): void {
    this.service.getAll(true).subscribe(() => this.loading.set(false));
  }

  private emptyForm(): Partial<Building> & { numAulas?: number } {
    return {
      nombre: '',
      codigo: '',
      direccion: '',
      pisos: 1,
      numAulas: 6,
      activo: true,
    };
  }

  openCreate(): void {
    this.editingItem.set(null);
    this.formData = this.emptyForm();
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  openEdit(item: Building): void {
    this.editingItem.set(item);
    this.formData = {
      ...item,
      numAulas: item.numAulas ?? item.totalAulas ?? 6,
    };
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
    this.editingItem.set(null);
    this.errorMessage.set(null);
  }

  toggleActive(item: Building): void {
    const nextState = !item.activo;
    this.service.update(item.id, { activo: nextState }).subscribe({
      error: (err) => console.error('Error al cambiar estado del edificio:', err)
    });
  }

  onSave(form: NgForm): void {
    if (form.invalid || this.saveLoading()) return;
    this.saveLoading.set(true);
    this.errorMessage.set(null);

    const editing = this.editingItem();
    const obs = editing
      ? this.service.update(editing.id, this.formData)
      : this.service.create(this.formData);

    obs.subscribe({
      next: () => {
        this.saveLoading.set(false);
        this.closeModal();
      },
      error: (err) => {
        this.saveLoading.set(false);
        const msg = err.error?.error || 'No se pudo guardar el edificio. Verifique los datos.';
        this.errorMessage.set(msg);
      },
    });
  }
}
