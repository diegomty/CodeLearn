import { type Area, type Command, type CommandPart } from './types';

/**
 * Contenido que instala la migración v2. Los ids son fijos para que, al pasar una copia
 * de un dispositivo a otro, no se dupliquen.
 */
export const AREA_DEV = 'area-dev';
export const AREA_NETWORK = 'area-red';
export const AREA_SERVER = 'area-servidor';

export function seedAreas(now = Date.now()): Area[] {
  const areas: Omit<Area, 'createdAt'>[] = [
    {
      id: AREA_DEV,
      name: 'Dev',
      description: 'Archivos, permisos y herramientas del día a día',
      color: 'green',
      symbol: '</>',
    },
    {
      id: AREA_NETWORK,
      name: 'Configuración de red',
      description: 'Puertos, conexiones y escaneo',
      color: 'blue',
      symbol: '<->',
    },
    {
      id: AREA_SERVER,
      name: 'Configuración de servidor',
      description: 'Switch de distribución Cisco: VLAN, troncales y OSPF',
      color: 'amber',
      symbol: '[=]',
    },
  ];
  return areas.map((a, i) => ({ ...a, createdAt: now + i }));
}

/** Área de cada uno de los comandos de ejemplo de la v1, por el texto exacto del comando. */
export const EXAMPLE_AREAS: Record<string, string> = {
  'nmap -sV -p- {{ip}}': AREA_NETWORK,
  'ss -tulpn': AREA_NETWORK,
  'Get-NetTCPConnection -State Listen': AREA_NETWORK,
  'grep -rn "{{texto}}" {{ruta}}': AREA_DEV,
  'chmod 750 {{archivo}}': AREA_DEV,
  'Get-FileHash {{archivo}} -Algorithm SHA256': AREA_DEV,
};

type Entry = {
  key: string;
  title: string;
  command: string;
  description: string;
  /** Modo de IOS en el que se escribe. */
  mode: string;
  parts: [token: string, meaning: string][];
  note?: string;
  tags?: string[];
};

const EXEC_USER = 'Switch>';
const EXEC = 'Switch#';
const CONFIG = 'Switch(config)#';
const IF = 'Switch(config-if)#';
const VLAN = 'Switch(config-vlan)#';
const ROUTER = 'Switch(config-router)#';

const CATALOG: { category: string; entries: Entry[] }[] = [
  {
    category: 'Acceso y modos',
    entries: [
      {
        key: 'enable',
        title: 'Entrar al modo privilegiado',
        command: 'enable',
        mode: EXEC_USER,
        description:
          'Pasa del modo usuario al modo privilegiado. Es el primer paso: sin él no puedes ver toda la configuración ni cambiarla.',
        parts: [['enable', 'Sube al modo EXEC privilegiado']],
        note: 'El símbolo del prompt cambia de > a #. Si hay «enable secret» configurado, pide contraseña.',
      },
      {
        key: 'configure-terminal',
        title: 'Entrar al modo de configuración global',
        command: 'configure terminal',
        mode: EXEC,
        description: 'Abre el modo desde el que se cambia la configuración de todo el equipo.',
        parts: [
          ['configure', 'Entra a configurar'],
          ['terminal', 'Desde la terminal, escribiendo a mano'],
        ],
        note: 'Abreviado: conf t',
      },
      {
        key: 'exit',
        title: 'Salir un nivel hacia atrás',
        command: 'exit',
        mode: 'cualquier modo',
        description: 'Retrocede solo un nivel: por ejemplo, de una interfaz al modo de configuración global.',
        parts: [['exit', 'Retrocede un nivel']],
      },
      {
        key: 'end',
        title: 'Salir directo al modo privilegiado',
        command: 'end',
        mode: 'cualquier modo de configuración',
        description:
          'Sale de golpe de toda la configuración y vuelve al modo privilegiado, estés en el nivel que estés.',
        parts: [['end', 'Termina la configuración']],
        note: 'Hace lo mismo que Ctrl+Z.',
      },
      {
        key: 'write-memory',
        title: 'Guardar la configuración (forma corta)',
        command: 'write memory',
        mode: EXEC,
        description:
          'Copia la configuración en uso (running-config) a la de arranque (startup-config). Si no la guardas, se pierde al reiniciar.',
        parts: [
          ['write', 'Escribe la configuración actual'],
          ['memory', 'En la memoria que sobrevive al reinicio'],
        ],
        note: 'Abreviado: wr. Equivale a «copy running-config startup-config».',
      },
    ],
  },
  {
    category: 'Configuración básica',
    entries: [
      {
        key: 'hostname',
        title: 'Poner nombre al equipo',
        command: 'hostname {{nombre}}',
        mode: CONFIG,
        description:
          'Cambia el nombre del equipo, que aparece en el prompt. Ayuda a no equivocarte de equipo al configurar varios.',
        parts: [
          ['hostname', 'Define el nombre del equipo'],
          ['{{nombre}}', 'Nombre nuevo, sin espacios'],
        ],
        note: 'Ejemplo: hostname DIST-CPOL',
      },
      {
        key: 'no-ip-domain-lookup',
        title: 'Desactivar la búsqueda DNS',
        command: 'no ip domain-lookup',
        mode: CONFIG,
        description:
          'Evita que, al escribir mal un comando, el equipo lo tome por un nombre e intente resolverlo por DNS, dejándote esperando.',
        parts: [
          ['no', 'Desactiva lo que sigue'],
          ['ip', 'Función de IP'],
          ['domain-lookup', 'Resolución de nombres por DNS'],
        ],
        note: 'En versiones nuevas de IOS también se escribe «no ip domain lookup».',
        tags: ['dns'],
      },
      {
        key: 'ip-routing',
        title: 'Activar el enrutamiento en un switch de capa 3',
        command: 'ip routing',
        mode: CONFIG,
        description:
          'Permite que el switch enrute entre redes, por ejemplo entre VLAN. Sin esto las VLAN no se comunican a través de él.',
        parts: [
          ['ip', 'Función de IP'],
          ['routing', 'Enrutamiento de paquetes'],
        ],
        note: 'Solo en switches multicapa (L3).',
        tags: ['capa3'],
      },
      {
        key: 'spanning-tree-rapid-pvst',
        title: 'Usar Spanning Tree rápido por VLAN',
        command: 'spanning-tree mode rapid-pvst',
        mode: CONFIG,
        description:
          'Evita bucles de capa 2 con una instancia por VLAN y se recupera de una caída mucho más rápido que el STP clásico.',
        parts: [
          ['spanning-tree', 'Protocolo que evita bucles'],
          ['mode', 'Elige la variante'],
          ['rapid-pvst', 'Rapid STP, una instancia por VLAN'],
        ],
        tags: ['stp'],
      },
    ],
  },
  {
    category: 'VLAN',
    entries: [
      {
        key: 'vlan',
        title: 'Crear una VLAN',
        command: 'vlan {{id}}',
        mode: CONFIG,
        description:
          'Crea la VLAN si no existe y entra a configurarla. Sirve para separar la red en segmentos.',
        parts: [
          ['vlan', 'Crea o edita una VLAN'],
          ['{{id}}', 'Número de VLAN'],
        ],
        note: 'En tu red: 10 ADMIN, 20 DOCENTES, 30 LABS, 40 WIFI, 50 VOZ, 60 CCTV, 99 GESTION y 999 NATIVE-BH.',
      },
      {
        key: 'vlan-name',
        title: 'Poner nombre a una VLAN',
        command: 'name {{nombre}}',
        mode: VLAN,
        description: 'Da un nombre descriptivo a la VLAN para reconocerla en «show vlan brief».',
        parts: [
          ['name', 'Define el nombre de la VLAN'],
          ['{{nombre}}', 'Nombre, sin espacios'],
        ],
        note: 'Ejemplo: name DOCENTES',
      },
      {
        key: 'interface-vlan',
        title: 'Crear la interfaz virtual de una VLAN (SVI)',
        command: 'interface vlan {{id}}',
        mode: CONFIG,
        description:
          'Entra en la interfaz lógica de la VLAN. Con una IP, suele ser la puerta de enlace de los equipos de esa VLAN.',
        parts: [
          ['interface', 'Entra a una interfaz'],
          ['vlan', 'De tipo VLAN (SVI)'],
          ['{{id}}', 'Número de VLAN'],
        ],
        note: 'La VLAN también tiene que existir (comando vlan) y tener algún puerto activo para que la interfaz se levante.',
        tags: ['svi'],
      },
      {
        key: 'ip-helper-address',
        title: 'Reenviar peticiones DHCP a un servidor de otra red',
        command: 'ip helper-address {{ip_servidor}}',
        mode: IF,
        description:
          'Los equipos piden IP por difusión, que no cruza redes. Esto reenvía la petición al servidor DHCP aunque esté en otra red.',
        parts: [
          ['ip', 'Función de IP'],
          ['helper-address', 'Reenvía ciertas difusiones, como DHCP'],
          ['{{ip_servidor}}', 'IP del servidor DHCP'],
        ],
        note: 'Se pone en la SVI donde están los clientes. Ejemplo: ip helper-address 10.10.100.10',
        tags: ['dhcp'],
      },
    ],
  },
  {
    category: 'Interfaces',
    entries: [
      {
        key: 'interface-gigabit',
        title: 'Entrar a un puerto Gigabit',
        command: 'interface gigabitEthernet {{puerto}}',
        mode: CONFIG,
        description:
          'Entra a configurar un puerto de 1 Gbps. Lo que escribas después se aplica solo a ese puerto.',
        parts: [
          ['interface', 'Entra a una interfaz'],
          ['gigabitEthernet', 'Puerto de 1 Gbps'],
          ['{{puerto}}', 'Número de puerto, p. ej. 0/1'],
        ],
        note: 'Abreviado: int g0/1',
      },
      {
        key: 'interface-fastethernet',
        title: 'Entrar a un puerto Fast Ethernet',
        command: 'interface fastEthernet {{puerto}}',
        mode: CONFIG,
        description:
          'Entra a configurar un puerto de 100 Mbps. Lo que escribas después se aplica solo a ese puerto.',
        parts: [
          ['interface', 'Entra a una interfaz'],
          ['fastEthernet', 'Puerto de 100 Mbps'],
          ['{{puerto}}', 'Número de puerto, p. ej. 0/1'],
        ],
        note: 'Abreviado: int f0/1',
      },
      {
        key: 'interface-loopback',
        title: 'Crear una interfaz loopback',
        command: 'interface loopback {{numero}}',
        mode: CONFIG,
        description:
          'Crea una interfaz virtual que no depende de ningún cable, así que no se cae. Se usa como identidad estable del equipo.',
        parts: [
          ['interface', 'Entra a una interfaz'],
          ['loopback', 'Interfaz virtual'],
          ['{{numero}}', 'Número de loopback, p. ej. 0'],
        ],
        note: 'Suele llevar una IP con máscara 255.255.255.255 y usarse como router-id.',
      },
      {
        key: 'description',
        title: 'Describir una interfaz',
        command: 'description {{texto}}',
        mode: IF,
        description:
          'Añade un texto que indica a qué está conectado el puerto. No afecta al tráfico: es documentación.',
        parts: [
          ['description', 'Añade un comentario a la interfaz'],
          ['{{texto}}', 'Texto libre, puede llevar espacios'],
        ],
        note: 'Ejemplo: description Enlace L3 a CORE-1',
      },
      {
        key: 'no-switchport',
        title: 'Convertir un puerto de switch en puerto de capa 3',
        command: 'no switchport',
        mode: IF,
        description:
          'Hace que el puerto se comporte como el de un router, para poder asignarle una IP directamente.',
        parts: [
          ['no', 'Desactiva lo que sigue'],
          ['switchport', 'Modo de puerto de capa 2'],
        ],
        note: 'Hazlo antes de poner la IP. Solo en switches multicapa (L3).',
        tags: ['capa3'],
      },
      {
        key: 'ip-address',
        title: 'Asignar una IP a una interfaz',
        command: 'ip address {{ip}} {{mascara}}',
        mode: IF,
        description:
          'Configura la dirección IP y la máscara de la interfaz. Sirve en puertos de capa 3, SVI y loopbacks.',
        parts: [
          ['ip', 'Función de IP'],
          ['address', 'Dirección de la interfaz'],
          ['{{ip}}', 'Dirección IP'],
          ['{{mascara}}', 'Máscara de subred (no wildcard)'],
        ],
        note: 'Ejemplos: 10.254.4.2 255.255.255.252 (enlace punto a punto, /30) o 10.4.10.1 255.255.255.0 (VLAN, /24).',
      },
      {
        key: 'no-shutdown',
        title: 'Encender una interfaz',
        command: 'no shutdown',
        mode: IF,
        description: 'Activa la interfaz si está apagada administrativamente. Algunas vienen así de fábrica.',
        parts: [
          ['no', 'Desactiva lo que sigue'],
          ['shutdown', 'Apagado administrativo'],
        ],
        note: 'Abreviado: no shut. Para apagarla: shutdown',
      },
    ],
  },
  {
    category: 'Troncales',
    entries: [
      {
        key: 'trunk-encapsulation',
        title: 'Elegir 802.1Q como etiquetado de la troncal',
        command: 'switchport trunk encapsulation dot1q',
        mode: IF,
        description:
          'Usa el estándar 802.1Q para marcar a qué VLAN pertenece cada trama que cruza la troncal.',
        parts: [
          ['switchport', 'Configura el puerto de capa 2'],
          ['trunk', 'Opciones de troncal'],
          ['encapsulation', 'Tipo de etiquetado'],
          ['dot1q', 'Estándar 802.1Q'],
        ],
        note: 'Va antes de «switchport mode trunk». Solo existe en switches que también soportan ISL; en los demás da error y no hace falta.',
      },
      {
        key: 'trunk-native-vlan',
        title: 'Definir la VLAN nativa de una troncal',
        command: 'switchport trunk native vlan {{vlan}}',
        mode: IF,
        description:
          'Indica a qué VLAN pertenece el tráfico sin etiquetar. Usar una VLAN vacía ayuda a evitar ataques de VLAN hopping.',
        parts: [
          ['switchport', 'Configura el puerto de capa 2'],
          ['trunk', 'Opciones de troncal'],
          ['native', 'Tráfico sin etiqueta'],
          ['vlan', 'De la VLAN…'],
          ['{{vlan}}', 'Número de VLAN nativa'],
        ],
        note: 'Debe ser la misma en los dos extremos. En tu red: 999 (NATIVE-BH).',
        tags: ['seguridad'],
      },
      {
        key: 'trunk-allowed-vlan',
        title: 'Limitar qué VLAN pasan por una troncal',
        command: 'switchport trunk allowed vlan {{lista}}',
        mode: IF,
        description: 'Deja pasar solo las VLAN de la lista. Reduce tráfico innecesario y superficie de ataque.',
        parts: [
          ['switchport', 'Configura el puerto de capa 2'],
          ['trunk', 'Opciones de troncal'],
          ['allowed', 'Permitidas'],
          ['vlan', 'VLAN…'],
          ['{{lista}}', 'Separadas por comas y sin espacios'],
        ],
        note: 'Ejemplo: 10,20,30,40,50,60,99. Cuidado: reemplaza la lista entera. Para sumar una usa «switchport trunk allowed vlan add 70».',
        tags: ['seguridad'],
      },
      {
        key: 'trunk-mode',
        title: 'Poner un puerto en modo troncal',
        command: 'switchport mode trunk',
        mode: IF,
        description:
          'Fuerza el puerto como troncal para llevar varias VLAN por un solo cable, normalmente hacia otro switch.',
        parts: [
          ['switchport', 'Configura el puerto de capa 2'],
          ['mode', 'Tipo de puerto'],
          ['trunk', 'Troncal: varias VLAN'],
        ],
      },
    ],
  },
  {
    category: 'OSPF',
    entries: [
      {
        key: 'router-ospf',
        title: 'Activar OSPF',
        command: 'router ospf {{proceso}}',
        mode: CONFIG,
        description:
          'Inicia OSPF, el protocolo con el que los equipos se intercambian rutas automáticamente, y entra a configurarlo.',
        parts: [
          ['router', 'Configura un protocolo de enrutamiento'],
          ['ospf', 'Protocolo OSPF'],
          ['{{proceso}}', 'Número de proceso'],
        ],
        note: 'El número es local: no hace falta que coincida con el de los vecinos. El área sí debe coincidir en cada enlace.',
      },
      {
        key: 'ospf-router-id',
        title: 'Fijar el identificador del equipo en OSPF',
        command: 'router-id {{id}}',
        mode: ROUTER,
        description: 'Da al equipo una identidad fija y única dentro de OSPF, escrita en formato de IP.',
        parts: [
          ['router-id', 'Identificador en OSPF'],
          ['{{id}}', 'En formato IP; suele ser la loopback'],
        ],
        note: 'Ejemplo: router-id 10.255.255.4. Si OSPF ya estaba activo, se aplica tras «clear ip ospf process», que corta las vecindades un momento.',
      },
      {
        key: 'ospf-passive-default',
        title: 'Hacer pasivas todas las interfaces en OSPF',
        command: 'passive-interface default',
        mode: ROUTER,
        description:
          'Deja de enviar mensajes OSPF por todas las interfaces: sus redes se siguen anunciando, pero nadie puede formar vecindad por ellas.',
        parts: [
          ['passive-interface', 'Sin mensajes OSPF por la interfaz'],
          ['default', 'Todas, por defecto'],
        ],
        note: 'Después hay que reactivar los enlaces hacia los vecinos con «no passive-interface».',
        tags: ['seguridad'],
      },
      {
        key: 'ospf-no-passive',
        title: 'Permitir vecinos OSPF en una interfaz',
        command: 'no passive-interface {{interfaz}}',
        mode: ROUTER,
        description: 'Quita el modo pasivo de una interfaz para que pueda formar vecindad OSPF por ella.',
        parts: [
          ['no', 'Desactiva lo que sigue'],
          ['passive-interface', 'Modo pasivo'],
          ['{{interfaz}}', 'Interfaz hacia el vecino'],
        ],
        note: 'Ejemplo: no passive-interface GigabitEthernet0/1',
      },
      {
        key: 'ospf-network',
        title: 'Anunciar una red en OSPF',
        command: 'network {{red}} {{wildcard}} area {{area}}',
        mode: ROUTER,
        description: 'Activa OSPF en las interfaces cuya IP esté dentro de esa red y las asigna a un área.',
        parts: [
          ['network', 'Red que participa en OSPF'],
          ['{{red}}', 'Dirección de red'],
          ['{{wildcard}}', 'Máscara invertida'],
          ['area', 'Área de OSPF'],
          ['{{area}}', 'Número de área'],
        ],
        note: 'La wildcard es la máscara al revés: /24 → 0.0.0.255, /30 → 0.0.0.3, /32 → 0.0.0.0. Ejemplo: network 10.4.10.0 0.0.0.255 area 20',
      },
    ],
  },
];

export function seedServerCommands(now = Date.now()): Command[] {
  return CATALOG.flatMap(({ category, entries }) => entries.map((e) => ({ ...e, category }))).map((e, i) => ({
    id: `cisco-${e.key}`,
    areaId: AREA_SERVER,
    title: e.title,
    command: e.command,
    description: e.description,
    category: e.category,
    shell: 'Cisco IOS' as const,
    tags: ['cisco', ...(e.tags ?? [])],
    parts: e.parts.map(([token, meaning]): CommandPart => ({ token, meaning })),
    notes: [`Se escribe en: ${e.mode}`, e.note].filter(Boolean).join('\n'),
    favorite: false,
    createdAt: now - i,
    updatedAt: now - i,
    stats: { attempts: 0, correct: 0, last: 0 },
  }));
}
