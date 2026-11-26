# Fase 1 — Mesa elevadora de columna única

Manual paso a paso para construir una mesa de trabajo cuya altura se ajusta con
un motor, sostenida desde **una sola columna** (en voladizo). Esta columna es la
"espina dorsal" del futuro asistente: hoy sube y baja una cubierta; mañana
subirá y bajará el brazo robótico.

> 📐 **Planos:** [`planos/planos-fase1.pdf`](planos/planos-fase1.pdf) (7 láminas:
> isométrica, vistas generales, columna y husillo, base, ménsula, eléctrico y
> evolución del proyecto). Se regeneran con `python3 generar_planos.py` y
> `node imprimir_pdf.js` dentro de la carpeta `planos/`.

---

## Índice

1. [Especificaciones objetivo](#1-especificaciones-objetivo)
2. [Concepto mecánico](#2-concepto-mecánico)
3. [Dimensionamiento (por qué estas piezas)](#3-dimensionamiento)
4. [Lista de materiales (BOM)](#4-lista-de-materiales-bom)
5. [Herramientas necesarias](#5-herramientas-necesarias)
6. [Fabricación paso a paso](#6-fabricación-paso-a-paso)
7. [Electrónica y cableado](#7-electrónica-y-cableado)
8. [Firmware Arduino](#8-firmware-arduino)
9. [Puesta en marcha y pruebas](#9-puesta-en-marcha-y-pruebas)
10. [Seguridad](#10-seguridad)
11. [Mantención](#11-mantención)
12. [Preparación para la Fase 2 y siguientes](#12-preparación-para-las-siguientes-fases)

---

## 1. Especificaciones objetivo

| Parámetro | Valor | Comentario |
|-----------|-------|------------|
| Altura de cubierta | 700 → 1200 mm | Sentado a de pie / banco de taller |
| Recorrido | 500 mm | |
| Cubierta | 600 × 800 mm | Madera terciada 25 mm o plancha de acero 3 mm con refuerzos |
| Carga útil | 40 kg | Herramientas + pieza + futuro brazo (~15 kg) |
| Voladizo | 400 mm | Del eje de la columna al centro de la carga |
| Velocidad | 15 mm/s | Recorrido completo en ~33 s |
| Precisión de posición | ±0,5 mm | Suficiente para la mesa; el brazo tendrá su propia precisión |
| Autobloqueo | Sí | Si se corta la energía, la mesa **no cae** |
| Alimentación | 220 V AC → 36 V DC | |

> Todos estos valores son ajustables. Si cambias alguno, edita `calculos.py` y
> vuelve a ejecutarlo: `python3 calculos.py`.

---

## 2. Concepto mecánico

Una columna fija de acero, empotrada en una base pesada. Sobre una cara de la
columna van **dos rieles lineales** verticales. Un **carro** con cuatro patines
corre sobre esos rieles, empujado por un **husillo trapezoidal** que gira con un
**motor paso a paso**. Del carro sale una **ménsula en voladizo** que sostiene la
cubierta.

```
        VISTA LATERAL                              VISTA SUPERIOR (corte)

   ┌──────────────────────────┐ ← cubierta              cubierta
   │                          │                  ┌──────────────────┐
   └──────┬───────────────────┘                  │                  │
          │╲  ménsula con                        │        ▲         │
   ┌──┐   │ ╲ cartela                            │        │400 mm   │
   │▓▓│◄──┴──╲  (soporte en L)                   │        │         │
   │▓▓│ carro ╲                                  └────────┼─────────┘
   │▓▓│ (4 patines)                                    ┌──┴──┐ carro
   │  │                                             ═══╡     ╞═══ rieles
   │  │║ ← husillo TR16x4 (entre                      │ ┌─┐ │
   │  │║    los rieles, tras el carro)                │ │○│ │ ← husillo
   │  │║                                              │ └─┘ │   columna
   │  │║  columna                                     └─────┘ 100x100x4
   │  │║  tubo 100x100x4
   │  │║
   │ [M] ← motor NEMA 23 + acople
 ══╧══╧═══════════════════╧══  ← base en "T" o "H" (los pies avanzan
   pies   ◄── 850 mm ──►           bajo la cubierta para que no vuelque)
```

**Decisiones clave y por qué:**

- **Husillo trapezoidal (no de bolas):** es *autobloqueante*: el peso no puede
  hacer girar el tornillo al revés. Si se corta la luz, la mesa queda donde está.
  Un husillo de bolas es más eficiente pero necesita freno.
- **Guías lineales de patín (no ruedas ni bujes de bronce):** el voladizo genera
  un momento grande; los patines lo resisten sin juego.
- **Columna fija + carro móvil (no telescópica):** mucho más fácil de fabricar
  en un taller, y deja una cara libre para montar otros módulos después.
- **Motor paso a paso de lazo cerrado:** sabe en qué posición está (encoder), no
  pierde pasos y avisa si algo lo traba. Esto es clave cuando después lo mande
  una IA.

> **Alternativa rápida (Opción A):** comprar una *columna de elevación* comercial
> de 24 V para escritorios de una pata (con sensor Hall). Es más rápido y
> confiable, pero aprendes menos y luego es más difícil integrarla con el brazo.
> Este manual sigue la **Opción B: construirla**.

---

## 3. Dimensionamiento

Resultados de `calculos.py` con los valores por defecto:

```
=== CARGAS ===
Masa móvil total ............ 61.0 kg  -> 598 N
Momento de voladizo ......... 216 N·m  (con FS=2.0: 432 N·m)

=== COLUMNA (tubo 100x100x4) ===
Tensión flexión (con FS) .... 9.1 MPa  (fluencia acero ≈ 250 MPa)
Inclinación en la cima ...... 1.7 minutos de arco
Flecha borde de cubierta .... 0.48 mm

=== GUÍAS LINEALES ===
Fuerza por par de patines ... 1079 N  (con FS: 2158 N)
Uso de capacidad estática ... 8.0 % por patín

=== HUSILLO Y MOTOR ===
Torque necesario ............ 1.27 N·m (con FS: 2.54 N·m)
Velocidad del motor ......... 225 rpm
Pasos por mm ................ 200   (microstepping 1/4)
Frecuencia de pasos ......... 3000 Hz
```

**Cómo leerlo:**

- **Columna:** el tubo 100×100×4 está muy sobredimensionado en resistencia
  (9 MPa de 250), pero lo elegimos por **rigidez** (la cubierta se hunde menos de
  medio milímetro) y porque más adelante el brazo generará cargas dinámicas
  (aceleraciones, golpes). No bajes de 80×80×3.
- **Momento → patines:** el voladizo intenta "despegar" el patín de arriba y
  "aplastar" el de abajo. Mientras más separados verticalmente estén los patines
  (`sep_patines_m`), menor es esa fuerza. **Separación mínima: 200 mm.**
- **Motor:** necesitamos ~2,5 N·m a 225 rpm. Un NEMA 23 de 3 N·m de lazo cerrado
  alimentado a 36 V entrega eso con margen. Con 24 V el torque a esa velocidad cae;
  si usas 24 V, baja la velocidad a 10 mm/s.

---

## 4. Lista de materiales (BOM)

Precios referenciales en CLP (2026), varían según proveedor (ferreterías
industriales, MercadoLibre, AliExpress).

### 4.1 Estructura

| # | Pieza | Especificación | Cant. | Ref. CLP |
|---|-------|----------------|-------|----------|
| 1 | Columna | Tubo cuadrado acero 100×100×4 mm, largo 1080 mm | 1 | 35.000 |
| 2 | Placa de montaje de rieles | Platina acero 12 × 160 × 1020 mm, **rectificada o fresada** en una cara | 1 | 30.000 |
| 3 | Base | Tubo 80×40×3 de canto: 2 pies de 850 mm + travesaño de 560 mm | ~2,3 m | 20.000 |
| 4 | Placa base de columna | Plancha acero 10 mm, 250×250 mm + 4 cartelas 8 mm | 1 | 15.000 |
| 5 | Carro | Plancha acero 10 mm o aluminio 12 mm, 200×280 mm + 4 suplementos de 20 mm + bloque de unión a la tuerca | 1 | 18.000 |
| 6 | Ménsula en voladizo | Placa de interfaz 200×200×10, 2 brazos tubo 60×40×3 de 560 mm, 2 travesaños 40×40×2 de 700 mm, 2 cartelas 6 mm | 1 juego | 18.000 |
| 7 | Cubierta | Terciado estructural 25 mm 600×800, o plancha 3 mm con bastidor | 1 | 25.000 |
| 8 | Niveladores | Pata niveladora M12 con base de goma, 100 kg c/u | 4 | 12.000 |
| 9 | Pernería | M5 (rieles), M4 (patines), M8 (carro/ménsula), M10 (base), arandelas, Loctite 243 | — | 15.000 |

### 4.2 Movimiento

| # | Pieza | Especificación | Cant. | Ref. CLP |
|---|-------|----------------|-------|----------|
| 10 | Rieles lineales | HGR20, largo 900 mm (recomendado) — *económico: SBR20 apoyado* | 2 | 60.000 |
| 11 | Patines | HGH20CA (o SBR20UU si usas SBR) | 4 | incl. |
| 12 | Husillo | Trapezoidal TR16×4, largo 700 mm, con extremos mecanizados | 1 | 25.000 |
| 13 | Tuerca | Bronce TR16×4 con brida (o POM + tuerca anti-juego) | 1 | incl. |
| 14 | Soporte fijo (motor) | BK12 (rodamientos angulares, absorbe carga axial) | 1 | 20.000 |
| 15 | Soporte libre (arriba) | BF12 | 1 | incl. |
| 16 | Acople | Tipo mandíbula (jaw/araña) 8 mm × 10 mm | 1 | 6.000 |

### 4.3 Electrónica

| # | Pieza | Especificación | Cant. | Ref. CLP |
|---|-------|----------------|-------|----------|
| 17 | Motor + driver | NEMA 23 lazo cerrado 3 N·m + driver HBS57 / CL57T (encoder 1000 líneas) | 1 | 75.000 |
| 18 | Fuente | 36 V DC, 10 A (360 W), carcasa metálica tipo riel | 1 | 30.000 |
| 19 | Fuente lógica | 5 V 3 A (o reductor DC-DC 36→5 V) | 1 | 6.000 |
| 20 | Microcontrolador | Arduino Mega 2560 (o ESP32 si quieres WiFi) | 1 | 20.000 |
| 21 | Finales de carrera | Micro switch con rodillo, contacto **NC** | 2 | 5.000 |
| 22 | Parada de emergencia | Hongo rojo con enclavamiento, contacto NC, 22 mm | 1 | 8.000 |
| 23 | Botonera | 2 pulsadores (SUBIR/BAJAR) + 3 pulsadores memoria | 1 | 8.000 |
| 24 | Pantalla (opcional) | LCD 16×2 I2C | 1 | 5.000 |
| 25 | Protecciones | Interruptor general, fusible 5 A en 36 V, borneras, canaleta | — | 15.000 |
| 26 | Caja | Caja eléctrica IP54 300×200×150 | 1 | 15.000 |
| 27 | Cable | Cable apantallado 4×0,5 para motor/encoder, 2×0,5 para sensores | — | 10.000 |

**Total referencial: ~ 500.000 CLP.** Para bajar costos: SBR20 en vez de HGR20,
motor de lazo abierto + driver DM556 (pero pierdes la detección de atasco),
estructura de material recuperado del taller.

---

## 5. Herramientas necesarias

- Soldadora (MIG ideal; arco con electrodo 6011/7018 sirve)
- Esmeril angular con disco de corte y de desbaste
- Taladro de pedestal y machos de roscar M4, M5, M8, M10
- Escuadra de precisión, nivel de burbuja, comparador con base magnética (muy útil)
- Pie de metro, regla metálica de 1 m
- Llaves Allen, llaves de punta, torquímetro pequeño
- Multímetro, cautín, crimpeadora de terminales
- PC con Arduino IDE

---

## 6. Fabricación paso a paso

### Paso 1 — Base

1. Corta 2 pies de 850 mm y 1 travesaño de 560 mm. Forma una **"H"** con los
   pies separados 600 mm entre ejes (lámina 4 de los planos). Lo importante:
   los pies avanzan **650 mm hacia el usuario** desde el eje de la columna, más
   allá del centro de carga (432 mm); si no, la mesa vuelca hacia adelante con
   carga. Hacia atrás sobresalen 200 mm.
2. Suelda la placa base de 250×250×10 al centro del travesaño. Verifica
   planitud con regla.
3. Perfora y rosca M12 en los 4 extremos para los niveladores.

> ✅ **Control:** apoyada en el piso, la base no debe cojear.

### Paso 2 — Columna

1. Corta el tubo 100×100×4 a 1080 mm con corte **a escuadra** (usa sierra de
   cinta si tienes; el esmeril deja el corte chueco).
2. Presenta la columna sobre la placa base y verifica **perpendicularidad** con
   escuadra en dos caras.
3. Puntea en 4 lados, vuelve a verificar, y luego suelda en tramos alternados
   (lado opuesto cada vez) para que el calor no la tuerza.
4. Suelda las 4 cartelas triangulares (8 mm, catetos 150 mm) entre columna y
   placa base.
5. Suelda una tapa de 6 mm en la parte superior de la columna.

> ✅ **Control:** con nivel en dos caras, la columna debe estar a plomo
> (< 1 mm de desviación en 1 m). Si no, corrige con los niveladores al final,
> pero no más de eso.

### Paso 3 — Placa de rieles (la parte más crítica)

Los rieles lineales **exigen una superficie plana**. Un tubo soldado nunca es
plano. Por eso los rieles van sobre una platina rectificada atornillada a la
columna.

1. Manda a fresar o rectificar la platina 12×160×1020 en una cara (cualquier
   maestranza lo hace). Pide planitud ≤ 0,05 mm.
2. Marca dos líneas paralelas separadas **120 mm** (eje a eje de los rieles)
   centradas en la platina. El espacio entre rieles queda libre para el
   husillo (lámina 3, corte A-A).
3. Perfora y rosca M5 según el paso de agujeros del riel (HGR20: cada 60 mm).
   Tip: usa el propio riel como plantilla, sujetado con prensas.
4. Atornilla la platina a la columna con 8 pernos M8 pasantes (o soldadura por
   puntos en los bordes, **sin** calentar la cara rectificada).

> 💡 Si usas **SBR20** (rieles con soporte de aluminio), la exigencia de
> planitud es menor y puedes montarlos directo sobre la columna con suplementos
> de lámina.

### Paso 4 — Rieles y patines

1. Monta el **riel maestro**: apriétalo contra un tope recto (una regla o una
   barra rectificada sujeta con prensas) y aprieta los pernos M5 del centro hacia
   los extremos, con Loctite 243.
2. Monta el **segundo riel** sin apretar del todo. Coloca el carro con los 4
   patines y desplázalo de arriba abajo: el segundo riel se "auto-alinea".
   Aprieta perno por perno mientras mueves el carro junto a cada uno.
3. El carro debe deslizar **suave y sin puntos duros** en todo el recorrido.

> ✅ **Control:** con un comparador sobre el carro, el paralelismo entre rieles
> debe ser < 0,05 mm. Sin comparador: si el carro se traba en algún punto, hay
> desalineación.

### Paso 5 — Husillo y motor

```
      tapa columna
   ┌──────────────┐
   │   [BF12]     │ ← soporte libre (solo guía, deja dilatar)
   │     ║        │
   │     ║ TR16x4 │
   │   [tuerca]───┼──► unida al carro con brida
   │     ║        │
   │   [BK12]     │ ← soporte fijo (toma la carga axial)
   │   [acople]   │
   │   [NEMA23]   │
   └──────────────┘ placa base
```

1. El husillo va **entre los dos rieles**, atornillado a la platina, y queda
   **detrás** de la placa del carro. Fija el soporte **BK12 abajo** (es el que
   aguanta el peso, a ~380 mm del piso) y el **BF12 arriba** (solo guía,
   a ~1000 mm). El carro pasa por encima del BF12 gracias a los suplementos
   de 20 mm (paso 6).
2. El husillo debe ser **paralelo a los rieles** en ambas direcciones (frente y
   lado). Mide la distancia husillo–riel arriba y abajo: debe ser igual (±0,1 mm).
3. Une la tuerca de bronce al carro con una **brida que permita un pequeño
   desalineamiento** (agujeros 1 mm más grandes o una tuerca flotante). Si la
   unes rígida, cualquier error de paralelismo hará que el husillo "pelee" con los
   rieles.
4. Monta el motor bajo el BK12 con su soporte y únelos con el acople de
   mandíbula.

> ✅ **Control:** sin motor, girando el husillo a mano, el carro debe subir y
> bajar con esfuerzo **parejo** en todo el recorrido.

### Paso 6 — Carro y ménsula en voladizo

1. El carro es una placa 200×280 que se atornilla a los 4 patines (M4) con
   **suplementos de 20 mm** entre patín y placa: así queda un hueco de 50 mm
   frente a la platina por donde pasan el husillo, la tuerca y el BF12. Los
   patines quedan separados verticalmente **200 mm** entre centros.
2. La ménsula son dos brazos de tubo 60×40 (560 mm, separados 160 mm entre
   ejes) que salen horizontales del carro, cada uno con una **cartela
   diagonal** de 330 mm, más dos travesaños de 700 mm que reparten el apoyo
   a lo ancho de la cubierta (lámina 5).
3. Suelda la ménsula a una placa de interfaz de 10 mm que se **atornilla** al
   carro con 4 pernos M8. **No la sueldes directo al carro**: en la Fase 3 la
   vamos a cambiar por la plataforma del brazo.
4. Atornilla la cubierta a la ménsula con pernos coche o tirafondos.

> 💡 **Interfaz estándar:** define desde ya un patrón de 4 agujeros M8 en el
> carro (por ejemplo, cuadrado de 160×160 mm). Todo lo que montes después
> (cubierta, brazo, soporte de cámara) usará ese mismo patrón.

### Paso 7 — Finales de carrera

1. Final de carrera **inferior** a 5 mm sobre la posición más baja mecánica.
2. Final de carrera **superior** a 5 mm bajo la posición más alta mecánica.
3. Pon además **topes mecánicos** de goma en ambos extremos (por si fallara un
   sensor).
4. Una leva (pletina pequeña) en el carro acciona los rodillos.

---

## 7. Electrónica y cableado

### 7.1 Diagrama de bloques

```
 220 V AC ──[Interruptor general]──[Fusible]──┬── Fuente 36 V ──[Fusible 5A]──┬── Driver HBS57 ── Motor NEMA 23
                                              │                               │        ▲
                                              │       [PARADA EMERGENCIA]─────┘        │ PUL/DIR/ENA
                                              │        corta ENA y potencia            │ ALM (alarma)
                                              └── Fuente 5 V ──── Arduino Mega ────────┘
                                                                     │
                                       Finales de carrera (NC) ──────┤
                                       Botonera SUBIR/BAJAR/M1/M2/M3 ┤
                                       LCD I2C (opcional) ───────────┤
                                       USB ─── PC / Raspberry Pi (Fase 2+)
```

### 7.2 Conexiones al Arduino Mega

| Señal | Pin Mega | Notas |
|-------|----------|-------|
| PUL+ (paso) | D2 | PUL− a GND |
| DIR+ (dirección) | D3 | DIR− a GND |
| ENA+ (habilitar) | D4 | ENA− a GND |
| ALM (alarma driver) | D5 | Entrada con pull-up; según el driver, usa optoacoplador |
| Final de carrera inferior | D6 | Contacto NC a GND, `INPUT_PULLUP` |
| Final de carrera superior | D7 | Contacto NC a GND, `INPUT_PULLUP` |
| Parada de emergencia (monitor) | D8 | Segundo contacto NC del hongo, a GND |
| Botón SUBIR | D9 | NA a GND |
| Botón BAJAR | D10 | NA a GND |
| Memoria 1 / 2 / 3 | D11 / D12 / D13 | NA a GND. Mantener 3 s = guardar altura |
| LCD SDA / SCL | D20 / D21 | Opcional |

**¿Por qué contactos NC (normalmente cerrados)?** Si un cable se corta o se
suelta, el Arduino lo ve igual que un sensor activado y **detiene** el motor.
Con NA, un cable cortado pasaría desapercibido. Es la práctica estándar en
seguridad de máquinas.

### 7.3 Configuración del driver (DIP switches)

- Microstepping: **800 pasos/vuelta** (1/4) → 200 pasos/mm con TR16×4.
- Corriente: según placa del motor (típico 4 A pico).
- Revisa el manual de tu driver: en los de lazo cerrado, la salida ALM se
  activa si el error de posición supera el límite (atasco o sobrecarga).

### 7.4 Buenas prácticas

- Cable de motor y encoder **apantallado**, malla a tierra solo en el lado del driver.
- Separa los cables de potencia (36 V/motor) de los de señal en canaletas distintas.
- Tierra común entre fuente 5 V, Arduino y lado de señal del driver.
- La carcasa metálica de la estructura **conectada a tierra** de protección (220 V).

---

## 8. Firmware Arduino

El programa está en [`firmware/mesa_elevadora/mesa_elevadora.ino`](firmware/mesa_elevadora/mesa_elevadora.ino).

**Instalación:**

1. Instala Arduino IDE 2.x.
2. Menú *Herramientas → Gestionar bibliotecas* → instala **AccelStepper** (Mike McCauley).
3. Abre el `.ino`, selecciona placa **Arduino Mega 2560**, el puerto, y sube.

**Qué hace:**

- **Homing** al encender: baja lento hasta el final de carrera inferior y define
  esa altura como `ALTURA_MIN_MM` (700 mm).
- **Botones SUBIR/BAJAR:** mueven mientras se mantienen presionados.
- **Memorias M1–M3:** pulsación corta va a la altura guardada; mantener 3 s guarda la
  altura actual (queda en EEPROM, sobrevive a cortes de luz).
- **Seguridad:** finales de carrera, parada de emergencia, alarma del driver y
  límites de software detienen el motor de inmediato.
- **Protocolo serial (115200 baudios):** permite controlar la mesa desde un PC, y
  más adelante desde el asistente con IA.

| Comando | Respuesta | Descripción |
|---------|-----------|-------------|
| `ALTURA 950` | `OK MOVIENDO 950` | Ir a 950 mm |
| `POS` | `POS 950.0` | Altura actual |
| `STOP` | `OK STOP` | Detener |
| `HOME` | `OK HOMING` | Repetir referencia |
| `ESTADO` | `ESTADO LISTO POS 950.0 ...` | Estado completo |
| `MEM 1` | `OK MOVIENDO ...` | Ir a memoria 1 |
| `GUARDAR 1` | `OK GUARDADO 1 950.0` | Guardar altura actual en memoria 1 |
| `AYUDA` | lista de comandos | |

Cualquier error responde `ERROR <motivo>` (por ejemplo `ERROR FUERA_DE_RANGO`,
`ERROR EMERGENCIA`). Este formato simple (una línea por respuesta, empieza con
`OK` o `ERROR`) es intencional: es fácil de leer para una persona **y** para un
programa.

---

## 9. Puesta en marcha y pruebas

Haz estas pruebas **en orden** y no te saltes ninguna.

1. **Sin motor acoplado:** sube el firmware, abre el Monitor Serie (115200).
   Presiona cada final de carrera, el hongo y los botones con la mano: verifica
   que el Arduino los reporta (comando `ESTADO`).
2. **Motor desacoplado del husillo:** verifica sentido de giro. Comando
   `ALTURA 750` debe girar en el sentido que **subiría** la mesa. Si no, cambia
   `INVERTIR_DIR` en el código.
3. **Acoplado, sin carga, mano en el hongo:** ejecuta `HOME`. El carro debe bajar
   lento y detenerse al tocar el final de carrera inferior.
4. **Recorrido completo sin carga:** `ALTURA 1190`, luego `ALTURA 710` (el mínimo por software es 702 mm, 2 mm sobre el sensor). Escucha:
   no debe haber golpes ni ruidos de roce.
5. **Calibración:** manda `ALTURA 1000` y mide con huincha del piso a la cubierta.
   Si hay diferencia, ajusta `PASOS_POR_MM` (regla de tres) u `ALTURA_MIN_MM`.
6. **Con carga progresiva:** 10 kg → 25 kg → 40 kg, en el borde de la cubierta.
   Mide la flecha con comparador o regla. Debe ser < 2 mm.
7. **Corte de energía con carga:** a media altura con 40 kg, desconecta la fuente.
   La mesa **no debe bajar** (autobloqueo).
8. **Parada de emergencia con carga en movimiento:** debe detenerse en menos de
   5 mm.
9. **Prueba de duración:** 50 ciclos completos (`calculos.py` da ~33 s por
   recorrido). Revisa temperatura del motor (< 80 °C en la carcasa) y
   pernos.

> 📝 Anota los resultados en una tabla con fecha. Ese registro será la "hoja de
> vida" de la máquina — y en la Fase 8 el asistente la podrá consultar.

---

## 10. Seguridad

- **Zona de atrapamiento:** entre la cubierta y la base hay riesgo de aplastar
  manos o pies al bajar. Mantén el espacio libre debajo; considera una lámina o
  fuelle de protección en la columna y, en una mejora, un sensor de contacto bajo
  la cubierta que detenga el descenso.
- **La parada de emergencia corta físicamente** la habilitación/energía del
  driver, no solo avisa al Arduino. El software es una segunda capa, no la única.
- No te pongas **nunca** bajo la cubierta en ninguna prueba.
- Nada de 220 V expuesto: todo dentro de la caja, con prensaestopas.
- Esta columna será la base de un brazo robótico. Desde ya, adopta la costumbre:
  **energía cortada y bloqueada (LOTO)** antes de meter las manos en la mecánica.

---

## 11. Mantención

| Frecuencia | Tarea |
|------------|-------|
| Semanal | Limpiar virutas y polvo de rieles y husillo (el taller es ambiente sucio) |
| Mensual | Lubricar patines (grasa de litio NLGI 2) y husillo (grasa para tornillos de potencia) |
| Mensual | Revisar apriete de pernos de rieles, ménsula y base |
| Trimestral | Medir juego axial de la tuerca: si supera 0,3 mm, cambiar tuerca |
| Trimestral | Probar finales de carrera y parada de emergencia |
| Anual | Revisar cables, conectores y acople |

> 💡 Instala un **fuelle** (cubierta de acordeón) sobre el husillo y escobillas
> en los patines: en un taller de maquinaria menor la viruta y el polvo son el
> enemigo número uno de las guías lineales.

---

## 12. Preparación para las siguientes fases

Lo que ya dejamos listo en esta fase pensando en el futuro:

- ✅ **Protocolo serial** de comandos en texto: en la Fase 2 un script en Python
  lo usará; en la Fase 6 Claude lo usará como una "herramienta"
  (por ejemplo, *"sube la mesa a la altura de trabajo para el motor del
  vibrador"* → `ALTURA 1050`).
- ✅ **Placa de interfaz atornillable** en el carro: la cubierta se saca y entra la
  plataforma del brazo.
- ✅ **Motor con encoder y alarma:** el sistema sabe si algo lo traba (base para
  detección de colisiones).
- ✅ **Columna sobredimensionada en rigidez** para soportar el brazo.

**Próximo paso (Fase 2):** programa en Python para controlar la mesa desde el PC,
con alturas predefinidas por tipo de equipo (vibradores, placas compactadoras,
generadores, etc.).
