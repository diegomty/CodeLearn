import { describe, expect, it } from '@jest/globals';

import { areaNameError, inScope, planImport, progressByArea } from '../areas';
import { filterCommands, groupByCategory, isCorrectAnswer, promptFor, tokenize } from '../commands';
import { seedCommands } from '../seed';
import { AREA_DEV, AREA_SERVER, seedAreas, seedServerCommands } from '../seed-areas';
import { type Area, type Command } from '../types';

const areas = seedAreas();
const server = seedServerCommands();
const loose = seedCommands();
const all = [...server, ...loose];

describe('áreas', () => {
  it('separa los comandos por área', () => {
    expect(inScope(all, 'all')).toHaveLength(all.length);
    expect(inScope(all, 'none')).toEqual(loose);
    expect(inScope(all, AREA_SERVER)).toEqual(server);
  });

  it('cuenta totales y practicados', () => {
    const done = { ...server[0], stats: { attempts: 1, correct: 0, last: 1 } };
    const p = progressByArea([done, ...server.slice(1), ...loose]);
    expect(p.get(AREA_SERVER)).toEqual({ total: server.length, practiced: 1 });
    expect(p.get('')).toEqual({ total: loose.length, practiced: 0 });
  });

  it('no permite nombres vacíos ni repetidos (sin mirar tildes ni mayúsculas)', () => {
    expect(areaNameError('  ', areas)).toContain('Escribe');
    expect(areaNameError('configuracion DE red', areas)).toContain('Ya tienes');
    expect(areaNameError('Dev', areas, AREA_DEV)).toBeNull();
    expect(areaNameError('Docker', areas)).toBeNull();
  });

  it('la búsqueda ignora las tildes', () => {
    const f = { query: 'configuracion', category: '', shell: '', favoritesOnly: false };
    expect(filterCommands(server, f).length).toBeGreaterThan(0);
  });

  it('agrupa por categoría en orden y deja «sin categoría» al final', () => {
    const titles = groupByCategory([{ ...server[0], id: 'x', category: '', createdAt: 9e15 }, ...server]).map((g) => g.title);
    expect(titles).toEqual(['Acceso y modos', 'Configuración básica', 'VLAN', 'Interfaces', 'Troncales', 'OSPF', '']);
  });
});

describe('planImport', () => {
  const current = { areas, commands: server };

  it('une áreas con el mismo nombre aunque tengan otro id', () => {
    const other: Area = { ...areas[0], id: 'otro-dev', name: 'DEV' };
    const c: Command = { ...loose[0], areaId: 'otro-dev' };
    const plan = planImport(current, { areas: [other], commands: [c] });
    expect(plan.areas).toEqual([]);
    expect(plan.commands[0].areaId).toBe(AREA_DEV);
    expect(plan).toMatchObject({ added: 1, updated: 0 });
  });

  it('trae áreas nuevas con sus comandos', () => {
    const git: Area = { ...areas[0], id: 'git', name: 'Git' };
    const plan = planImport(current, { areas: [git], commands: [{ ...loose[0], areaId: 'git' }] });
    expect(plan.areas).toEqual([git]);
    expect(plan.commands[0].areaId).toBe('git');
  });

  it('una copia antigua, sin áreas, no desordena lo que ya tenías', () => {
    const plan = planImport(current, { areas: [], commands: [{ ...server[0], areaId: null }] });
    expect(plan.commands[0].areaId).toBe(AREA_SERVER);
    expect(plan).toMatchObject({ added: 0, updated: 1 });
  });

  it('si el área no existe en ningún lado, el comando queda sin área', () => {
    const plan = planImport(current, { areas: [], commands: [{ ...loose[0], areaId: 'fantasma' }] });
    expect(plan.commands[0].areaId).toBeNull();
  });
});

describe('comandos de configuración de servidor', () => {
  it('tienen id, título y comando únicos, y descripción', () => {
    for (const key of ['id', 'title', 'command'] as const) {
      expect(new Set(server.map((c) => c[key])).size).toBe(server.length);
    }
    expect(server.every((c) => c.description && c.notes)).toBe(true);
  });

  it('el desglose coincide con las partes del comando', () => {
    for (const c of server) expect(c.parts.map((p) => p.token)).toEqual(tokenize(c.command));
  });

  it('se practican con el prompt de Cisco y sin distinguir mayúsculas', () => {
    expect(promptFor('Cisco IOS')).toBe('#');
    expect(isCorrectAnswer(server[0], 'ENABLE')).toBe(true);
  });

  // Una línea de cada tipo de la configuración original de DIST-CPOL.
  it.each([
    'enable',
    'configure terminal',
    'hostname DIST-CPOL',
    'no ip domain-lookup',
    'ip routing',
    'spanning-tree mode rapid-pvst',
    'vlan 10',
    'name ADMIN',
    'exit',
    'interface gigabitEthernet 0/1',
    'no switchport',
    'description Enlace L3 a CORE-1',
    'ip address 10.254.4.2 255.255.255.252',
    'no shutdown',
    'interface fastEthernet 0/1',
    'switchport trunk encapsulation dot1q',
    'switchport trunk native vlan 999',
    'switchport trunk allowed vlan 10,20,30,40,50,60,99',
    'switchport mode trunk',
    'interface vlan 10',
    'ip helper-address 10.10.100.10',
    'interface loopback 0',
    'router ospf 1',
    'router-id 10.255.255.4',
    'passive-interface default',
    'no passive-interface GigabitEthernet0/1',
    'network 10.254.4.0 0.0.0.3 area 20',
    'end',
    'write memory',
  ])('«%s» corresponde a un solo comando', (line) => {
    expect(server.filter((c) => isCorrectAnswer(c, line))).toHaveLength(1);
  });

  it('no hay comandos de más', () => {
    expect(server).toHaveLength(29);
  });
});
