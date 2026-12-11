import { describe, expect, it } from 'vitest';
import { adminTabOf } from '../jobsView';

describe('adminTabOf', () => {
  it('abre el apartado de la URL y, si no existe, el primero', () => {
    expect(adminTabOf('licenses')).toBe('licenses');
    expect(adminTabOf('invitations')).toBe('invitations');
    expect(adminTabOf('nada')).toBe('jobs');
    expect(adminTabOf(undefined)).toBe('jobs');
    expect(adminTabOf(['licenses'])).toBe('jobs');
  });
});
