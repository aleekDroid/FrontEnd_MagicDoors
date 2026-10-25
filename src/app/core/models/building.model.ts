// src/app/core/models/building.model.ts
// Refleja la respuesta de GET /api/edificios (edificiosController.listar)
export interface Building {
  id: string;
  nombre: string;      // e.g. "Edificio K"
  codigo: string;      // e.g. "K"
  direccion: string;
  pisos: number;
  activo: boolean;
  totalAulas: number;
}
