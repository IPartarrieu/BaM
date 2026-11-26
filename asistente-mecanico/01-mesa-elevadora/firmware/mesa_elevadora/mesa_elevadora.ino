/*
 * ============================================================
 *  MESA ELEVADORA DE COLUMNA ÚNICA — Fase 1 Asistente Mecánico
 * ============================================================
 *  Placa:      Arduino Mega 2560
 *  Biblioteca: AccelStepper (Mike McCauley)
 *  Serial:     115200 baudios, una línea por comando, fin de línea \n
 *
 *  Principio: este programa es la ÚLTIMA palabra en seguridad.
 *  Cualquier orden (botones, PC o, en el futuro, la IA) pasa por
 *  los mismos chequeos de límites antes de mover el motor.
 * ============================================================
 */

#include <AccelStepper.h>
#include <EEPROM.h>

// ---------------- CONFIGURACIÓN MECÁNICA ----------------
const float PASOS_POR_MM     = 200.0;   // 800 pasos/vuelta / 4 mm de avance
const float ALTURA_MIN_MM    = 700.0;   // altura de cubierta en el final de carrera inferior
const float ALTURA_MAX_MM    = 1195.0;  // límite de software (bajo el final de carrera superior)
const float VEL_MM_S         = 15.0;    // velocidad normal
const float VEL_HOMING_MM_S  = 5.0;     // velocidad de búsqueda de referencia
const float ACEL_MM_S2       = 20.0;    // aceleración (suave para no golpear la carga)
const float RETROCESO_MM     = 3.0;     // cuánto se aleja del sensor tras el homing
const float MARGEN_INF_MM    = 2.0;     // límite de software inferior sobre el punto del sensor
const float ALTURA_MIN_TRABAJO = ALTURA_MIN_MM + MARGEN_INF_MM;
const bool  INVERTIR_DIR     = false;   // cambiar si "subir" gira al revés
// En la mayoría de drivers (HBS57, CL57T, DM556) energizar ENA = motor LIBRE.
const bool  ENA_ACTIVO_DESHABILITA = true;

// ---------------- PINES ----------------
const uint8_t PIN_PUL      = 2;
const uint8_t PIN_DIR      = 3;
const uint8_t PIN_ENA      = 4;
const uint8_t PIN_ALM      = 5;   // alarma del driver (LOW = alarma, ajustar según driver)
const uint8_t PIN_FC_INF   = 6;   // final de carrera inferior, NC a GND
const uint8_t PIN_FC_SUP   = 7;   // final de carrera superior, NC a GND
const uint8_t PIN_EMERG    = 8;   // contacto monitor del hongo, NC a GND
const uint8_t PIN_SUBIR    = 9;   // pulsador NA a GND
const uint8_t PIN_BAJAR    = 10;
const uint8_t PIN_MEM[3]   = {11, 12, 13};

const bool ALM_ACTIVA_EN_LOW = true;

// ---------------- ESTADO ----------------
enum Estado { HOMING_BUSCAR, HOMING_RETROCEDER, LISTO, MOVIENDO, EMERGENCIA, FALLA };
Estado estado = HOMING_BUSCAR;
const char* nombreEstado(Estado e) {
  switch (e) {
    case HOMING_BUSCAR:     return "HOMING";
    case HOMING_RETROCEDER: return "HOMING";
    case LISTO:             return "LISTO";
    case MOVIENDO:          return "MOVIENDO";
    case EMERGENCIA:        return "EMERGENCIA";
    case FALLA:             return "FALLA";
  }
  return "?";
}

AccelStepper motor(AccelStepper::DRIVER, PIN_PUL, PIN_DIR);
bool referenciado = false;     // ¿ya se hizo homing con éxito?
bool jogActivo   = false;     // movimiento por botón mantenido
String bufferSerial = "";
const char* motivoFalla = "";

// Memorias en EEPROM: 3 floats a partir de la dirección 0, + firma
const int EE_FIRMA = 100;
const uint8_t FIRMA = 0xA5;
float memorias[3] = {720.0, 900.0, 1050.0};

// Botones de memoria: detección pulsación corta / larga
unsigned long tPresionMem[3] = {0, 0, 0};
bool memGuardada[3] = {false, false, false};
const unsigned long T_GUARDAR_MS = 3000;

// ---------------- UTILIDADES ----------------
long  mmAPasos(float mm)  { return lround((mm - ALTURA_MIN_MM) * PASOS_POR_MM); }
float pasosAMm(long p)    { return ALTURA_MIN_MM + p / PASOS_POR_MM; }
float alturaActual()      { return pasosAMm(motor.currentPosition()); }

// Con NC a GND + INPUT_PULLUP: normal = LOW. Activado o cable cortado = HIGH.
bool fcInferior()  { return digitalRead(PIN_FC_INF) == HIGH; }
bool fcSuperior()  { return digitalRead(PIN_FC_SUP) == HIGH; }
bool emergencia()  { return digitalRead(PIN_EMERG)  == HIGH; }
bool alarmaDriver(){ return (digitalRead(PIN_ALM) == LOW) == ALM_ACTIVA_EN_LOW; }
bool botonPresionado(uint8_t pin) { return digitalRead(pin) == LOW; }

void habilitarMotor(bool on) {
  bool nivel = ENA_ACTIVO_DESHABILITA ? !on : on;
  digitalWrite(PIN_ENA, nivel ? HIGH : LOW);
}

void detenerEnSeco() {
  // setCurrentPosition() deja la velocidad en 0 sin perder la posición
  motor.setCurrentPosition(motor.currentPosition());
  jogActivo = false;
}

void responder(const String& s) { Serial.println(s); }

void cargarMemorias() {
  if (EEPROM.read(EE_FIRMA) != FIRMA) return;  // primera vez: usar valores por defecto
  for (int i = 0; i < 3; i++) {
    float v; EEPROM.get(i * sizeof(float), v);
    if (v >= ALTURA_MIN_TRABAJO && v <= ALTURA_MAX_MM) memorias[i] = v;
  }
}

void guardarMemoria(int i) {
  memorias[i] = alturaActual();
  EEPROM.put(i * sizeof(float), memorias[i]);
  EEPROM.update(EE_FIRMA, FIRMA);
  responder("OK GUARDADO " + String(i + 1) + " " + String(memorias[i], 1));
}

// ---------------- MOVIMIENTO ----------------
void iniciarHoming() {
  referenciado = false;
  jogActivo = false;
  habilitarMotor(true);
  motor.setMaxSpeed(VEL_HOMING_MM_S * PASOS_POR_MM);
  motor.setCurrentPosition(0);
  // Si ya está sobre el sensor, solo retrocede.
  if (fcInferior()) {
    estado = HOMING_RETROCEDER;
    motor.moveTo(lround(RETROCESO_MM * PASOS_POR_MM));
  } else {
    estado = HOMING_BUSCAR;
    motor.moveTo(-lround((ALTURA_MAX_MM - ALTURA_MIN_MM + 50) * PASOS_POR_MM));
  }
}

// Valida y ejecuta un movimiento a una altura. Devuelve texto de respuesta.
String irAAltura(float mm) {
  if (estado == EMERGENCIA)  return "ERROR EMERGENCIA";
  if (estado == FALLA)       return String("ERROR FALLA ") + motivoFalla;
  if (!referenciado)         return "ERROR SIN_REFERENCIA";
  if (mm < ALTURA_MIN_TRABAJO || mm > ALTURA_MAX_MM) return "ERROR FUERA_DE_RANGO";
  motor.setMaxSpeed(VEL_MM_S * PASOS_POR_MM);
  motor.moveTo(mmAPasos(mm));
  jogActivo = false;
  estado = MOVIENDO;
  return "OK MOVIENDO " + String(mm, 1);
}

// ---------------- SEGURIDAD (se ejecuta en cada ciclo) ----------------
void chequearSeguridad() {
  if (emergencia()) {
    if (estado != EMERGENCIA) {
      detenerEnSeco();
      habilitarMotor(false);
      estado = EMERGENCIA;
      responder("ALERTA EMERGENCIA");
    }
    return;
  }
  if (alarmaDriver() && estado != FALLA && estado != EMERGENCIA) {
    detenerEnSeco();
    habilitarMotor(false);
    referenciado = false;           // la posición ya no es confiable
    motivoFalla = "ALARMA_DRIVER";  // atasco, sobrecarga o error de encoder
    estado = FALLA;
    responder("ALERTA FALLA ALARMA_DRIVER");
    return;
  }
  // Finales de carrera según el sentido de movimiento
  long dist = motor.distanceToGo();
  bool subiendo = dist > 0, bajando = dist < 0;
  if (estado == MOVIENDO || jogActivo) {
    if ((subiendo && fcSuperior()) || (bajando && fcInferior())) {
      detenerEnSeco();
      motivoFalla = subiendo ? "FC_SUPERIOR" : "FC_INFERIOR";
      estado = FALLA;
      responder(String("ALERTA FALLA ") + motivoFalla);
    }
  }
  if (estado == HOMING_BUSCAR && fcSuperior()) {
    detenerEnSeco();
    motivoFalla = "FC_SUPERIOR_EN_HOMING";  // probablemente el motor gira al revés
    estado = FALLA;
    responder("ALERTA FALLA FC_SUPERIOR_EN_HOMING");
  }
}

// ---------------- MÁQUINA DE ESTADOS ----------------
void actualizarEstado() {
  switch (estado) {
    case HOMING_BUSCAR:
      if (fcInferior()) {
        detenerEnSeco();
        motor.setCurrentPosition(0);
        motor.moveTo(lround(RETROCESO_MM * PASOS_POR_MM));
        estado = HOMING_RETROCEDER;
      } else if (motor.distanceToGo() == 0) {
        motivoFalla = "HOMING_SIN_SENSOR";
        estado = FALLA;
        responder("ALERTA FALLA HOMING_SIN_SENSOR");
      }
      break;

    case HOMING_RETROCEDER:
      if (motor.distanceToGo() == 0) {
        if (fcInferior()) {
          motivoFalla = "FC_INFERIOR_PEGADO";
          estado = FALLA;
          responder("ALERTA FALLA FC_INFERIOR_PEGADO");
        } else {
          // El punto de contacto del sensor = ALTURA_MIN_MM
          referenciado = true;
          motor.setMaxSpeed(VEL_MM_S * PASOS_POR_MM);
          estado = LISTO;
          responder("OK REFERENCIADO " + String(alturaActual(), 1));
        }
      }
      break;

    case MOVIENDO:
      if (motor.distanceToGo() == 0 && !jogActivo) {
        estado = LISTO;
        responder("OK LLEGUE " + String(alturaActual(), 1));
      }
      break;

    default: break;
  }
}

// ---------------- BOTONERA ----------------
void leerBotones() {
  bool sub = botonPresionado(PIN_SUBIR);
  bool baj = botonPresionado(PIN_BAJAR);

  // Recuperación manual: mantener SUBIR + BAJAR juntos con hongo liberado = RESET
  static unsigned long tAmbos = 0;
  if (sub && baj) {
    if (tAmbos == 0) tAmbos = millis();
    if (millis() - tAmbos > 2000 && (estado == EMERGENCIA || estado == FALLA)) {
      tAmbos = 0;
      if (!emergencia()) { responder("OK RESET"); iniciarHoming(); }
    }
    return;
  }
  tAmbos = 0;

  if (estado == LISTO || (estado == MOVIENDO && jogActivo)) {
    if (sub && !fcSuperior()) {
      if (!jogActivo) {
        motor.setMaxSpeed(VEL_MM_S * PASOS_POR_MM);
        motor.moveTo(mmAPasos(ALTURA_MAX_MM));
        jogActivo = true; estado = MOVIENDO;
      }
    } else if (baj && !fcInferior()) {
      if (!jogActivo) {
        motor.setMaxSpeed(VEL_MM_S * PASOS_POR_MM);
        motor.moveTo(mmAPasos(ALTURA_MIN_TRABAJO));
        jogActivo = true; estado = MOVIENDO;
      }
    } else if (jogActivo) {
      motor.stop();          // desacelera suave hasta detenerse
      jogActivo = false;     // MOVIENDO pasará a LISTO al llegar a 0
    }
  }

  // Memorias: corta = ir, larga (3 s) = guardar
  for (int i = 0; i < 3; i++) {
    bool p = botonPresionado(PIN_MEM[i]);
    if (p && tPresionMem[i] == 0) { tPresionMem[i] = millis(); memGuardada[i] = false; }
    if (p && !memGuardada[i] && millis() - tPresionMem[i] > T_GUARDAR_MS && estado == LISTO) {
      guardarMemoria(i); memGuardada[i] = true;
    }
    if (!p && tPresionMem[i] != 0) {
      unsigned long dur = millis() - tPresionMem[i];
      if (!memGuardada[i] && dur > 50 && dur < T_GUARDAR_MS) responder(irAAltura(memorias[i]));
      tPresionMem[i] = 0;
    }
  }
}

// ---------------- PROTOCOLO SERIAL ----------------
void procesarComando(String linea) {
  linea.trim();
  linea.toUpperCase();
  if (linea.length() == 0) return;

  int esp = linea.indexOf(' ');
  String cmd = esp < 0 ? linea : linea.substring(0, esp);
  String arg = esp < 0 ? ""    : linea.substring(esp + 1);
  arg.trim();

  if (cmd == "ALTURA") {
    if (arg.length() == 0) { responder("ERROR FALTA_VALOR"); return; }
    responder(irAAltura(arg.toFloat()));
  } else if (cmd == "POS") {
    responder("POS " + String(alturaActual(), 1));
  } else if (cmd == "STOP") {
    motor.stop(); jogActivo = false;
    responder("OK STOP");
  } else if (cmd == "HOME" || cmd == "RESET") {
    if (emergencia()) { responder("ERROR EMERGENCIA"); return; }
    iniciarHoming();
    responder("OK HOMING");
  } else if (cmd == "MEM") {
    int i = arg.toInt();
    if (i < 1 || i > 3) { responder("ERROR MEMORIA_INVALIDA"); return; }
    responder(irAAltura(memorias[i - 1]));
  } else if (cmd == "GUARDAR") {
    int i = arg.toInt();
    if (i < 1 || i > 3) { responder("ERROR MEMORIA_INVALIDA"); return; }
    if (estado != LISTO) { responder("ERROR NO_LISTO"); return; }
    guardarMemoria(i - 1);
  } else if (cmd == "ESTADO") {
    String s = "ESTADO ";
    s += nombreEstado(estado);
    s += " POS " + String(alturaActual(), 1);
    s += " REF " + String(referenciado ? 1 : 0);
    s += " FC_INF " + String(fcInferior() ? 1 : 0);
    s += " FC_SUP " + String(fcSuperior() ? 1 : 0);
    s += " EMERG " + String(emergencia() ? 1 : 0);
    s += " ALM " + String(alarmaDriver() ? 1 : 0);
    if (estado == FALLA) s += String(" MOTIVO ") + motivoFalla;
    responder(s);
  } else if (cmd == "AYUDA") {
    responder("COMANDOS: ALTURA <mm> | POS | STOP | HOME | RESET | MEM <1-3> | GUARDAR <1-3> | ESTADO | AYUDA");
    responder("RANGO " + String(ALTURA_MIN_TRABAJO, 0) + "-" + String(ALTURA_MAX_MM, 0) + " mm");
  } else {
    responder("ERROR COMANDO_DESCONOCIDO");
  }
}

void leerSerial() {
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      if (bufferSerial.length() > 0) procesarComando(bufferSerial);
      bufferSerial = "";
    } else if (bufferSerial.length() < 40) {
      bufferSerial += c;
    }
  }
}

// ---------------- SETUP / LOOP ----------------
void setup() {
  Serial.begin(115200);
  pinMode(PIN_ENA, OUTPUT);
  habilitarMotor(false);
  pinMode(PIN_ALM,    INPUT_PULLUP);
  pinMode(PIN_FC_INF, INPUT_PULLUP);
  pinMode(PIN_FC_SUP, INPUT_PULLUP);
  pinMode(PIN_EMERG,  INPUT_PULLUP);
  pinMode(PIN_SUBIR,  INPUT_PULLUP);
  pinMode(PIN_BAJAR,  INPUT_PULLUP);
  for (int i = 0; i < 3; i++) pinMode(PIN_MEM[i], INPUT_PULLUP);

  motor.setPinsInverted(INVERTIR_DIR, false, false);
  motor.setMinPulseWidth(5);  // µs, requerido por drivers optoacoplados
  motor.setAcceleration(ACEL_MM_S2 * PASOS_POR_MM);

  cargarMemorias();
  responder("MESA ELEVADORA v1.0 - escribe AYUDA");

  delay(500);
  if (emergencia()) {
    estado = EMERGENCIA;
    responder("ALERTA EMERGENCIA - libera el hongo y envia RESET");
  } else {
    iniciarHoming();
    responder("OK HOMING");
  }
}

void loop() {
  chequearSeguridad();   // siempre primero
  leerSerial();
  leerBotones();
  actualizarEstado();
  if (estado != EMERGENCIA && estado != FALLA) motor.run();
}
