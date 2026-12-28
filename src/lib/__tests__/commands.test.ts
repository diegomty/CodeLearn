import { describe, expect, it } from '@jest/globals';

import {
  diffAnswer,
  fillTemplate,
  filterCommands,
  hintTokens,
  isCorrectAnswer,
  maxHints,
  parseTags,
  pickPracticeRound,
  practicePriority,
  segments,
  tokenize,
  varsOf,
} from '../commands';
import { seedCommands } from '../seed';
import { type Command } from '../types';

const bash = (command: string) => ({ command, shell: 'Bash' as const });
const ps = (command: string) => ({ command, shell: 'PowerShell' as const });

describe('tokenize', () => {
  it('separa por espacios y colapsa espacios repetidos', () => {
    expect(tokenize('  nmap   -sV  -p-  ')).toEqual(['nmap', '-sV', '-p-']);
  });
  it('mantiene juntas las partes entre comillas', () => {
    expect(tokenize('grep -rn "hola mundo" /etc')).toEqual(['grep', '-rn', '"hola mundo"', '/etc']);
    expect(tokenize("echo 'a b'")).toEqual(['echo', "'a b'"]);
  });
  it('devuelve vacío para texto vacío', () => {
    expect(tokenize('   ')).toEqual([]);
  });
});

describe('variables', () => {
  it('encuentra variables sin repetir', () => {
    expect(varsOf('scp {{archivo}} {{user}}@{{ip}}:{{archivo}}')).toEqual(['archivo', 'user', 'ip']);
  });
  it('acepta espacios dentro de las llaves', () => {
    expect(varsOf('ping {{ ip }}')).toEqual(['ip']);
  });
  it('rellena solo las que tienen valor', () => {
    expect(fillTemplate('ssh {{user}}@{{ip}}', { user: 'root', ip: '' })).toBe('ssh root@{{ip}}');
  });
  it('separa el texto en trozos normales y de variable', () => {
    expect(segments('ping -c 4 {{ip}}')).toEqual([
      { text: 'ping -c 4 ', isVar: false },
      { text: '{{ip}}', isVar: true },
    ]);
  });
});

describe('isCorrectAnswer', () => {
  it('acepta la respuesta exacta', () => {
    expect(isCorrectAnswer(bash('ss -tulpn'), 'ss -tulpn')).toBe(true);
  });
  it('ignora espacios extra', () => {
    expect(isCorrectAnswer(bash('ss -tulpn'), '  ss    -tulpn ')).toBe(true);
  });
  it('acepta cualquier valor en las variables', () => {
    expect(isCorrectAnswer(bash('nmap -sV -p- {{ip}}'), 'nmap -sV -p- 10.0.0.1')).toBe(true);
    expect(isCorrectAnswer(bash('grep -rn "{{texto}}" {{ruta}}'), 'grep -rn "password" /var/www')).toBe(true);
  });
  it('no acepta una variable vacía', () => {
    expect(isCorrectAnswer(bash('chmod 750 {{archivo}}'), 'chmod 750')).toBe(false);
  });
  it('distingue mayúsculas en Bash', () => {
    expect(isCorrectAnswer(bash('nmap -sV -p- {{ip}}'), 'nmap -sv -p- 10.0.0.1')).toBe(false);
  });
  it('no distingue mayúsculas en PowerShell', () => {
    expect(isCorrectAnswer(ps('Get-NetTCPConnection -State Listen'), 'get-nettcpconnection -state listen')).toBe(true);
  });
  it('rechaza opciones incompletas', () => {
    expect(isCorrectAnswer(bash('ss -tulpn'), 'ss -tulp')).toBe(false);
  });
  it('trata los caracteres especiales del comando como texto literal', () => {
    expect(isCorrectAnswer(bash('ls *.txt | wc -l'), 'ls *.txt | wc -l')).toBe(true);
    expect(isCorrectAnswer(bash('ls *.txt | wc -l'), 'ls a.txt | wc -l')).toBe(false);
  });
  it('rechaza una respuesta vacía', () => {
    expect(isCorrectAnswer(bash('ls'), '   ')).toBe(false);
  });
});

describe('diffAnswer', () => {
  it('marca qué partes están en su sitio', () => {
    const d = diffAnswer(bash('nmap -sV -p- {{ip}}'), 'nmap -sC -p- 10.0.0.1');
    expect(d.tokens.map((x) => x.ok)).toEqual([true, false, true, true]);
    expect(d.missing).toBe(0);
  });
  it('cuenta partes que faltan o sobran', () => {
    expect(diffAnswer(bash('chmod 750 {{archivo}}'), 'chmod 750').missing).toBe(1);
    expect(diffAnswer(bash('ss -tulpn'), 'ss -tulpn extra').missing).toBe(-1);
  });
});

describe('pistas', () => {
  it('nunca revela la última parte', () => {
    expect(maxHints('nmap -sV -p- {{ip}}')).toBe(3);
    expect(maxHints('ls')).toBe(1);
  });
  it('oculta lo que falta por revelar', () => {
    expect(hintTokens('chmod 750 {{archivo}}', 1)).toEqual([
      { text: 'chmod', hidden: false },
      { text: '···', hidden: true },
      { text: '···', hidden: true },
    ]);
  });
});

const mk = (over: Partial<Command>): Command => ({ ...seedCommands()[0], ...over });

describe('práctica', () => {
  const now = Date.UTC(2026, 0, 31);
  it('prioriza lo nunca practicado y lo que peor sale', () => {
    const never = mk({ stats: { attempts: 0, correct: 0, last: 0 } });
    const bad = mk({ stats: { attempts: 4, correct: 1, last: now } });
    const good = mk({ stats: { attempts: 4, correct: 4, last: now } });
    const p = (c: Command) => practicePriority(c, now, 0);
    expect(p(never)).toBeLessThan(p(bad));
    expect(p(bad)).toBeLessThan(p(good));
  });
  it('lo repasado hace tiempo sube de prioridad', () => {
    const recent = mk({ stats: { attempts: 2, correct: 2, last: now } });
    const old = mk({ stats: { attempts: 2, correct: 2, last: now - 20 * 86_400_000 } });
    expect(practicePriority(old, now, 0)).toBeLessThan(practicePriority(recent, now, 0));
  });
  it('elige el número pedido, o todos con 0', () => {
    const pool = seedCommands();
    expect(pickPracticeRound(pool, 3, now)).toHaveLength(3);
    expect(pickPracticeRound(pool, 0, now)).toHaveLength(pool.length);
    expect(new Set(pickPracticeRound(pool, 0, now).map((c) => c.id)).size).toBe(pool.length);
  });
});

describe('filterCommands', () => {
  const all = seedCommands();
  const none = { query: '', category: '', shell: '', favoritesOnly: false };
  it('busca en nombre, comando y etiquetas sin distinguir mayúsculas', () => {
    expect(filterCommands(all, { ...none, query: 'NMAP' })).toHaveLength(1);
    expect(filterCommands(all, { ...none, query: 'windows' })).toHaveLength(2);
  });
  it('filtra por terminal y categoría', () => {
    expect(filterCommands(all, { ...none, shell: 'PowerShell' }).every((c) => c.shell === 'PowerShell')).toBe(true);
    expect(filterCommands(all, { ...none, category: 'Redes' })).toHaveLength(2);
  });
  it('pone los favoritos primero', () => {
    const list = all.map((c, i) => (i === 3 ? { ...c, favorite: true } : c));
    expect(filterCommands(list, none)[0].id).toBe(list[3].id);
  });
});

describe('parseTags', () => {
  it('limpia, quita # y duplicados', () => {
    expect(parseTags(' #nmap, puertos ,, nmap ')).toEqual(['nmap', 'puertos']);
  });
});
