# Asistente Mecánico — Proyecto "Brazo de Taller"

Asistente robótico para el taller de mantención de maquinaria menor (VIMAC):
una columna motorizada que sostiene una plataforma, sobre la que más adelante
irá un brazo robótico con visión, voz y un "cerebro" conectado a la API de Claude
(Anthropic).

> **Regla de oro del proyecto:** la inteligencia artificial *propone*, el
> microcontrolador *verifica y ejecuta*. Los finales de carrera, la parada de
> emergencia y los límites de fuerza/velocidad viven en el Arduino y **nunca**
> dependen de la IA ni de la conexión a internet.

---

## Arquitectura general (la meta final)

```
                ┌───────────────────────────────────────────────┐
                │        NUBE: API de Claude (Anthropic)        │
                │  razonamiento, diagnóstico, planificación     │
                └───────────────────────▲───────────────────────┘
                                        │ HTTPS (internet / WiFi)
┌───────────────────────────────────────┴───────────────────────────────┐
│  CEREBRO LOCAL  — Raspberry Pi 5 o mini-PC (Linux, Python)            │
│   • Micrófono  → voz a texto (STT)                                    │
│   • Parlante   ← texto a voz (TTS)                                    │
│   • Cámara USB → imágenes para Claude (visión)                        │
│   • "Herramientas" que Claude puede pedir: subir_mesa(mm),            │
│     mover_brazo(x,y,z), tomar_foto(), leer_manual(equipo)...          │
└───────────────────────────────────────┬───────────────────────────────┘
                                        │ USB-Serial (texto: "ALTURA 950")
┌───────────────────────────────────────┴───────────────────────────────┐
│  CONTROL EN TIEMPO REAL — Arduino Mega / ESP32                        │
│   • Motores paso a paso, drivers, encoders                            │
│   • Finales de carrera, parada de emergencia, límites                 │
│   • Ejecuta órdenes simples y responde "OK" / "ERROR"                 │
└───────────────────────────────────────┬───────────────────────────────┘
                                        │
                       ┌────────────────┴────────────────┐
                       │  MECÁNICA: columna + plataforma │
                       │  + (futuro) brazo de 4-6 ejes   │
                       └─────────────────────────────────┘
```

**¿Por qué no poner la API directamente en el Arduino?** Un Arduino Uno/Mega no
tiene la memoria ni la capacidad de manejar HTTPS, audio y video. Lo correcto es
dividir: el Arduino hace el control de motores (rápido, determinista y seguro) y
un computador pequeño hace la parte "inteligente". Se comunican con comandos de
texto por cable USB. Así, desde la Fase 1 ya diseñamos el firmware con un
**protocolo serial** que la IA podrá usar más adelante sin cambiar nada.

---

## Hoja de ruta por fases

| Fase | Entregable | Qué aprendes | Estado |
|------|------------|--------------|--------|
| **1** | [Mesa elevadora de columna única](01-mesa-elevadora/MANUAL.md) | Estructura, guías lineales, husillo, motor paso a paso, Arduino, seguridad | 📘 Manual listo |
| 2 | Control por PC: script Python que manda alturas por serial + interfaz simple | Comunicación serial, protocolo de comandos | Pendiente |
| 3 | Plataforma intercambiable sobre el carro (placa de interfaz estándar) | Diseño modular, cálculo de voladizos | Pendiente |
| 4 | Brazo de 3 ejes (base giratoria + hombro + codo) montado en la plataforma | Cinemática, reductores, servos de alto torque | Pendiente |
| 5 | Muñeca + pinza (4-6 ejes) | Cinemática inversa, efector final | Pendiente |
| 6 | Cerebro local: Raspberry Pi + voz (micrófono/parlante) + API de Claude | STT/TTS, llamadas a la API, "tool use" | Pendiente |
| 7 | Visión: cámara + Claude identifica piezas, lee placas y diagnostica | Visión por computador, prompts con imágenes | Pendiente |
| 8 | Base de conocimiento del taller (manuales de equipos VIMAC, historial de mantenciones) | Documentos como contexto, registro de OT | Pendiente |

Cada fase termina en algo **que funciona y es útil por sí mismo**: la mesa de la
Fase 1 ya te sirve como banco de trabajo regulable mientras se construye el resto.

---

## Estructura de carpetas

```
asistente-mecanico/
├── README.md                     ← este archivo (visión y hoja de ruta)
└── 01-mesa-elevadora/
    ├── MANUAL.md                 ← manual paso a paso de la Fase 1
    ├── calculos.py               ← calculadora de dimensionamiento (editable)
    ├── firmware/mesa_elevadora/
    │   └── mesa_elevadora.ino    ← programa Arduino
    └── planos/
        ├── planos-fase1.pdf      ← 7 láminas (planos conceptuales)
        ├── generar_planos.py     ← genera las láminas (editar medidas aquí)
        └── imprimir_pdf.js       ← imprime el PDF con Chromium
```
