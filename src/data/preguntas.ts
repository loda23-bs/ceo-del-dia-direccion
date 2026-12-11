// =============================================================
//  PREGUNTAS DEL JUEGO — "CEO del Día: Dirección"
//  Para crear un juego nuevo: copia este archivo, cambia `juego`
//  y vuelve a correr `npm run seed` (ver README.md).
// =============================================================

export type Letra = 'A' | 'B' | 'C' | 'D'
export const LETRAS: Letra[] = ['A', 'B', 'C', 'D']

export interface Imagen {
  /** Archivo dentro de public/img/ */
  archivo: string
  /** Texto alternativo */
  alt: string
  /** Crédito que se muestra debajo de la imagen */
  credito: string
}

export interface Pregunta {
  /** Identificador único dentro del juego (ej. "p01") */
  id: string
  empresa: string
  /** Tema de la lectura (se usa en el reporte de temas más fallados) */
  tema: string
  caso: string
  pregunta: string
  opciones: Record<Letra, string>
  correcta: Letra
  /** Texto para quien acierta */
  siAcierta: string
  /** "Qué habría pasado" para cada opción incorrecta */
  siFalla: Partial<Record<Letra, string>>
  /** "Lo que le pasó a la empresa" */
  datoReal: string
  fuentes: string[]
  imagen: Imagen
  /** Frase corta para la sugerencia de repaso del reporte */
  repaso: string
}

/** Un caso con decisiones encadenadas sobre la misma empresa. */
export interface CasoEnCadena {
  id: string
  titulo: string
  empresa: string
  /** Contexto inicial que ven todos antes de la decisión 1 */
  contexto: string
  /** Aviso de tono (opcional) */
  aviso?: string
  imagen: Imagen
  fuentes: string[]
  datoRealFinal: string
  decisiones: Array<{
    id: string
    titulo: string // ej. "Decisión 1 · Toma de decisiones bajo presión"
    tema: string
    caso: string
    pregunta: string
    opciones: Record<Letra, string>
    correcta: Letra
    siAcierta: string
    siFalla: Partial<Record<Letra, string>>
    /** "En la vida real, la empresa hizo esto…" */
    enLaVidaReal: string
    repaso: string
  }>
}

export interface Juego {
  id: string
  titulo: string
  subtitulo: string
  preguntas: Pregunta[]
  casosEnCadena: CasoEnCadena[]
}

const SVG = 'Ilustración original (SVG) creada para este juego; no es un logotipo oficial.'

export const juego: Juego = {
  id: 'direccion-reyes-ponce',
  titulo: 'CEO del Día: Dirección',
  subtitulo: 'Basado en Agustín Reyes Ponce',
  preguntas: [
    {
      id: 'p01',
      empresa: 'Costco',
      tema: 'Principio de la coordinación de intereses',
      caso: 'A inicios de los 2000, analistas de Wall Street criticaban a Costco porque pagaba a sus empleados mucho más que su competencia (Sam\'s Club, de Walmart). Le pedían bajar sueldos y prestaciones para dar más ganancias a los accionistas.',
      pregunta: '¿Qué decidió el CEO Jim Sinegal?',
      opciones: {
        A: 'Bajar los sueldos 5 % al año, poco a poco, y compensarlo con bonos por ventas.',
        B: 'Mantener sueldos cerca de 40 % más altos que Sam\'s Club y seguro médico para la gran mayoría del personal, porque la baja rotación compensa el costo.',
        C: 'Congelar los sueldos y subir el precio de la membresía para pagar más dividendos.',
        D: 'Reemplazar a parte del personal de planta con trabajadores temporales para bajar costos fijos sin despedir a nadie.',
      },
      correcta: 'B',
      siAcierta: '¡Correcto! Sinegal coordinó los intereses de empleados, clientes y accionistas: empleados bien pagados se quedan, rinden más y atienden mejor. Costco tiene una de las rotaciones de personal más bajas del comercio.',
      siFalla: {
        A: 'Bajar sueldos "poco a poco" sigue rompiendo la coordinación de intereses. Costco habría perdido a su gente con experiencia y gastado más en contratar y capacitar.',
        C: 'Así solo gana el accionista a costa del cliente y del empleado. Reyes Ponce advierte que si un grupo siente que solo trabaja para otro, baja la colaboración.',
        D: 'Personal temporal significa alta rotación: más errores, más capacitación y peor servicio. Es el costo que Costco evitó.',
      },
      datoReal: 'Costco pagaba alrededor de 40 % más que Sam\'s Club y más del 90 % de sus empleados calificaba para seguro médico.',
      fuentes: ['ABC News, "Costco CEO Finds Pro-Worker Means Profitability"', 'Wikipedia, "Jim Sinegal"'],
      imagen: { archivo: 'p01-costco.svg', alt: 'Ilustración de una bodega de membresía con carritos', credito: SVG },
      repaso: 'la coordinación de intereses',
    },
    {
      id: 'p02',
      empresa: 'Toyota',
      tema: 'Principio de la impersonalidad del mando',
      caso: 'En una línea de ensamble de Toyota, un operario detecta un defecto en el auto que pasa por su estación. En muchas fábricas tradicionales solo un jefe podía decidir si se detenía la producción.',
      pregunta: '¿Qué hace Toyota en ese momento?',
      opciones: {
        A: 'El operario anota el defecto en un reporte y lo entrega a su supervisor al terminar el turno.',
        B: 'El auto sigue avanzando y el defecto se corrige al final, en un área de retrabajo, para que la línea nunca se detenga.',
        C: 'El operario jala la cuerda Andon: llega su líder de inmediato y, si no se resuelve a tiempo, la línea se detiene.',
        D: 'Solo el gerente de planta puede autorizar detener la línea, siguiendo la cadena de mando.',
      },
      correcta: 'C',
      siAcierta: '¡Correcto! La orden de detenerse nace de la situación (el defecto), no de la persona del jefe. Eso es la impersonalidad del mando: cualquier miembro del equipo puede activar la alerta.',
      siFalla: {
        A: 'El defecto viajaría en decenas de autos antes de que alguien actúe. Más costos de reparación y riesgo de llamados a revisión.',
        B: 'Era el modelo de muchas armadoras de Detroit: acumulaban autos defectuosos y pagaban mucho retrabajo. Toyota prefiere arreglar el problema donde nace.',
        D: 'Mientras la orden sube y baja por la cadena de mando, la línea sigue fabricando autos con el mismo error.',
      },
      datoReal: 'El Andon es parte del sistema Jidoka del Sistema de Producción Toyota. El primer jalón pide ayuda; la línea se detiene si el problema no se resuelve dentro del tiempo de esa estación.',
      fuentes: ['Toyota UK Magazine, "Andon – Toyota Production System guide"', 'Wikipedia, "Andon (manufacturing)"'],
      imagen: { archivo: 'p02-toyota.svg', alt: 'Ilustración de una línea de ensamble con una cuerda de alerta', credito: SVG },
      repaso: 'la impersonalidad del mando',
    },
    {
      id: 'p03',
      empresa: 'Zappos',
      tema: 'Principio de la vía jerárquica',
      caso: 'En 2015, Tony Hsieh, CEO de la tienda en línea de zapatos Zappos (propiedad de Amazon), sintió que la empresa de unos 1,500 empleados se había vuelto demasiado burocrática.',
      pregunta: '¿Qué decidió?',
      opciones: {
        A: 'Reducir a la mitad los niveles de jefes, pero mantener gerentes en cada área.',
        B: 'Crear un comité de empleados que propusiera cambios durante un año antes de decidir.',
        C: 'Eliminar a todos los gerentes y los puestos con título (sistema "holacracia") y ofrecer una liquidación a quien no estuviera de acuerdo.',
        D: 'Contratar una consultora para rediseñar el organigrama y comunicarlo por la cadena de mando.',
      },
      correcta: 'C',
      siAcierta: '¡Correcto! Hsieh quitó la jerarquía de golpe. Para enero de 2016, cerca del 18 % del personal se había ido. Reyes Ponce advierte que saltarse o quitar los conductos de mando genera confusión y debilita la autoridad.',
      siFalla: {
        A: 'Era una reforma más moderada: reduce burocracia sin dejar a la gente sin conductos claros para recibir órdenes. Probablemente menos salidas.',
        B: 'Habría sido más lento, pero con más aceptación. Zappos lo hizo por ultimátum y muchos prefirieron irse.',
        D: 'Respetar la vía jerárquica para comunicar el cambio habría evitado parte de la confusión, aunque no habría eliminado la burocracia tan rápido.',
      },
      datoReal: 'En la primera ronda 210 empleados (cerca del 14 %) aceptaron la liquidación; con la segunda ronda la cifra llegó a cerca del 18 %. Zappos respondió que su rotación anual normal era de alrededor de 20 %.',
      fuentes: ['Fortune/TIME, "Zappos\' Weird Management Style Is Costing It More Employees" (14 ene 2016)', 'AOL/Las Vegas Sun, "210 Zappos Employees Take Buyouts" (2015)'],
      imagen: { archivo: 'p03-zappos.svg', alt: 'Ilustración de cajas de zapatos y un organigrama sin jefes', credito: SVG },
      repaso: 'la vía jerárquica',
    },
    {
      id: 'p04',
      empresa: 'Pixar',
      tema: 'Principio del aprovechamiento del conflicto',
      caso: 'Pocos meses antes del estreno de Toy Story 2 (1999), los líderes de Pixar vieron un avance de la película: la historia no funcionaba, los personajes se sentían planos y los chistes no daban risa.',
      pregunta: '¿Qué hizo Ed Catmull, presidente de Pixar?',
      opciones: {
        A: 'Steve Jobs, como dueño, impuso por orden los cambios que él consideraba necesarios.',
        B: 'Retrasó el estreno un año y reemplazó al director.',
        C: 'Estrenó la película tal cual y prometió corregir los errores en la siguiente.',
        D: 'Reunió a un grupo de directores para criticar la película con total franqueza, sin autoridad para imponer: el director decidía qué cambiar.',
      },
      correcta: 'D',
      siAcierta: '¡Correcto! Así nació el "Braintrust". El choque de opiniones se usó para encontrar una mejor solución, no para ver quién ganaba. Es la integración del conflicto que menciona Reyes Ponce (Mary Parker Follett).',
      siFalla: {
        A: 'La orden de un jefe sustituye la discusión. El equipo obedece sin convencerse y se pierden las mejores ideas.',
        B: 'Esto evita el conflicto en lugar de aprovecharlo. Habría costado millones y desmotivado al equipo.',
        C: 'Ignorar el problema habría dañado la reputación de Pixar justo después del éxito de Toy Story.',
      },
      datoReal: 'La historia se rehízo en tiempo récord y Toy Story 2 fue un gran éxito de crítica y taquilla. El Braintrust se volvió la herramienta de Pixar para revisar todas sus películas.',
      fuentes: ['Fast Company, "Inside The Pixar Braintrust" (extracto de Creativity, Inc., Ed Catmull)'],
      imagen: { archivo: 'p04-pixar.svg', alt: 'Ilustración de un estudio de animación con una lámpara y storyboards', credito: SVG },
      repaso: 'el aprovechamiento del conflicto',
    },
    {
      id: 'p05',
      empresa: 'Nokia',
      tema: 'Comunicación: comunicación ascendente y barreras psicológicas',
      caso: 'Entre 2007 y 2010, después de la llegada del iPhone, Nokia era el mayor fabricante de celulares del mundo. Sus mandos medios sabían que su sistema operativo (Symbian) era débil y que el nuevo (MeeGo) iba muy retrasado.',
      pregunta: 'Según un estudio de INSEAD con 76 entrevistas, ¿qué pasó con esa información?',
      opciones: {
        A: 'Nokia ignoró al iPhone porque sus ventas seguían siendo récord.',
        B: 'Los directivos supieron todo a tiempo y cambiaron a Android en 2008.',
        C: 'Por miedo a directivos de mal carácter, los mandos medios callaron o dieron reportes demasiado optimistas, y la alta dirección decidió con información falsa.',
        D: 'Los ingenieros publicaron los problemas en la prensa y la marca perdió confianza.',
      },
      correcta: 'C',
      siAcierta: '¡Correcto! La comunicación no subía. El miedo es una barrera psicológica que rompe la bilateralidad y la integridad del mensaje: los directivos nunca supieron la verdad completa.',
      siFalla: {
        A: 'Es la explicación popular ("se confiaron"), pero el estudio la descarta: los directivos sí veían la amenaza; lo que les faltó fue información honesta desde abajo.',
        B: 'Si la información hubiera llegado completa, Nokia habría tenido tiempo de reaccionar. No ocurrió: Nokia no adoptó Android.',
        D: 'No pasó. El problema fue el contrario: el silencio. Nadie quería ser el portador de malas noticias.',
      },
      datoReal: 'El valor de mercado de Nokia cayó cerca de 90 % en seis años y Microsoft compró su negocio de celulares en 2013.',
      fuentes: ['INSEAD Knowledge, "Who Killed Nokia? Nokia Did" (Huy y Vuori, 2015)', 'Vuori y Huy, Administrative Science Quarterly'],
      imagen: { archivo: 'p05-nokia.svg', alt: 'Ilustración de un celular clásico de teclas', credito: SVG },
      repaso: 'la comunicación ascendente y las barreras psicológicas',
    },
    {
      id: 'p06',
      empresa: 'Amazon',
      tema: 'Comunicación: principio de la efectividad (canal)',
      caso: 'Jeff Bezos sentía que en las juntas directivas de Amazon las presentaciones con viñetas ocultaban ideas incompletas y nadie entendía a fondo las propuestas.',
      pregunta: '¿Qué cambio hizo desde 2004?',
      opciones: {
        A: 'Limitar cada presentación a 10 diapositivas y 20 minutos.',
        B: 'Prohibir PowerPoint en juntas directivas: cada junta empieza con todos leyendo en silencio un memorándum narrativo de hasta 6 páginas.',
        C: 'Crear equipos de "dos pizzas" (tan pequeños que dos pizzas los alimentan) para tener menos juntas.',
        D: 'Sustituir las juntas por cadenas de correo electrónico para dejar todo por escrito.',
      },
      correcta: 'B',
      siAcierta: '¡Correcto! Bezos cambió el canal. Un memo con oraciones completas obliga al autor a pensar mejor y asegura que el mensaje llegue completo. Es fácil para el que presenta una diapositiva, pero difícil para el que escucha; con el memo es al revés.',
      siFalla: {
        A: 'Menos diapositivas siguen siendo viñetas: el problema de ideas incompletas continúa.',
        C: '¡Cuidado! Los equipos de "dos pizzas" sí existen en Amazon, pero resuelven el tamaño de los equipos, no el canal de comunicación de las juntas.',
        D: 'El correo se fragmenta en muchas respuestas, pierde contexto y no hay discusión cara a cara. Las decisiones serían más lentas.',
      },
      datoReal: 'Bezos lo explicó en su carta a los accionistas de 2018: escribir un buen memo de 4 páginas es más difícil que hacer 20 diapositivas.',
      fuentes: ['CNBC, "What Jeff Bezos learned from requiring 6-page memos at Amazon" (2018)', 'Inc., "Jeff Bezos Says This Is Why He Banned PowerPoint at Amazon"'],
      imagen: { archivo: 'p06-amazon.svg', alt: 'Ilustración de edificios en forma de esfera y un memorándum', credito: SVG },
      repaso: 'el principio de la efectividad y la elección del canal',
    },
    {
      id: 'p07',
      empresa: 'General Motors vs. Ford',
      tema: 'Reglas de la delegación',
      caso: 'En 1923, Ford dominaba con su Modelo T (cerca de 60 % del mercado de EE. UU.) y Henry Ford concentraba las decisiones. General Motors, con cerca de 20 % de las ventas, era un grupo desordenado de marcas. Ese año Alfred P. Sloan se volvió presidente de GM.',
      pregunta: '¿Cómo organizó Sloan a GM?',
      opciones: {
        A: 'Copió a Ford: un solo modelo y todas las decisiones importantes en él mismo.',
        B: 'Dio libertad total a cada marca, sin reportes ni reglas de la oficina central.',
        C: 'Dividió GM en divisiones con su propio jefe (Chevrolet, Buick, Cadillac…), que decidían su operación, pero con políticas generales y controles financieros desde la oficina central.',
        D: 'Fusionó todas las marcas en una sola para competir con Ford en precio.',
      },
      correcta: 'C',
      siAcierta: '¡Correcto! Sloan delegó con base en políticas y fijó controles para cada grado de delegación: "descentralización coordinada". Para 1931, GM tenía cerca de 43 % del mercado y había superado a Ford.',
      siFalla: {
        A: 'Era justo el modelo que estaba fallando en Ford: un jefe que no delega se ahoga en detalles y la empresa no se adapta a lo que pide el cliente.',
        B: 'Reyes Ponce lo dice claro: delegar sin bases ni criterios conduce a la anarquía. Cada marca habría competido contra las otras.',
        D: 'GM habría peleado solo por precio contra el rey del precio bajo, y habría perdido la estrategia de "un auto para cada bolsillo".',
      },
      datoReal: 'El Modelo T casi no cambió hasta que dejó de fabricarse en 1927. Bajo Sloan, GM superó a Ford a finales de los años veinte.',
      fuentes: ['Steve Blank, "Durant versus Sloan" (2009)', 'Britannica, "Alfred P. Sloan, Jr."'],
      imagen: { archivo: 'p07-gm-ford.svg', alt: 'Ilustración de autos de los años veinte', credito: SVG },
      repaso: 'las reglas de la delegación',
    },
    {
      id: 'p08',
      empresa: 'Microsoft',
      tema: 'Estilos de liderazgo',
      caso: 'Antes de 2014, Microsoft usaba el "stack ranking": cada jefe debía calificar a una parte fija de su equipo como bajo desempeño, aunque todos trabajaran bien. Los equipos competían entre sí y no colaboraban.',
      pregunta: '¿Qué cambio de liderazgo transformó la cultura de Microsoft?',
      opciones: {
        A: 'Hacer la curva más estricta para que la competencia interna motivara más.',
        B: 'Quitar todas las evaluaciones y dejar que cada equipo trabajara a su manera, sin metas comunes.',
        C: 'Concentrar en el CEO todas las decisiones de producto para terminar las peleas internas.',
        D: 'Eliminar el stack ranking (finales de 2013) y, con Satya Nadella como CEO (2014), impulsar una cultura de aprendizaje y colaboración ("learn-it-all" en vez de "know-it-all").',
      },
      correcta: 'D',
      siAcierta: '¡Correcto! Es un estilo de liderazgo más participativo (democrático): el jefe guía, enseña y escucha. Microsoft pasó de equipos rivales a equipos que comparten ideas.',
      siFalla: {
        A: 'Más presión de este tipo = más silos y más fuga de talento. Es el estilo que ya estaba dañando a Microsoft.',
        B: 'Ese es el estilo "laissez faire" (dejar hacer): sin metas ni guía, cada equipo jala por su lado y se pierde la coordinación.',
        C: 'Es el estilo autoritario: calla los conflictos, pero frena la innovación porque todo depende de una persona.',
      },
      datoReal: 'La directora de RH, Lisa Brummel, anunció el fin del stack ranking en noviembre de 2013; Nadella llegó como CEO en febrero de 2014 y basó el cambio cultural en la "mentalidad de crecimiento" de Carol Dweck.',
      fuentes: ['Computerworld, "Microsoft abandons employee-ranking system" (2013)', 'Fortune, "Satya Nadella transformed Microsoft\'s culture…" (2024)'],
      imagen: { archivo: 'p08-microsoft.svg', alt: 'Ilustración de un campus corporativo con árboles', credito: SVG },
      repaso: 'los estilos de liderazgo (autoritario, democrático y laissez faire)',
    },
    {
      id: 'p09',
      empresa: 'Blockbuster',
      tema: 'Toma de decisiones',
      caso: 'En el año 2000, Blockbuster dominaba la renta de películas con miles de tiendas. Netflix era una empresa pequeña que rentaba DVD por correo, tenía unos 300 mil suscriptores y perdía dinero. Sus fundadores, Reed Hastings y Marc Randolph, ofrecieron vendérsela a Blockbuster por 50 millones de dólares y manejar su tienda en línea.',
      pregunta: '¿Qué decidió el CEO de Blockbuster, John Antioco?',
      opciones: {
        A: 'Comprar Netflix y cerrarla para eliminar a la competencia.',
        B: 'Hacer una contraoferta de 25 millones de dólares.',
        C: 'Rechazar la oferta: consideró a Netflix un negocio de nicho que perdía dinero.',
        D: 'Formar una alianza: Netflix manejaría las rentas por internet y Blockbuster las tiendas.',
      },
      correcta: 'C',
      siAcierta: '¡Correcto! Decidió solo con los números del momento y sin evaluar alternativas a futuro. Blockbuster se declaró en quiebra en 2010; hoy solo queda una tienda (Bend, Oregón), mientras Netflix lidera el streaming.',
      siFalla: {
        A: 'Probablemente habría eliminado a un rival, pero también la tecnología y el modelo de suscripción que después definieron la industria.',
        B: 'Negociar precio sin analizar el modelo de negocio es decidir sobre el detalle y no sobre el problema real: el cambio en cómo se ven las películas.',
        D: 'Era justamente lo que Netflix proponía. Con esa alianza, Blockbuster habría tenido un pie en lo digital desde el año 2000.',
      },
      datoReal: 'Ese año Netflix perdió alrededor de 57 millones de dólares, por eso a Blockbuster le pareció caro. Hastings lo cuenta en su libro No Rules Rules.',
      fuentes: ['Marketplace, "CEO Reed Hastings on how Netflix beat Blockbuster" (2020)', 'Fortune, "Blockbuster \'laughed us out of the room\'" (2023)'],
      imagen: { archivo: 'p09-blockbuster.svg', alt: 'Ilustración de una tienda de renta de películas con estantes de DVD', credito: SVG },
      repaso: 'la toma de decisiones y la evaluación de alternativas',
    },
    {
      id: 'p10',
      empresa: 'Google',
      tema: 'Supervisión: regla de la doble preparación',
      caso: 'En 2002, los fundadores de Google eliminaron por un tiempo a los gerentes de ingeniería porque creían que no servían. Después vieron que sí eran necesarios. En 2008, con el "Project Oxygen", Google analizó unas 10,000 observaciones sobre sus gerentes para saber qué hace bueno a un jefe.',
      pregunta: 'De las 8 conductas que encontraron, ¿cuál quedó en ÚLTIMO lugar de importancia?',
      opciones: {
        A: 'Ser buen coach (dar retroalimentación y acompañar).',
        B: 'Comunicar bien: escuchar y compartir información.',
        C: 'Tener conocimientos técnicos profundos.',
        D: 'Tener una visión y estrategia claras para el equipo.',
      },
      correcta: 'C',
      siAcierta: '¡Correcto! Google siempre ascendía a los mejores técnicos, pero la habilidad técnica salió última; ser buen coach salió primero. Reyes Ponce lo llama la regla de la doble preparación: el supervisor necesita preparación técnica Y preparación para dirigir personas.',
      siFalla: {
        A: 'Al revés: ser buen coach quedó en PRIMER lugar. Si Google lo hubiera ignorado, seguiría ascendiendo técnicos brillantes que no saben guiar a su equipo.',
        B: 'La comunicación quedó entre las conductas más valoradas por los equipos.',
        D: 'Tener visión clara también fue de las conductas importantes. La sorpresa fue lo técnico.',
      },
      datoReal: 'Laszlo Bock, jefe de RH de Google, dijo que la experiencia técnica era "lo menos importante" frente a conectar con la gente y estar disponible.',
      fuentes: ['New York Times, "Google\'s Quest to Build a Better Boss" (2011)', 'Google re:Work, "Project Oxygen"'],
      imagen: { archivo: 'p10-google.svg', alt: 'Ilustración de un campus de oficinas con bicicletas de colores', credito: SVG },
      repaso: 'la supervisión y la regla de la doble preparación',
    },
  ],

  casosEnCadena: [
    {
      id: 'jj1982',
      titulo: 'Ronda final: Johnson & Johnson, 1982',
      empresa: 'Johnson & Johnson',
      contexto: 'Otoño de 1982, zona de Chicago. Siete personas mueren después de tomar cápsulas de Tylenol (el analgésico más vendido de Johnson & Johnson) que alguien envenenó con cianuro después de ponerlas en las tiendas. Antes de la crisis, Tylenol tenía más de 35 % del mercado de analgésicos sin receta.',
      aviso: 'Este caso trata de una tragedia real. Lo estudiamos con respeto por las víctimas.',
      imagen: { archivo: 'jj-1982.svg', alt: 'Ilustración de un frasco de medicina con sello de seguridad', credito: SVG },
      fuentes: [
        'PBS NewsHour, "How the Tylenol murders of 1982 changed the way we consume medication" (2014)',
        'Retail Brew, "Total recall: How the Tylenol murders of 1982 ushered in tamper-resistant packaging" (2022)',
        'EBSCO Research Starters, "Seven People Die After Taking Cyanide-Laced Tylenol"',
      ],
      datoRealFinal: 'El retiro empezó el 5 de octubre de 1982 y Tylenol regresó con el nuevo empaque en noviembre de ese mismo año. El caso se estudia hasta hoy como modelo de manejo de crisis.',
      decisiones: [
        {
          id: 'jj1',
          titulo: 'Decisión 1 · Toma de decisiones bajo presión',
          tema: 'Toma de decisiones bajo presión',
          caso: 'Otoño de 1982, zona de Chicago. Siete personas mueren después de tomar cápsulas de Tylenol (el analgésico más vendido de Johnson & Johnson) que alguien envenenó con cianuro después de ponerlas en las tiendas. Antes de la crisis, Tylenol tenía más de 35 % del mercado de analgésicos sin receta.',
          pregunta: '¿Qué hace J&J con el producto?',
          opciones: {
            A: 'Retirar solo los frascos de la zona de Chicago, porque el problema fue local.',
            B: 'Retirar del mercado de todo el país unos 31 millones de frascos y sacar del aire sus anuncios de televisión.',
            C: 'Seguir vendiendo, porque la empresa no tuvo la culpa: el envenenamiento ocurrió en las tiendas.',
            D: 'No hacer nada hasta que el FBI termine su investigación.',
          },
          correcta: 'B',
          siAcierta: '¡Correcto! J&J puso primero la seguridad del público, aunque el retiro tenía un valor de más de 100 millones de dólares.',
          siFalla: {
            A: 'Si aparecía un caso fuera de Chicago, la marca habría perdido toda credibilidad por "medir" el riesgo con dinero.',
            C: 'Legalmente quizá no era culpable, pero la gente habría visto a una empresa que prefiere vender antes que proteger vidas.',
            D: 'Esperar podía costar más vidas. Una decisión tardía es una mala decisión.',
          },
          enLaVidaReal: 'En la vida real, J&J retiró del mercado de todo el país unos 31 millones de frascos y sacó del aire sus anuncios de televisión, aunque el retiro valía más de 100 millones de dólares.',
          repaso: 'la toma de decisiones bajo presión',
        },
        {
          id: 'jj2',
          titulo: 'Decisión 2 · Comunicación (integridad y bilateralidad)',
          tema: 'Comunicación: principios de integridad y bilateralidad',
          caso: 'Los medios de todo el mundo relacionan "Tylenol" con "muerte". La participación de mercado cae de más de 35 % a menos de 8 %.',
          pregunta: '¿Cómo comunica J&J?',
          opciones: {
            A: '"Sin comentarios", para no dar información a los abogados.',
            B: 'Un solo comunicado de prensa y silencio hasta que pase la noticia.',
            C: 'Participar activamente con los medios, emitir advertencias masivas al público y colaborar con las autoridades.',
            D: 'Culpar a las tiendas por no vigilar sus anaqueles.',
          },
          correcta: 'C',
          siAcierta: '¡Correcto! J&J comunicó de forma abierta y constante: la gente recibió el mensaje completo y supo qué hacer.',
          siFalla: {
            A: 'El silencio llena el vacío con rumores. La confianza se habría perdido para siempre.',
            B: 'Un solo mensaje no permite respuesta ni preguntas: la comunicación no es bilateral y el miedo sigue.',
            D: 'Culpar a otros rompe la relación con los distribuidores, que necesitaba para volver a vender.',
          },
          enLaVidaReal: 'En la vida real, J&J participó activamente con los medios, emitió advertencias masivas al público y colaboró con las autoridades.',
          repaso: 'los principios de integridad y bilateralidad de la comunicación',
        },
        {
          id: 'jj3',
          titulo: 'Decisión 3 · Dirección y relanzamiento',
          tema: 'Dirección y relanzamiento',
          caso: 'Pasaron unas semanas.',
          pregunta: '¿Cómo regresa Tylenol al mercado?',
          opciones: {
            A: 'Cambiar el nombre del producto para que la gente olvide la crisis.',
            B: 'Regresar con el mismo empaque y una campaña de publicidad muy grande.',
            C: 'Regresar con empaque a prueba de manipulación (sellos de aluminio y otras protecciones), descuentos para recuperar clientes y una nueva presentación en tabletas recubiertas, más difíciles de alterar.',
            D: 'Abandonar el producto y enfocarse en otras marcas de J&J.',
          },
          correcta: 'C',
          siAcierta: '¡Correcto! J&J relanzó Tylenol con empaque a prueba de manipulación y por un tiempo fue el único medicamento sin receta con esa protección. Ese tipo de empaque se volvió el estándar de toda la industria.',
          siFalla: {
            A: 'Habría tirado a la basura años de inversión en la marca más vendida y la gente habría sospechado que algo se escondía.',
            B: 'Sin un cambio real de seguridad, la publicidad promete algo que el producto no garantiza.',
            D: 'J&J habría perdido una de sus marcas más rentables, que entonces vendía cerca de 500 millones de dólares al año.',
          },
          enLaVidaReal: 'En la vida real, J&J relanzó Tylenol con empaque a prueba de manipulación, descuentos y tabletas recubiertas. El retiro empezó el 5 de octubre de 1982 y Tylenol regresó con el nuevo empaque en noviembre de ese mismo año. El caso se estudia hasta hoy como modelo de manejo de crisis.',
          repaso: 'la dirección de un relanzamiento después de una crisis',
        },
      ],
    },
  ],
}

// ------------------------------------------------------------------
//  Formato "plano" que se sube a Supabase (una fila por pregunta)
// ------------------------------------------------------------------

export interface PreguntaPublica {
  idx: number
  id: string
  empresa: string
  tema: string
  caso: string
  pregunta: string
  opciones: Record<Letra, string>
  imagen: Imagen
  cadena: null | { id: string; titulo: string; paso: number; total: number; decision: string; aviso?: string }
}

export interface PreguntaClave {
  correcta: Letra
  siAcierta: string
  siFalla: Partial<Record<Letra, string>>
  datoReal: string
  fuentes: string[]
  repaso: string
}

export function aplanarJuego(j: Juego = juego): Array<{ publica: PreguntaPublica; clave: PreguntaClave }> {
  const out: Array<{ publica: PreguntaPublica; clave: PreguntaClave }> = []
  j.preguntas.forEach((p) => {
    out.push({
      publica: {
        idx: out.length, id: p.id, empresa: p.empresa, tema: p.tema, caso: p.caso,
        pregunta: p.pregunta, opciones: p.opciones, imagen: p.imagen, cadena: null,
      },
      clave: { correcta: p.correcta, siAcierta: p.siAcierta, siFalla: p.siFalla, datoReal: p.datoReal, fuentes: p.fuentes, repaso: p.repaso },
    })
  })
  j.casosEnCadena.forEach((c) => {
    c.decisiones.forEach((d, i) => {
      out.push({
        publica: {
          idx: out.length, id: d.id, empresa: c.empresa, tema: d.tema, caso: d.caso,
          pregunta: d.pregunta, opciones: d.opciones, imagen: c.imagen,
          cadena: { id: c.id, titulo: c.titulo, paso: i + 1, total: c.decisiones.length, decision: d.titulo, aviso: c.aviso },
        },
        clave: { correcta: d.correcta, siAcierta: d.siAcierta, siFalla: d.siFalla, datoReal: d.enLaVidaReal, fuentes: c.fuentes, repaso: d.repaso },
      })
    })
  })
  return out
}
