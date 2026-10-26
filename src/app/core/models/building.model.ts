// src/app/core/models/building.model.ts
export interface Building {
  id: string;
  nombre: string;      // e.g. "Edificio K"
  codigo: string;      // e.g. "K"
  direccion: string;
  pisos: number;
  activo: boolean;
  totalAulas: number;
  numAulas?: number;   // Configurable aulas count (1 a 10)
}
