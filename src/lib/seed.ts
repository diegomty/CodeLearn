import { newId } from './id';
import { type Command, type CommandDraft } from './types';

const EXAMPLES: Omit<CommandDraft, 'areaId'>[] = [
  {
    title: 'Escanear todos los puertos y detectar versiones',
    command: 'nmap -sV -p- {{ip}}',
    shell: 'Bash',
    category: 'Reconocimiento',
    tags: ['nmap', 'puertos'],
    description:
      'Revisa los 65535 puertos TCP de un host e intenta identificar qué servicio y versión corre en cada puerto abierto.',
    parts: [
      { token: 'nmap', meaning: 'Herramienta de escaneo de red' },
      { token: '-sV', meaning: 'Detecta la versión de cada servicio' },
      { token: '-p-', meaning: 'Todos los puertos (1-65535), no solo los 1000 comunes' },
      { token: '{{ip}}', meaning: 'IP o dominio del objetivo' },
    ],
    notes: 'Solo sobre equipos propios o con autorización por escrito.',
  },
  {
    title: 'Ver qué puertos están en escucha',
    command: 'ss -tulpn',
    shell: 'Bash',
    category: 'Redes',
    tags: ['puertos', 'sockets'],
    description: 'Lista los sockets TCP y UDP que esperan conexiones y qué proceso es dueño de cada uno.',
    parts: [
      { token: 'ss', meaning: 'Muestra estadísticas de sockets (reemplazo de netstat)' },
      { token: '-tulpn', meaning: 't=TCP, u=UDP, l=en escucha, p=proceso, n=sin resolver nombres' },
    ],
    notes: 'Con sudo se ven también los procesos de otros usuarios.',
  },
  {
    title: 'Buscar un texto dentro de una carpeta',
    command: 'grep -rn "{{texto}}" {{ruta}}',
    shell: 'Bash',
    category: 'Archivos',
    tags: ['grep', 'búsqueda'],
    description: 'Busca un texto en todos los archivos de una carpeta y sus subcarpetas, con archivo y número de línea.',
    parts: [
      { token: 'grep', meaning: 'Busca patrones de texto' },
      { token: '-rn', meaning: 'r=recursivo, n=muestra número de línea' },
      { token: '"{{texto}}"', meaning: 'Lo que quieres encontrar' },
      { token: '{{ruta}}', meaning: 'Carpeta donde buscar' },
    ],
    notes: '',
  },
  {
    title: 'Dar permisos 750 a un archivo',
    command: 'chmod 750 {{archivo}}',
    shell: 'Bash',
    category: 'Permisos',
    tags: ['chmod'],
    description: 'El dueño puede leer, escribir y ejecutar; el grupo leer y ejecutar; el resto no tiene acceso.',
    parts: [
      { token: 'chmod', meaning: 'Cambia los permisos' },
      { token: '750', meaning: '7=rwx dueño, 5=r-x grupo, 0=--- otros' },
      { token: '{{archivo}}', meaning: 'Archivo o carpeta a modificar' },
    ],
    notes: '',
  },
  {
    title: 'Puertos en escucha en Windows',
    command: 'Get-NetTCPConnection -State Listen',
    shell: 'PowerShell',
    category: 'Redes',
    tags: ['puertos', 'windows'],
    description: 'Muestra las conexiones TCP que están en estado de escucha en el equipo.',
    parts: [
      { token: 'Get-NetTCPConnection', meaning: 'Lista conexiones TCP' },
      { token: '-State', meaning: 'Filtra por estado de la conexión' },
      { token: 'Listen', meaning: 'Solo las que esperan conexiones entrantes' },
    ],
    notes: '',
  },
  {
    title: 'Calcular el hash SHA256 de un archivo',
    command: 'Get-FileHash {{archivo}} -Algorithm SHA256',
    shell: 'PowerShell',
    category: 'Integridad',
    tags: ['hash', 'windows'],
    description: 'Calcula la huella SHA256 de un archivo para comprobar que no fue alterado.',
    parts: [
      { token: 'Get-FileHash', meaning: 'Calcula el hash de un archivo' },
      { token: '{{archivo}}', meaning: 'Ruta del archivo' },
      { token: '-Algorithm', meaning: 'Elige el algoritmo' },
      { token: 'SHA256', meaning: 'Algoritmo de hash a usar' },
    ],
    notes: '',
  },
];

export function seedCommands(now = Date.now()): Command[] {
  return EXAMPLES.map((draft, i) => ({
    ...draft,
    id: newId(),
    areaId: null,
    favorite: false,
    createdAt: now - i,
    updatedAt: now - i,
    stats: { attempts: 0, correct: 0, last: 0 },
  }));
}
