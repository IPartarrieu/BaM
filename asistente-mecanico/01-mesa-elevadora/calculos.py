"""
Calculadora de dimensionamiento - Fase 1: Mesa elevadora de columna única.
Uso:  python3 calculos.py
Cambia los valores de la sección PARÁMETROS y vuelve a ejecutar.
"""
import math

# ---------------- PARÁMETROS ----------------
g = 9.81
carga_util_kg   = 40.0    # herramientas + pieza + (futuro) brazo
cubierta_kg     = 15.0    # cubierta + soporte en voladizo
carro_kg        = 6.0     # carro + patines
voladizo_m      = 0.40    # distancia del eje de la columna al centro de la carga
FS              = 2.0     # factor de seguridad

L_columna_m     = 1.10    # altura libre de la columna (empotrada en la base)
tubo_lado_mm    = 100.0   # tubo cuadrado de acero
tubo_esp_mm     = 4.0
E_acero         = 200e9   # Pa

sep_patines_m   = 0.20    # separación vertical entre los 2 patines del carro
C0_patin_N      = 27_000  # carga estática HGH20CA (aprox., ver ficha del fabricante)

paso_husillo_m  = 0.004   # TR16x4: avance 4 mm por vuelta
eta_husillo     = 0.30    # eficiencia trapezoidal acero/bronce (autobloqueante)
velocidad_mm_s  = 15.0
recorrido_mm    = 500.0
pasos_vuelta    = 200 * 4 # motor 1.8° con microstepping 1/4
# --------------------------------------------

m_mov = carga_util_kg + cubierta_kg + carro_kg
F = m_mov * g
M = (carga_util_kg + cubierta_kg) * g * voladizo_m

print("=== CARGAS ===")
print(f"Masa móvil total ............ {m_mov:.1f} kg  -> {F:.0f} N")
print(f"Momento de voladizo ......... {M:.0f} N·m  (con FS={FS}: {M*FS:.0f} N·m)")

# Columna como viga en voladizo con momento en la punta
b, t = tubo_lado_mm/1000, tubo_esp_mm/1000
I = (b**4 - (b-2*t)**4) / 12
W = I / (b/2)
sigma = M*FS / W
theta = M * L_columna_m / (E_acero * I)
delta_col = M * L_columna_m**2 / (2 * E_acero * I)
delta_punta = delta_col + theta * voladizo_m
print("\n=== COLUMNA (tubo {:.0f}x{:.0f}x{:.0f}) ===".format(tubo_lado_mm, tubo_lado_mm, tubo_esp_mm))
print(f"Inercia I ................... {I*1e12:,.0f} mm^4")
print(f"Tensión flexión (con FS) .... {sigma/1e6:.1f} MPa  (A36/A270 fluencia ≈ 250 MPa)")
print(f"Inclinación en la cima ...... {math.degrees(theta)*60:.1f} minutos de arco")
print(f"Flecha borde de cubierta .... {delta_punta*1000:.2f} mm")

# Patines lineales: el momento se convierte en un par de fuerzas
F_par = M / sep_patines_m
print("\n=== GUÍAS LINEALES ===")
print(f"Fuerza por par de patines ... {F_par:.0f} N  (con FS: {F_par*FS:.0f} N)")
print(f"Uso de capacidad estática ... {F_par*FS / C0_patin_N * 100:.1f} % por patín (2 rieles reparten)")

# Husillo
T = F * paso_husillo_m / (2*math.pi*eta_husillo)
rps = velocidad_mm_s/1000 / paso_husillo_m
print("\n=== HUSILLO Y MOTOR ===")
print(f"Torque necesario ............ {T:.2f} N·m (con FS: {T*FS:.2f} N·m)")
print(f"Velocidad del motor ......... {rps*60:.0f} rpm")
print(f"Tiempo recorrido completo ... {recorrido_mm/velocidad_mm_s:.0f} s")
print(f"Autobloqueo (tan λ < μ) ..... {'SÍ' if paso_husillo_m/(math.pi*0.014) < 0.1 else 'NO - usar freno'}")
pasos_mm = pasos_vuelta / (paso_husillo_m*1000)
print(f"Pasos por mm ................ {pasos_mm:.0f}")
print(f"Frecuencia de pasos ......... {pasos_mm*velocidad_mm_s:.0f} Hz")
print(f"Potencia mecánica ........... {F*velocidad_mm_s/1000:.1f} W útil, {T*2*math.pi*rps:.1f} W en el eje")
