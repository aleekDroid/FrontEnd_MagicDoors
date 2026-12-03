import type { Classroom } from '../../core/models/classroom.model';

export function layoutClassrooms<T extends Pick<Classroom, 'id' | 'name'>>(classrooms: readonly T[]): {
  top: T[];
  bottom: T[];
} {
  const ordered = [...classrooms].sort((a, b) =>
    a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' }) ||
    a.id.localeCompare(b.id, 'es', { numeric: true })
  );
  const topCount = Math.ceil(ordered.length / 2);

  return {
    top: ordered.slice(0, topCount),
    bottom: ordered.slice(topCount),
  };
}
