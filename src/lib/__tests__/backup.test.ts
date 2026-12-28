import { describe, expect, it } from '@jest/globals';

import { parseBackup, sanitizeCommand, serializeBackup } from '../backup';
import { seedCommands } from '../seed';
import { seedAreas, seedServerCommands } from '../seed-areas';

describe('copia de seguridad', () => {
  it('exporta y vuelve a importar sin perder datos', () => {
    const original = seedCommands().map((c, i) => ({
      ...c,
      favorite: i === 0,
      stats: { attempts: i, correct: Math.floor(i / 2), last: 1000 * i },
    }));
    const backup = { areas: seedAreas(), commands: [...original, ...seedServerCommands()] };
    expect(parseBackup(serializeBackup(backup))).toEqual(backup);
  });

  it('acepta el formato del prototipo web (un array)', () => {
    const proto = [{ id: 'a1', title: 'Listar', command: 'ls -la', shell: 'Bash', tags: ['ls'], stats: { attempts: 2, correct: 1, last: 5 } }];
    const { areas, commands } = parseBackup(JSON.stringify(proto));
    const c = commands[0];
    expect(areas).toEqual([]);
    expect(c.areaId).toBeNull();
    expect(c).toMatchObject({ id: 'a1', title: 'Listar', command: 'ls -la', shell: 'Bash', tags: ['ls'] });
    expect(c.stats).toEqual({ attempts: 2, correct: 1, last: 5 });
  });

  it('descarta entradas sin comando y corrige campos inválidos', () => {
    expect(sanitizeCommand({ title: 'sin comando' })).toBeNull();
    expect(sanitizeCommand(null)).toBeNull();
    const c = sanitizeCommand({ command: 'whoami', shell: 'zsh', tags: 'x', parts: [{ meaning: 'sin token' }] });
    expect(c).toMatchObject({ title: 'whoami', shell: 'Otro', tags: [], parts: [] });
    expect(c?.id).toBeTruthy();
  });

  it('da errores claros con archivos inválidos', () => {
    expect(() => parseBackup('esto no es json')).toThrow('JSON válido');
    expect(() => parseBackup('{"foo": 1}')).toThrow('no es una copia');
    expect(() => parseBackup('[{"title": "x"}]')).toThrow('no contiene comandos');
  });
});
