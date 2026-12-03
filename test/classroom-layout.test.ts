import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { layoutClassrooms } from '../src/app/pages/home/classroom-layout';

test('distribuye aulas por mitades sin depender de su nombre o fila', () => {
  for (const [count, top, bottom] of [[8, 4, 4], [6, 3, 3], [7, 4, 3], [1, 1, 0], [0, 0, 0]]) {
    const rooms = Array.from({ length: count }, (_, i) => ({
      id: String(count - i),
      name: `A-${count - i}`,
      row: 'top',
    }));
    const original = [...rooms];
    const result = layoutClassrooms(rooms);
    assert.equal(result.top.length, top);
    assert.equal(result.bottom.length, bottom);
    assert.equal(new Set([...result.top, ...result.bottom].map(room => room.id)).size, count);
    assert.deepEqual(rooms, original);
  }
});

test('mantiene un orden natural y estable entre pisos y nombres A/B', () => {
  const rooms = ['B-102', 'A-102', 'B-101', 'A-101'].map((name, i) => ({ id: String(i), name }));
  const result = layoutClassrooms(rooms);
  assert.deepEqual(result.top.map(room => room.name), ['A-101', 'A-102']);
  assert.deepEqual(result.bottom.map(room => room.name), ['B-101', 'B-102']);
});
