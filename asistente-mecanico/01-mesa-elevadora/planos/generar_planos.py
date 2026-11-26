"""
Genera las láminas (planos conceptuales) de la Fase 1 como HTML con SVG.
Luego se imprimen a PDF con:  node imprimir_pdf.js
Solo usa la biblioteca estándar de Python.

Sistema de coordenadas (mm):
  x = ancho (izquierda/derecha mirando la mesa de frente)
  y = profundidad (0 = eje de la columna, positivo hacia el usuario)
  z = altura (0 = piso)
"""
import math, os

# ======================= GEOMETRÍA (única fuente de verdad) =======================
G = dict(
    H_MIN=700, H_MAX=1200,          # altura de la cara superior de la cubierta
    COL=100, COL_T=4,               # tubo columna 100x100x4
    PIE_X=300,                      # eje de cada pie de la base (x = ±300)
    PIE_Y0=-200, PIE_Y1=650,        # largo de los pies (850 mm)
    PERFIL_A=40, PERFIL_H=80,       # tubo 80x40x3 de canto
    NIV=30,                         # altura niveladores
    PB=250, PB_T=10,                # placa base de la columna
    PLAT_W=160, PLAT_T=12,          # platina de rieles
    RIEL_SEP=120, RIEL_W=20, RIEL_H=18,
    PATIN_W=44, PATIN_L=77, PATIN_H=30,   # HGH20CA, H = base riel a cara del patín
    PATIN_SEP=200,                  # separación vertical entre patines
    SUPLE=20,                       # suplementos entre patines y placa carro
    CARRO_W=200, CARRO_H=280, CARRO_T=10,
    INTERF=200, INTERF_T=10, PATRON=160,
    BRAZO_W=40, BRAZO_H=60,         # tubo 60x40 de la ménsula (60 de alto)
    CUB_W=800, CUB_D=600, CUB_T=25,
    RIEL_Z0=300, RIEL_L=900,
)
G["Y_COL_FRENTE"] = G["COL"] / 2
G["Y_PLAT"] = G["Y_COL_FRENTE"] + G["PLAT_T"]                 # 62
G["Y_PATIN"] = G["Y_PLAT"] + G["PATIN_H"]                     # 92
G["Y_CARRO0"] = G["Y_PATIN"] + G["SUPLE"]                     # 112
G["Y_CARRO1"] = G["Y_CARRO0"] + G["CARRO_T"]                  # 122
G["Y_INTERF1"] = G["Y_CARRO1"] + G["INTERF_T"]                # 132
G["Y_CUB0"] = G["Y_INTERF1"]
G["Y_CUB1"] = G["Y_CUB0"] + G["CUB_D"]                        # 732
G["Z_PERFIL0"] = G["NIV"]
G["Z_PERFIL1"] = G["NIV"] + G["PERFIL_H"]                     # 110
G["Z_PB1"] = G["Z_PERFIL1"] + G["PB_T"]                       # 120
G["Z_COL1"] = G["H_MAX"]                                      # 1200
G["COL_L"] = G["Z_COL1"] - G["Z_PB1"]                         # 1080
G["Y_HUS"] = G["Y_PLAT"] + 25                                 # eje husillo (altura de centro BK/BF)
G["CARGA_Y"] = (G["Y_CUB0"] + G["Y_CUB1"]) / 2                # centro de la cubierta


def carro_z(H):
    """Devuelve (z_inf, z_sup) de la placa del carro para una altura H de cubierta."""
    top = H - 15
    return top - G["CARRO_H"], top


def tuerca_z(H):
    return carro_z(H)[0] + 40


# ======================= PRIMITIVAS SVG =======================
C = dict(
    acero="#9aa3ad", acero_osc="#6b7480", riel="#3d4652", carro="#4f7cac",
    cub="#c8a06a", motor="#26292e", menc="#d9822b", base="#5d6670",
    linea="#1d2228", cota="#c0392b", oculto="#7a8591", fondo="#ffffff",
    goma="#2b2b2b", bronce="#b0803a", verde="#2e8b57",
)


class Vista:
    """Vista ortográfica: mapea (a, b) en mm a coordenadas SVG con escala s."""

    def __init__(self, ox, oy, s):
        self.ox, self.oy, self.s = ox, oy, s
        self.el = []

    def P(self, a, b):
        return self.ox + a * self.s, self.oy - b * self.s

    def rect(self, a0, b0, a1, b1, fill="none", stroke=C["linea"], sw=0.8, dash=None, op=1):
        x0, y0 = self.P(min(a0, a1), max(b0, b1))
        w, h = abs(a1 - a0) * self.s, abs(b1 - b0) * self.s
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<rect x="{x0:.2f}" y="{y0:.2f}" width="{w:.2f}" height="{h:.2f}" '
                       f'fill="{fill}" fill-opacity="{op}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def poly(self, pts, fill="none", stroke=C["linea"], sw=0.8, dash=None, op=1):
        p = " ".join(f"{self.P(a, b)[0]:.2f},{self.P(a, b)[1]:.2f}" for a, b in pts)
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<polygon points="{p}" fill="{fill}" fill-opacity="{op}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def line(self, a0, b0, a1, b1, stroke=C["linea"], sw=0.8, dash=None):
        x0, y0 = self.P(a0, b0); x1, y1 = self.P(a1, b1)
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<line x1="{x0:.2f}" y1="{y0:.2f}" x2="{x1:.2f}" y2="{y1:.2f}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def circle(self, a, b, r, fill="none", stroke=C["linea"], sw=0.8, dash=None):
        x, y = self.P(a, b)
        d = f' stroke-dasharray="{dash}"' if dash else ""
        self.el.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{r * self.s:.2f}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def eje(self, a0, b0, a1, b1):
        self.line(a0, b0, a1, b1, stroke="#888", sw=0.5, dash="8 2 2 2")

    def text(self, a, b, t, size=9, anchor="middle", color=C["linea"], bold=False, rot=0, dx=0, dy=0):
        x, y = self.P(a, b)
        x += dx; y += dy
        w = ' font-weight="700"' if bold else ""
        r = f' transform="rotate({rot} {x:.2f} {y:.2f})"' if rot else ""
        self.el.append(f'<text x="{x:.2f}" y="{y:.2f}" font-size="{size}" text-anchor="{anchor}" fill="{color}"{w}{r}>{t}</text>')

    def etiqueta(self, a, b, ta, tb, t, anchor="start"):
        """Línea de referencia desde (a,b) hasta el texto en (ta,tb)."""
        x, y = self.P(a, b); X, Y = self.P(ta, tb)
        self.el.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.6" fill="{C["linea"]}"/>')
        self.el.append(f'<polyline points="{x:.2f},{y:.2f} {X:.2f},{Y:.2f}" fill="none" stroke="{C["linea"]}" stroke-width="0.5"/>')
        off = 3 if anchor == "start" else -3
        self.el.append(f'<text x="{X + off:.2f}" y="{Y + 3:.2f}" font-size="8.5" text-anchor="{anchor}" fill="{C["linea"]}">{t}</text>')

    def cota_h(self, a0, a1, b, off, t=None, size=8.5):
        """Cota horizontal entre a0 y a1, a la altura b, desplazada off (mm en pantalla)."""
        x0, y = self.P(a0, b); x1, _ = self.P(a1, b)
        yy = y - off
        t = t if t is not None else f"{abs(a1 - a0):.0f}"
        col = C["cota"]
        self.el.append(f'<line x1="{x0:.2f}" y1="{y:.2f}" x2="{x0:.2f}" y2="{yy - 3 * (1 if off > 0 else -1):.2f}" stroke="{col}" stroke-width="0.4"/>')
        self.el.append(f'<line x1="{x1:.2f}" y1="{y:.2f}" x2="{x1:.2f}" y2="{yy - 3 * (1 if off > 0 else -1):.2f}" stroke="{col}" stroke-width="0.4"/>')
        self.el.append(f'<line x1="{x0:.2f}" y1="{yy:.2f}" x2="{x1:.2f}" y2="{yy:.2f}" stroke="{col}" stroke-width="0.6" marker-start="url(#fl)" marker-end="url(#fl)"/>')
        self.el.append(f'<text x="{(x0 + x1) / 2:.2f}" y="{yy - 2.5:.2f}" font-size="{size}" text-anchor="middle" fill="{col}">{t}</text>')

    def cota_v(self, b0, b1, a, off, t=None, size=8.5):
        x, y0 = self.P(a, b0); _, y1 = self.P(a, b1)
        xx = x + off
        t = t if t is not None else f"{abs(b1 - b0):.0f}"
        col = C["cota"]
        sgn = 1 if off > 0 else -1
        self.el.append(f'<line x1="{x:.2f}" y1="{y0:.2f}" x2="{xx + 3 * sgn:.2f}" y2="{y0:.2f}" stroke="{col}" stroke-width="0.4"/>')
        self.el.append(f'<line x1="{x:.2f}" y1="{y1:.2f}" x2="{xx + 3 * sgn:.2f}" y2="{y1:.2f}" stroke="{col}" stroke-width="0.4"/>')
        self.el.append(f'<line x1="{xx:.2f}" y1="{y0:.2f}" x2="{xx:.2f}" y2="{y1:.2f}" stroke="{col}" stroke-width="0.6" marker-start="url(#fl)" marker-end="url(#fl)"/>')
        tx = xx - 3 if off < 0 else xx + 3
        ty = (y0 + y1) / 2
        self.el.append(f'<text x="{tx:.2f}" y="{ty:.2f}" font-size="{size}" text-anchor="middle" fill="{col}" '
                       f'transform="rotate(-90 {tx:.2f} {ty:.2f})">{t}</text>')

    def titulo(self, a, b, t, sub=None):
        self.text(a, b, t, size=11, bold=True)
        if sub:
            self.text(a, b, sub, size=8.5, color="#555", dy=12)

    def svg(self):
        return "\n".join(self.el)


# ======================= ISOMÉTRICA =======================
COS30, SIN30 = math.cos(math.radians(30)), 0.5


class Iso:
    def __init__(self, ox, oy, s):
        self.ox, self.oy, self.s = ox, oy, s
        self.caras = []   # (profundidad, svg)

    def P(self, x, y, z):
        u = (x - y) * COS30
        v = z - (x + y) * SIN30
        return self.ox + u * self.s, self.oy - v * self.s

    def caja(self, x0, y0, z0, x1, y1, z1, color, sw=0.5, op=1.0, prioridad=0.0, tapa=True):
        # El observador está en (+x, +y, +z): son visibles las caras +x, +y y +z
        def tono(hexc, f):
            r, g, b = (int(hexc[i:i + 2], 16) for i in (1, 3, 5))
            return "#%02x%02x%02x" % tuple(max(0, min(255, int(c * f))) for c in (r, g, b))
        caras = [
            ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], tono(color, 0.78)),   # +x
            ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], tono(color, 0.92)),   # +y
            ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], tono(color, 1.12)),   # +z
        ]
        if not tapa:
            caras = caras[:2]
        prof = (x0 + x1) / 2 + (y0 + y1) / 2 + (z0 + z1) / 2 + prioridad
        svg = []
        for pts, col in caras:
            p = " ".join("%.2f,%.2f" % self.P(*q) for q in pts)
            svg.append(f'<polygon points="{p}" fill="{col}" fill-opacity="{op}" stroke="#1d2228" stroke-width="{sw}" stroke-linejoin="round"/>')
        self.caras.append((prof, "\n".join(svg)))

    def etiqueta(self, x, y, z, TX, TY, t):
        """Referencia desde el punto 3D (x,y,z) hasta el texto en la posición de pantalla (TX, TY)."""
        X, Y = self.P(x, y, z)
        self.caras.append((1e9, f'<circle cx="{X:.2f}" cy="{Y:.2f}" r="2" fill="#c0392b"/>'
                                f'<polyline points="{X:.2f},{Y:.2f} {TX - 8:.2f},{TY:.2f} {TX - 2:.2f},{TY:.2f}" fill="none" stroke="#c0392b" stroke-width="0.6"/>'
                                f'<text x="{TX:.2f}" y="{TY + 3:.2f}" font-size="9.5" fill="#1d2228">{t}</text>'))

    def svg(self):
        return "\n".join(s for _, s in sorted(self.caras, key=lambda c: c[0]))


def ensamble_iso(iso, H, op=1.0, op_cub=1.0):
    g = G
    # Base: pies, travesaño, niveladores
    for sx in (-1, 1):
        x = sx * g["PIE_X"]
        iso.caja(x - 20, g["PIE_Y0"], g["Z_PERFIL0"], x + 20, g["PIE_Y1"], g["Z_PERFIL1"], C["base"], op=op, prioridad=-400)
        for yy in (g["PIE_Y0"] + 30, g["PIE_Y1"] - 30):
            iso.caja(x - 15, yy - 15, 0, x + 15, yy + 15, g["NIV"], C["goma"], op=op, prioridad=-500)
    iso.caja(-g["PIE_X"] + 20, -20, g["Z_PERFIL0"], g["PIE_X"] - 20, 20, g["Z_PERFIL1"], C["base"], op=op, prioridad=-300)
    iso.caja(-125, -125, g["Z_PERFIL1"], 125, 125, g["Z_PB1"], C["acero_osc"], op=op, prioridad=-200)
    # Columna (partida en tramos para que el orden de dibujo sea correcto)
    c = g["COL"] / 2
    paso = 120
    z = g["Z_PB1"]
    while z < g["Z_COL1"]:
        z1 = min(z + paso, g["Z_COL1"])
        iso.caja(-c, -c, z, c, c, z1, C["acero"], op=op, sw=0.35, tapa=z1 >= g["Z_COL1"])
        z = z1
    # Motor bajo el husillo
    iso.caja(-28, g["Y_HUS"] - 28, 200, 28, g["Y_HUS"] + 28, 290, C["motor"], op=op, prioridad=-50)
    # Platina + rieles
    pw = g["PLAT_W"] / 2
    z = g["Z_PB1"] + 60
    while z < g["Z_COL1"]:
        z1 = min(z + paso, g["Z_COL1"])
        iso.caja(-pw, c, z, pw, g["Y_PLAT"], z1, C["acero_osc"], op=op, sw=0.35, tapa=z1 >= g["Z_COL1"])
        for sx in (-1, 1):
            xr = sx * g["RIEL_SEP"] / 2
            if z1 > g["RIEL_Z0"]:
                iso.caja(xr - 10, g["Y_PLAT"], max(z, g["RIEL_Z0"]), xr + 10, g["Y_PLAT"] + g["RIEL_H"], z1, C["riel"], op=op, prioridad=5, sw=0.35, tapa=z1 >= g["Z_COL1"])
        z = z1
    # Carro
    cz0, cz1 = carro_z(H)
    cw = g["CARRO_W"] / 2
    iso.caja(-cw, g["Y_CARRO0"], cz0, cw, g["Y_CARRO1"], cz1, C["carro"], op=op, prioridad=40)
    iso.caja(-100, g["Y_CARRO1"], cz1 - 200, 100, g["Y_INTERF1"], cz1, C["menc"], op=op, prioridad=45)
    # Ménsula: 2 brazos + 2 travesaños + cartelas (bajo la cubierta)
    zt = H - g["CUB_T"]
    for sx in (-1, 1):
        xb = sx * g["PATRON"] / 2
        iso.caja(xb - 20, g["Y_INTERF1"], zt - g["BRAZO_H"], xb + 20, g["Y_CUB1"] - 40, zt, C["menc"], op=op, prioridad=-300)
    for y0 in (g["Y_INTERF1"] + 30, g["Y_CUB1"] - 80):
        iso.caja(-350, y0, zt - 40, 350, y0 + 40, zt, C["menc"], op=op, prioridad=-250)
    # Cubierta
    iso.caja(-g["CUB_W"] / 2, g["Y_CUB0"], zt, g["CUB_W"] / 2, g["Y_CUB1"], H, C["cub"], op=op_cub, prioridad=150)


# ======================= LÁMINAS =======================
W, Hh = 1123, 794   # A4 apaisado a 96 dpi

DEFS = ('<defs><marker id="fl" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">'
        f'<path d="M0,1 L10,5 L0,9 z" fill="{C["cota"]}"/></marker>'
        '<pattern id="ach" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">'
        '<line x1="0" y1="0" x2="0" y2="6" stroke="#555" stroke-width="0.6"/></pattern></defs>')


def cajetin(n, total, nombre, escala):
    x0, y0 = W - 400, Hh - 78
    s = [f'<rect x="20" y="20" width="{W - 40}" height="{Hh - 40}" fill="none" stroke="#1d2228" stroke-width="1.2"/>',
         f'<rect x="{x0}" y="{y0}" width="380" height="58" fill="#fff" stroke="#1d2228" stroke-width="1"/>',
         f'<line x1="{x0}" y1="{y0 + 22}" x2="{x0 + 380}" y2="{y0 + 22}" stroke="#1d2228" stroke-width="0.6"/>',
         f'<line x1="{x0 + 260}" y1="{y0 + 22}" x2="{x0 + 260}" y2="{y0 + 58}" stroke="#1d2228" stroke-width="0.6"/>',
         f'<text x="{x0 + 8}" y="{y0 + 15}" font-size="10.5" font-weight="700">ASISTENTE MECÁNICO · Fase 1 — Mesa elevadora de columna única</text>',
         f'<text x="{x0 + 8}" y="{y0 + 37}" font-size="10" font-weight="700">{nombre}</text>',
         f'<text x="{x0 + 8}" y="{y0 + 51}" font-size="8" fill="#555">Cotas en mm · {escala} · Rev. A conceptual · 2026-11-26</text>',
         f'<text x="{x0 + 320}" y="{y0 + 37}" font-size="9" text-anchor="middle">LÁMINA</text>',
         f'<text x="{x0 + 320}" y="{y0 + 52}" font-size="13" font-weight="700" text-anchor="middle">{n} / {total}</text>']
    return "\n".join(s)


def pagina(contenido, n, total, nombre, escala="Sin escala"):
    return (f'<section class="hoja"><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{Hh}" viewBox="0 0 {W} {Hh}" '
            f'font-family="Helvetica, Arial, sans-serif">{DEFS}{contenido}{cajetin(n, total, nombre, escala)}</svg></section>')


def nota(x, y, lineas, size=9, ancho=None, titulo=None):
    s = []
    alto = 16 * len(lineas) + (22 if titulo else 8)
    if ancho:
        s.append(f'<rect x="{x - 10}" y="{y - 16}" width="{ancho}" height="{alto}" rx="4" fill="#f5f7fa" stroke="#c9d1db"/>')
    yy = y
    if titulo:
        s.append(f'<text x="{x}" y="{yy}" font-size="{size + 1.5}" font-weight="700">{titulo}</text>')
        yy += 20
    for l in lineas:
        s.append(f'<text x="{x}" y="{yy}" font-size="{size}" fill="#1d2228">{l}</text>')
        yy += 16
    return "\n".join(s)


# ---------- Lámina 1: portada / isométrica ----------
def lamina_iso():
    out = []
    for i, (H, ox) in enumerate(((G["H_MIN"], 300), (G["H_MAX"], 680))):
        iso = Iso(ox, 580, 0.27)
        ensamble_iso(iso, H, op_cub=1.0 if i == 0 else 0.45)
        if i == 1:
            TX = 880
            iso.etiqueta(50, 0, 1150, TX, 200, "Columna tubo 100×100×4")
            iso.etiqueta(250, G["Y_CUB1"] - 150, H, TX, 250, "Cubierta 800×600 (transparente)")
            iso.etiqueta(G["RIEL_SEP"] / 2 + 10, G["Y_PLAT"] + 18, 600, TX, 300, "Rieles lineales HGR20 (×2)")
            iso.etiqueta(100, G["Y_CARRO1"], carro_z(H)[0] + 60, TX, 350, "Carro con 4 patines")
            iso.etiqueta(G["PATRON"] / 2 + 20, 500, H - G["CUB_T"] - 30, TX, 400, "Ménsula en voladizo")
            iso.etiqueta(28, G["Y_HUS"] + 28, 240, TX, 470, "Motor NEMA 23 + husillo TR16×4")
            iso.etiqueta(G["PIE_X"] + 20, -100, 80, TX, 540, "Base en H (pies de 850 mm)")
        out.append(iso.svg())
    out.append(f'<text x="300" y="150" font-size="14" font-weight="700" text-anchor="middle">Posición baja · cubierta a {G["H_MIN"]} mm</text>')
    out.append(f'<text x="680" y="150" font-size="14" font-weight="700" text-anchor="middle">Posición alta · cubierta a {G["H_MAX"]} mm</text>')
    out.append('<text x="40" y="60" font-size="22" font-weight="700">Vista general (isométrica)</text>')
    out.append('<text x="40" y="82" font-size="11" fill="#555">Una sola columna detrás de la mesa. El carro sube y baja por los rieles y la cubierta queda en voladizo hacia el usuario.</text>')
    return "\n".join(out)


# ---------- Lámina 2: vistas generales ----------
def lamina_vistas():
    g = G
    s = 0.36
    out = []
    # --- VISTA FRONTAL (desde el usuario): eje horizontal x, vertical z
    v = Vista(250, 690, s)
    H = g["H_MAX"]
    for sx in (-1, 1):  # extremos de los pies (en corte visto)
        v.rect(sx * g["PIE_X"] - 20, g["Z_PERFIL0"], sx * g["PIE_X"] + 20, g["Z_PERFIL1"], fill=C["base"])
        v.rect(sx * g["PIE_X"] - 15, 0, sx * g["PIE_X"] + 15, g["NIV"], fill=C["goma"])
    v.rect(-g["PIE_X"] + 20, g["Z_PERFIL0"], g["PIE_X"] - 20, g["Z_PERFIL1"], fill=C["base"], op=0.85)
    v.rect(-125, g["Z_PERFIL1"], 125, g["Z_PB1"], fill=C["acero_osc"])
    v.rect(-50, g["Z_PB1"], 50, g["Z_COL1"], fill=C["acero"])
    v.rect(-80, g["Z_PB1"] + 60, 80, g["Z_COL1"], fill=C["acero_osc"])
    for sx in (-1, 1):
        v.rect(sx * 60 - 10, g["RIEL_Z0"], sx * 60 + 10, g["RIEL_Z0"] + g["RIEL_L"], fill=C["riel"])
    v.rect(-28, 200, 28, 290, fill=C["motor"])
    cz0, cz1 = carro_z(H)
    v.rect(-100, cz0, 100, cz1, fill=C["carro"], op=0.9)
    zt = H - g["CUB_T"]
    for sx in (-1, 1):
        v.rect(sx * 80 - 20, zt - 60, sx * 80 + 20, zt, fill=C["menc"])
    v.rect(-350, zt - 40, 350, zt, fill=C["menc"], op=0.6)
    v.rect(-400, zt, 400, H, fill=C["cub"])
    # posición baja fantasma
    v.rect(-400, g["H_MIN"] - g["CUB_T"], 400, g["H_MIN"], dash="5 3", stroke=C["oculto"])
    v.text(0, g["H_MIN"] + 35, "cubierta en posición baja", size=8, color=C["oculto"])
    v.eje(0, -20, 0, 1260)
    v.cota_h(-400, 400, H, 22)
    v.cota_h(-g["PIE_X"] - 20, g["PIE_X"] + 20, 0, -18, "640 (ancho base)")
    v.cota_v(0, g["H_MIN"], -400, -30, "700 (mín.)")
    v.cota_v(0, g["H_MAX"], -400, -55, "1200 (máx.)")
    v.titulo(0, 1330, "VISTA FRONTAL", "(desde el puesto del usuario)")
    out.append(v.svg())

    # --- VISTA LATERAL: eje horizontal y, vertical z
    v = Vista(530, 690, s)
    for H, dash, op in ((g["H_MIN"], "5 3", 0.0), (g["H_MAX"], None, 1.0)):
        cz0, cz1 = carro_z(H)
        zt = H - g["CUB_T"]
        if dash:
            v.rect(g["Y_CARRO0"], cz0, g["Y_INTERF1"], cz1, dash=dash, stroke=C["oculto"])
            v.rect(g["Y_CUB0"], zt, g["Y_CUB1"], H, dash=dash, stroke=C["oculto"])
            v.rect(g["Y_INTERF1"], zt - 60, g["Y_CUB1"] - 40, zt, dash=dash, stroke=C["oculto"])
            continue
    v.rect(g["PIE_Y0"], g["Z_PERFIL0"], g["PIE_Y1"], g["Z_PERFIL1"], fill=C["base"])
    for yy in (g["PIE_Y0"] + 30, g["PIE_Y1"] - 30):
        v.rect(yy - 15, 0, yy + 15, g["NIV"], fill=C["goma"])
    v.rect(-125, g["Z_PERFIL1"], 125, g["Z_PB1"], fill=C["acero_osc"])
    v.poly([(50, g["Z_PB1"]), (125, g["Z_PB1"]), (50, g["Z_PB1"] + 150)], fill=C["acero_osc"])
    v.poly([(-50, g["Z_PB1"]), (-125, g["Z_PB1"]), (-50, g["Z_PB1"] + 150)], fill=C["acero_osc"])
    v.rect(-50, g["Z_PB1"], 50, g["Z_COL1"], fill=C["acero"])
    v.rect(50, g["Z_PB1"] + 60, g["Y_PLAT"], g["Z_COL1"], fill=C["acero_osc"])
    v.rect(g["Y_PLAT"], g["RIEL_Z0"], g["Y_PLAT"] + 18, g["RIEL_Z0"] + g["RIEL_L"], fill=C["riel"])
    v.rect(g["Y_HUS"] - 28, 200, g["Y_HUS"] + 28, 290, fill=C["motor"])
    H = g["H_MAX"]
    cz0, cz1 = carro_z(H)
    zt = H - g["CUB_T"]
    for zc in ((cz0 + cz1) / 2 - 100, (cz0 + cz1) / 2 + 100):
        v.rect(g["Y_PLAT"], zc - 38, g["Y_PATIN"], zc + 38, fill=C["riel"])
    v.rect(g["Y_PATIN"], cz0, g["Y_CARRO0"], cz1, fill="#bbb")
    v.rect(g["Y_CARRO0"], cz0, g["Y_CARRO1"], cz1, fill=C["carro"])
    v.rect(g["Y_CARRO1"], cz1 - 200, g["Y_INTERF1"], cz1, fill=C["menc"])
    v.rect(g["Y_INTERF1"], zt - 60, g["Y_CUB1"] - 40, zt, fill=C["menc"])
    v.poly([(g["Y_INTERF1"], cz1 - 190), (g["Y_INTERF1"], zt - 60), (g["Y_INTERF1"] + 330, zt - 60)], fill=C["menc"], op=0.85)
    v.rect(g["Y_CUB0"], zt, g["Y_CUB1"], H, fill=C["cub"])
    v.eje(0, -20, 0, 1260)
    # flecha de carga
    v.line(g["CARGA_Y"], H + 120, g["CARGA_Y"], H + 5, stroke=C["verde"], sw=1.6)
    v.poly([(g["CARGA_Y"] - 12, H + 30), (g["CARGA_Y"] + 12, H + 30), (g["CARGA_Y"], H + 2)], fill=C["verde"], stroke=C["verde"])
    v.text(g["CARGA_Y"], H + 130, "40 kg", size=9, color=C["verde"], bold=True)
    v.cota_h(0, g["CARGA_Y"], H + 140, 18, f"{g['CARGA_Y']:.0f} voladizo (eje → centro de carga)")
    v.cota_h(g["Y_CUB0"], g["Y_CUB1"], g["H_MIN"] - 60, 0.1, "600 cubierta")
    v.cota_h(g["PIE_Y0"], g["PIE_Y1"], 0, -18, "850 pie de la base")
    v.cota_v(g["H_MIN"], g["H_MAX"], g["Y_CUB1"], 25, "500 recorrido")
    v.etiqueta(g["Y_INTERF1"] + 100, zt - 110, 350, 900, "cartela (refuerzo diagonal)")
    v.etiqueta(g["Y_PLAT"] + 9, 500, 300, 420, "riel + patines", "start")
    v.titulo(250, 1330, "VISTA LATERAL", "(línea segmentada = posición baja)")
    out.append(v.svg())

    # --- PLANTA (vista superior): x horizontal, y vertical (y+ hacia abajo en pantalla = hacia el usuario)
    v = Vista(935, 230, 0.26)
    # en planta usamos b = -y para que el usuario quede abajo
    for sx in (-1, 1):
        v.rect(sx * g["PIE_X"] - 20, -g["PIE_Y0"], sx * g["PIE_X"] + 20, -g["PIE_Y1"], dash="5 3", stroke=C["oculto"])
    v.rect(-g["PIE_X"] + 20, 20, g["PIE_X"] - 20, -20, dash="5 3", stroke=C["oculto"])
    v.rect(-400, -g["Y_CUB0"], 400, -g["Y_CUB1"], fill=C["cub"], op=0.9)
    for sx in (-1, 1):
        v.rect(sx * 80 - 20, -g["Y_INTERF1"], sx * 80 + 20, -(g["Y_CUB1"] - 40), dash="4 2", stroke=C["menc"], sw=1)
    v.rect(-50, 50, 50, -50, fill=C["acero"])
    v.rect(-80, -50, 80, -g["Y_PLAT"], fill=C["acero_osc"])
    v.rect(-100, -g["Y_CARRO0"], 100, -g["Y_CARRO1"], fill=C["carro"])
    v.circle(0, -g["CARGA_Y"], 14, stroke=C["verde"], sw=1.4)
    v.line(-20, -g["CARGA_Y"], 20, -g["CARGA_Y"], stroke=C["verde"])
    v.line(0, -g["CARGA_Y"] - 20, 0, -g["CARGA_Y"] + 20, stroke=C["verde"])
    v.text(30, -g["CARGA_Y"], "centro de carga", size=8, anchor="start", color=C["verde"], dy=-6)
    v.cota_h(-400, 400, -g["Y_CUB1"], -18)
    v.cota_v(-g["Y_CUB1"], -g["Y_CUB0"], 400, 22, "600")
    v.text(0, -g["Y_CUB1"] - 140, "▼ usuario", size=10, bold=True)
    v.titulo(0, 300, "PLANTA", "(segmentado = base y ménsula bajo la cubierta)")
    out.append(v.svg())
    out.append(nota(810, 545, [
        "• Los pies avanzan 650 mm desde el eje de la columna:",
        "  más allá del centro de carga (432 mm) → no vuelca.",
        "• Recorrido de 500 mm: 700 a 1200 mm.",
        "• Al subir al máximo, la cubierta queda a ras",
        "  con la tapa de la columna.",
    ], ancho=300, titulo="Claves"))
    return "\n".join(out)


# ---------- Lámina 3: detalle columna, carro y husillo ----------
def lamina_columna():
    g = G
    out = []
    # Frente de la columna sin carro (x, z), escala 0.5
    v = Vista(235, 700, 0.47)
    v.rect(-125, g["Z_PERFIL1"], 125, g["Z_PB1"], fill=C["acero_osc"])
    v.rect(-50, g["Z_PB1"], 50, g["Z_COL1"], fill=C["acero"])
    v.rect(-80, g["Z_PB1"] + 60, 80, g["Z_COL1"], fill="#c3cad2")
    for sx in (-1, 1):
        v.rect(sx * 60 - 10, g["RIEL_Z0"], sx * 60 + 10, g["RIEL_Z0"] + g["RIEL_L"], fill=C["riel"])
    # husillo, soportes, acople, motor
    z_bk0, z_bk1 = 380, 420
    z_bf0, z_bf1 = 975, 1005
    v.rect(-28, 200, 28, 290, fill=C["motor"])
    v.rect(-30, 290, 30, 300, fill=C["acero_osc"])
    v.rect(-15, 300, 15, 345, fill="#e0b03a")
    v.rect(-30, 345, 30, z_bk0, fill=C["acero_osc"])
    v.rect(-30, z_bk0, 30, z_bk1, fill="#7d8b99")
    v.rect(-8, z_bk1, 8, z_bf0, fill="url(#ach)", stroke=C["linea"])
    v.rect(-30, z_bf0, 30, z_bf1, fill="#7d8b99")
    # tuerca en ambas posiciones
    for H, dash in ((g["H_MIN"], None), (g["H_MAX"], "4 2")):
        zt = tuerca_z(H)
        v.rect(-21, zt - 20, 21, zt + 20, fill=C["bronce"] if not dash else "none", stroke=C["bronce"], dash=dash, sw=1.2)
        cz0, cz1 = carro_z(H)
        v.rect(-100, cz0, 100, cz1, dash="6 3", stroke=C["carro"], sw=1.2)
        for zc in ((cz0 + cz1) / 2 - 100, (cz0 + cz1) / 2 + 100):
            for sx in (-1, 1):
                v.rect(sx * 60 - 22, zc - 38, sx * 60 + 22, zc + 38, dash="3 2", stroke=C["riel"])
    # finales de carrera
    for zf, t in ((carro_z(g["H_MIN"])[0] - 5, "Final de carrera INFERIOR (NC)"), (carro_z(g["H_MAX"])[1] + 5, "Final de carrera SUPERIOR (NC)")):
        v.rect(95, zf - 12, 125, zf + 12, fill=C["verde"])
    v.etiqueta(125, carro_z(g["H_MIN"])[0] - 5, 260, 300, "Final de carrera INFERIOR (NC)")
    v.etiqueta(125, carro_z(g["H_MAX"])[1] + 5, 260, 1230, "Final de carrera SUPERIOR (NC)")
    v.etiqueta(28, 245, 260, 170, "Motor NEMA 23 lazo cerrado 3 N·m")
    v.etiqueta(15, 322, 260, 240, "Acople de mandíbula 8×10")
    v.etiqueta(30, 400, 260, 370, "BK12 soporte FIJO (toma el peso)")
    v.etiqueta(30, 990, 260, 1010, "BF12 soporte LIBRE")
    v.etiqueta(8, 700, 260, 700, "Husillo TR16×4 (autobloqueante)")
    v.etiqueta(21, tuerca_z(g["H_MIN"]), 260, 520, "Tuerca bronce (unida al carro)")
    v.etiqueta(-70, 1100, -250, 1150, "Riel HGR20 (×2)", "end")
    v.etiqueta(-80, 250, -250, 260, "Platina 12×160 fresada", "end")
    v.etiqueta(-100, carro_z(g["H_MAX"])[0] + 30, -250, 950, "Carro posición alta", "end")
    v.etiqueta(-100, carro_z(g["H_MIN"])[0] + 30, -250, 450, "Carro posición baja", "end")
    v.cota_h(-60, 60, g["RIEL_Z0"] + g["RIEL_L"], 12, "120")
    v.cota_h(-80, 80, g["Z_PB1"] + 60, -14, "160")
    v.cota_v(g["RIEL_Z0"], g["RIEL_Z0"] + g["RIEL_L"], -80, -75, "900 riel")
    v.cota_v(g["Z_PB1"], g["Z_COL1"], 50, 90, f"{g['COL_L']} columna")
    zc = sum(carro_z(g["H_MIN"])) / 2
    v.cota_v(zc - 100, zc + 100, -82, -22, "200")
    v.titulo(0, 1290, "FRENTE DE LA COLUMNA", "(carro transparente, sin cubierta)")
    out.append(v.svg())

    # Corte horizontal A-A a la altura del carro (x, y) escala 2
    v = Vista(780, 250, 1.45)
    # columna hueca
    v.rect(-50, 50, 50, -50, fill=C["acero"])
    v.rect(-46, 46, 46, -46, fill="#fff")
    # platina (b = y)
    v.rect(-80, 50, 80, g["Y_PLAT"], fill="url(#ach)")
    for sx in (-1, 1):
        xr = sx * 60
        v.rect(xr - 10, g["Y_PLAT"], xr + 10, g["Y_PLAT"] + g["RIEL_H"], fill=C["riel"])
        v.rect(xr - 22, g["Y_PLAT"] + 4, xr + 22, g["Y_PATIN"], fill="none", stroke=C["riel"], sw=1.2)
        v.rect(xr - 20, g["Y_PATIN"], xr + 20, g["Y_CARRO0"], fill="#bbb")
    v.rect(-100, g["Y_CARRO0"], 100, g["Y_CARRO1"], fill=C["carro"])
    v.rect(-100, g["Y_CARRO1"], 100, g["Y_INTERF1"], fill=C["menc"])
    # husillo y tuerca
    v.circle(0, g["Y_HUS"], 21, fill=C["bronce"])
    v.circle(0, g["Y_HUS"], 8, fill="url(#ach)")
    v.rect(-16, g["Y_HUS"] + 15, 16, g["Y_CARRO0"], fill=C["bronce"], op=0.6)
    # Invertimos para que y+ (usuario) quede abajo
    out_corte = v.svg()
    # truco: reflejar verticalmente alrededor de y=0 del corte
    out.append(f'<g transform="translate(0,{2 * 250}) scale(1,-1)">{out_corte}</g>')
    v2 = Vista(780, 250, 1.45)
    yy = lambda y: -y
    v2.etiqueta(-30, yy(0), -150, yy(-20), "Columna 100×100×4", "end")
    v2.etiqueta(-75, yy(56), -150, yy(30), "Platina 12 mm", "end")
    v2.etiqueta(-60, yy(g["Y_PLAT"] + 9), -150, yy(70), "Riel HGR20", "end")
    v2.etiqueta(-75, yy(g["Y_PATIN"] - 5), -150, yy(105), "Patín HGH20CA", "end")
    v2.etiqueta(-60, yy(102), -150, yy(140), "Suplemento 20 mm", "end")
    v2.etiqueta(90, yy(117), 150, yy(150), "Placa del carro 10 mm")
    v2.etiqueta(90, yy(127), 150, yy(170), "Placa de interfaz 10 mm")
    v2.etiqueta(14, yy(g["Y_HUS"]), 150, yy(60), "Husillo + tuerca entre rieles")
    v2.etiqueta(10, yy(105), 150, yy(110), "Bloque de unión tuerca–carro")
    v2.cota_h(-60, 60, yy(g["Y_INTERF1"]), -22, "120")
    v2.cota_h(-100, 100, yy(g["Y_INTERF1"]), -42, "200 carro")
    v2.text(0, yy(-110), "CORTE A-A (vista superior, escala ≈ 1:2)", size=11, bold=True)
    v2.text(0, yy(-110), "usuario hacia abajo ▼", size=8.5, color="#555", dy=13)
    out.append(v2.svg())

    out.append(nota(600, 560, [
        "• El husillo va ENTRE los rieles y DETRÁS de la placa del carro.",
        "  Los suplementos de 20 mm dejan espacio para que el carro pase",
        "  por encima del soporte superior BF12.",
        "• El BK12 (abajo) toma el peso; el BF12 (arriba) solo guía.",
        "• Unión tuerca–carro con holgura (flotante) para no forzar el husillo.",
        "• Patines separados 200 mm en vertical: resisten el momento del voladizo.",
    ], ancho=470, titulo="Notas de montaje"))
    return "\n".join(out)


# ---------- Lámina 4: base ----------
def lamina_base():
    g = G
    out = []
    v = Vista(330, 440, 0.36)
    # Planta de la base (b = -y)
    for sx in (-1, 1):
        x = sx * g["PIE_X"]
        v.rect(x - 20, -g["PIE_Y0"], x + 20, -g["PIE_Y1"], fill=C["base"])
        for yy in (g["PIE_Y0"] + 30, g["PIE_Y1"] - 30):
            v.circle(x, -yy, 15, fill=C["goma"])
    v.rect(-g["PIE_X"] + 20, 20, g["PIE_X"] - 20, -20, fill=C["base"], op=0.85)
    v.rect(-125, 125, 125, -125, fill=C["acero_osc"], op=0.85)
    v.rect(-50, 50, 50, -50, fill=C["acero"])
    for a, b in ((-100, 100), (100, 100), (-100, -100), (100, -100)):
        v.circle(a, b, 6, fill="#fff")
    v.rect(-400, -g["Y_CUB0"], 400, -g["Y_CUB1"], dash="6 3", stroke=C["cub"], sw=1.2)
    v.text(0, -g["Y_CUB1"] + 25, "contorno de la cubierta (arriba)", size=8, color="#a07a3a")
    v.circle(0, -g["CARGA_Y"], 10, stroke=C["verde"], sw=1.4)
    v.text(15, -g["CARGA_Y"], "centro de carga", size=8, anchor="start", color=C["verde"])
    v.cota_h(-g["PIE_X"], g["PIE_X"], -g["PIE_Y1"], -40, "600 entre ejes de pies")
    v.cota_v(-g["PIE_Y1"], -g["PIE_Y0"], g["PIE_X"] + 20, 40, "850")
    v.cota_v(-g["PIE_Y1"], 0, -g["PIE_X"] - 20, -40, "650 hacia el usuario")
    v.cota_h(-125, 125, 125, 25, "250 placa base")
    v.etiqueta(g["PIE_X"], -(g["PIE_Y1"] - 30), g["PIE_X"] + 160, -(g["PIE_Y1"] + 40), "Nivelador M12 (×4)")
    v.etiqueta(g["PIE_X"] - 10, -300, g["PIE_X"] + 160, -300, "Pie: tubo 80×40×3 de canto")
    v.etiqueta(150, 0, g["PIE_X"] + 160, 80, "Travesaño 80×40×3")
    v.etiqueta(100, 100, g["PIE_X"] + 160, 160, "4 cartelas + placa 250×250×10")
    v.titulo(0, 310, "PLANTA DE LA BASE")
    out.append(v.svg())

    # Detalle unión columna-placa base (lateral)
    v = Vista(830, 600, 0.9)
    v.rect(-150, g["Z_PERFIL0"], 150, g["Z_PERFIL1"], fill=C["base"], op=0.9)
    v.rect(-125, g["Z_PERFIL1"], 125, g["Z_PB1"], fill="url(#ach)")
    v.rect(-50, g["Z_PB1"], 50, 450, fill=C["acero"])
    v.line(-50, 450, 50, 450, dash="2 2")
    for sx in (-1, 1):
        v.poly([(sx * 50, g["Z_PB1"]), (sx * 125, g["Z_PB1"]), (sx * 50, g["Z_PB1"] + 150)], fill=C["acero_osc"])
    v.cota_v(g["Z_PB1"], g["Z_PB1"] + 150, 125, 25, "150")
    v.cota_h(50, 125, g["Z_PB1"], -20, "75")
    v.etiqueta(90, g["Z_PB1"] + 40, 160, 330, "Cartela 8 mm (×4)")
    v.etiqueta(0, 115, 160, 200, "Placa 10 mm")
    v.etiqueta(-100, 70, -190, 30, "Travesaño", "end")
    v.titulo(0, 510, "DETALLE UNIÓN COLUMNA–BASE")
    out.append(v.svg())
    out.append(nota(60, 90, [
        "1. Soldar travesaño a los pies formando una H a escuadra.",
        "2. Soldar la placa 250×250 centrada sobre el travesaño.",
        "3. Presentar la columna, verificar plomo en 2 caras,",
        "   puntear, re-verificar y soldar en tramos alternados.",
        "4. Soldar las 4 cartelas.",
        "5. Roscar M12 en los extremos para niveladores.",
    ], ancho=360, titulo="Secuencia"))
    return "\n".join(out)


# ---------- Lámina 5: ménsula e interfaz ----------
def lamina_mensula():
    g = G
    out = []
    # Planta ménsula (x, -y)
    v = Vista(250, 110, 0.40)
    v.rect(-100, -g["Y_CARRO1"], 100, -g["Y_INTERF1"], fill=C["menc"])
    for sx in (-1, 1):
        v.rect(sx * 80 - 20, -g["Y_INTERF1"], sx * 80 + 20, -(g["Y_CUB1"] - 40), fill=C["menc"], op=0.9)
    for y0 in (g["Y_INTERF1"] + 30, g["Y_CUB1"] - 80):
        v.rect(-350, -y0, 350, -(y0 + 40), fill=C["menc"], op=0.75)
    v.rect(-400, -g["Y_CUB0"], 400, -g["Y_CUB1"], dash="6 3", stroke=C["cub"], sw=1.2)
    v.cota_h(-350, 350, -(g["Y_CUB1"] - 40), -25, "700 travesaños")
    v.cota_h(-80, 80, -g["Y_CARRO1"], 22, "160 ejes de brazos")
    v.cota_v(-(g["Y_CUB1"] - 40), -g["Y_INTERF1"], 350, 28, "560 brazos")
    v.etiqueta(80, -400, 470, -400, "Brazo tubo 60×40×3 (×2)")
    v.etiqueta(300, -(g["Y_CUB1"] - 60), 470, -(g["Y_CUB1"] - 20), "Travesaño tubo 40×40×2 (×2)")
    v.etiqueta(100, -g["Y_INTERF1"], 470, -110, "Placa de interfaz 200×200×10")
    v.titulo(0, 60, "PLANTA DE LA MÉNSULA", "(contorno segmentado = cubierta)")
    out.append(v.svg())

    # Lateral ménsula (y, z) relativo a H máx
    v = Vista(420, 690, 0.45)
    H = 600  # dibujo relativo
    zt = H - g["CUB_T"]
    cz1 = H - 15
    v.rect(g["Y_CARRO0"], cz1 - 280, g["Y_CARRO1"], cz1, fill=C["carro"])
    v.rect(g["Y_CARRO1"], cz1 - 200, g["Y_INTERF1"], cz1, fill=C["menc"])
    v.rect(g["Y_INTERF1"], zt - 60, g["Y_CUB1"] - 40, zt, fill=C["menc"])
    v.poly([(g["Y_INTERF1"], cz1 - 190), (g["Y_INTERF1"], zt - 60), (g["Y_INTERF1"] + 330, zt - 60)], fill=C["menc"], op=0.8)
    v.rect(g["Y_CUB0"], zt, g["Y_CUB1"], H, fill=C["cub"])
    for zb in (cz1 - 20, cz1 - 180):
        v.circle(g["Y_CARRO1"] + 5, zb, 5, fill="#fff")
    v.cota_h(g["Y_INTERF1"], g["Y_INTERF1"] + 330, zt - 60, -25, "330")
    v.cota_v(cz1 - 190, zt - 60, g["Y_INTERF1"], -40, "~105")
    v.etiqueta(g["Y_INTERF1"] + 80, zt - 100, 500, 330, "Cartela plancha 6 mm (×2)")
    v.etiqueta(g["Y_CARRO1"] + 5, cz1 - 180, 20, 250, "Pernos M8 (×4) — desmontable", "end")
    v.titulo(420, 680, "LATERAL DE LA MÉNSULA")
    out.append(v.svg())

    # Patrón de interfaz (x, z) escala 1
    v = Vista(900, 560, 0.95)
    v.rect(-100, -100, 100, 100, fill=C["menc"], op=0.35, stroke=C["menc"], sw=1.4)
    for a in (-80, 80):
        for b in (-80, 80):
            v.circle(a, b, 4.5, fill="#fff", sw=1)
            v.line(a - 9, b, a + 9, b, stroke="#888", sw=0.4)
            v.line(a, b - 9, a, b + 9, stroke="#888", sw=0.4)
    v.eje(-115, 0, 115, 0); v.eje(0, -115, 0, 115)
    v.cota_h(-80, 80, 100, 18, "160")
    v.cota_v(-80, 80, 100, 22, "160")
    v.cota_h(-100, 100, -100, -22, "200")
    v.text(0, 0, "4 × Ø9 (M8)", size=9, dy=-8)
    v.titulo(0, 175, "PATRÓN DE INTERFAZ ESTÁNDAR", "(igual en carro, cubierta y futuro brazo)")
    out.append(v.svg())
    out.append(nota(720, 110, [
        "Todo lo que se monte en el carro usa este",
        "mismo patrón de 4 pernos M8 a 160×160 mm:",
        "• Fase 1: ménsula + cubierta",
        "• Fase 3: plataforma del brazo",
        "• Fase 7: soporte de cámara / iluminación",
        "Cambiar de módulo = soltar 4 pernos.",
    ], ancho=330, titulo="Idea clave: modularidad"))
    return "\n".join(out)


# ---------- Lámina 6: eléctrico ----------
def lamina_electrica():
    def caja(x, y, w, h, t, sub="", col="#eef2f7", borde="#1d2228"):
        s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" fill="{col}" stroke="{borde}" stroke-width="1.1"/>'
        s += f'<text x="{x + w / 2}" y="{y + h / 2 - (4 if sub else -4)}" font-size="11" font-weight="700" text-anchor="middle">{t}</text>'
        if sub:
            s += f'<text x="{x + w / 2}" y="{y + h / 2 + 12}" font-size="8.5" text-anchor="middle" fill="#444">{sub}</text>'
        return s

    def flecha(pts, col="#1d2228", t="", tx=0, ty=0, w=1.4, dash=None):
        p = " ".join(f"{a},{b}" for a, b in pts)
        d = f' stroke-dasharray="{dash}"' if dash else ""
        s = f'<polyline points="{p}" fill="none" stroke="{col}" stroke-width="{w}"{d} marker-end="url(#fe)"/>'
        if t:
            s += f'<text x="{tx}" y="{ty}" font-size="8.5" fill="{col}">{t}</text>'
        return s

    out = ['<defs><marker id="fe" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">'
           '<path d="M0,0 L10,5 L0,10 z" fill="#1d2228"/></marker></defs>',
           '<text x="40" y="60" font-size="20" font-weight="700">Diagrama de bloques eléctrico</text>',
           '<text x="40" y="80" font-size="10.5" fill="#555">Rojo = potencia · Azul = señales · Verde = seguridad. La parada de emergencia corta la potencia del driver por hardware.</text>']
    R, A, V = "#c0392b", "#2c5d9b", "#2e8b57"
    out.append(caja(50, 130, 130, 50, "220 V AC", "red del taller", "#fdecea", R))
    out.append(caja(230, 130, 130, 50, "Interruptor", "general + fusible", "#fdecea", R))
    out.append(caja(420, 110, 150, 50, "Fuente 36 V", "10 A · 360 W", "#fdecea", R))
    out.append(caja(420, 200, 150, 50, "Fuente 5 V", "3 A", "#fdecea", R))
    out.append(caja(640, 110, 160, 50, "Contactor / relé", "de seguridad", "#e8f5ee", V))
    out.append(caja(860, 110, 170, 70, "Driver HBS57", "lazo cerrado", "#eef2f7"))
    out.append(caja(870, 260, 150, 70, "Motor NEMA 23", "+ encoder 1000 líneas", "#e6e7e9"))
    out.append(caja(560, 330, 190, 90, "Arduino Mega 2560", "control en tiempo real", "#e9f0fb", A))
    out.append(caja(80, 300, 170, 50, "Parada emergencia", "hongo NC (2 contactos)", "#e8f5ee", V))
    out.append(caja(80, 380, 170, 50, "Finales de carrera", "inferior + superior (NC)", "#e8f5ee", V))
    out.append(caja(80, 460, 170, 50, "Botonera", "SUBIR · BAJAR · M1 M2 M3", "#e9f0fb", A))
    out.append(caja(300, 520, 170, 50, "LCD 16×2 I2C", "opcional", "#e9f0fb", A))
    out.append(caja(560, 520, 190, 60, "PC / Raspberry Pi", "Fase 2+: USB serial", "#f3eefa", "#6b4fa0"))
    out.append(caja(820, 520, 210, 60, "API de Claude", "Fase 6+: voz, visión, razonamiento", "#f3eefa", "#6b4fa0"))
    out.append(flecha([(180, 155), (228, 155)], R, w=2))
    out.append(flecha([(360, 150), (390, 150), (390, 135), (418, 135)], R, w=2))
    out.append(flecha([(390, 150), (390, 225), (418, 225)], R, w=2))
    out.append(flecha([(570, 135), (638, 135)], R, "36 V", 590, 128, w=2))
    out.append(flecha([(800, 135), (858, 135)], R, "fusible 5 A", 805, 128, w=2))
    out.append(flecha([(945, 180), (945, 258)], R, "fases A/B", 952, 220, w=2))
    out.append(flecha([(935, 260), (935, 182)], A, "", 0, 0, dash="4 2"))
    out.append(f'<text x="870" y="240" font-size="8.5" fill="{A}">encoder</text>')
    out.append(flecha([(570, 225), (655, 225), (655, 328)], R, "5 V", 600, 218, w=2))
    out.append(flecha([(750, 350), (840, 350), (840, 170), (858, 170)], A, "PUL · DIR · ENA", 760, 343))
    out.append(flecha([(858, 160), (820, 160), (820, 380), (752, 380)], A, "ALM (alarma)", 762, 395))
    out.append(flecha([(250, 325), (558, 345)], V, "monitor D8", 380, 325))
    out.append(flecha([(165, 300), (165, 280), (720, 280), (720, 162)], V, "corta bobina del contactor", 400, 274, w=1.8))
    out.append(flecha([(250, 405), (558, 380)], V, "D6 · D7", 390, 388))
    out.append(flecha([(250, 485), (558, 405)], A, "D9 – D13", 390, 450))
    out.append(flecha([(560, 415), (470, 530)], A, "SDA/SCL", 480, 470))
    out.append(flecha([(655, 420), (655, 518)], "#6b4fa0", "USB 115200", 662, 470))
    out.append(flecha([(750, 550), (818, 550)], "#6b4fa0", "internet", 758, 543))
    out.append(nota(80, 640, [
        "• Contactos NC: un cable cortado se interpreta como sensor activado → la máquina se detiene (falla segura).",
        "• La IA (Fase 6+) solo envía comandos al Arduino; el Arduino valida límites y seguridad antes de mover.",
        "• Cables de motor y encoder apantallados; malla a tierra solo en el lado del driver. Estructura metálica a tierra de protección.",
    ], ancho=950, titulo="Reglas"))
    return "\n".join(out)


# ---------- Lámina 7: concepto futuro ----------
def lamina_futuro():
    g = G
    out = ['<text x="40" y="60" font-size="20" font-weight="700">Evolución: de mesa a asistente robótico</text>',
           '<text x="40" y="80" font-size="10.5" fill="#555">La misma columna, carro e interfaz de 160×160. Solo se cambia lo que va montado en el carro.</text>']
    for k, (ox, titulo) in enumerate(((150, "FASE 1 · Mesa elevadora"), (500, "FASE 3–5 · Plataforma + brazo"), (850, "FASE 6–7 · Asistente con IA"))):
        v = Vista(ox, 690, 0.27)
        v.rect(g["PIE_Y0"], g["Z_PERFIL0"], g["PIE_Y1"], g["Z_PERFIL1"], fill=C["base"])
        v.rect(-50, g["Z_PB1"], 50, g["Z_COL1"], fill=C["acero"])
        v.rect(50, g["Z_PB1"] + 60, g["Y_PLAT"], g["Z_COL1"], fill=C["acero_osc"])
        H = 1000
        cz0, cz1 = carro_z(H)
        v.rect(g["Y_PATIN"], cz0, g["Y_CARRO1"], cz1, fill=C["carro"])
        v.rect(g["Y_CARRO1"], cz1 - 200, g["Y_INTERF1"], cz1, fill=C["menc"])
        if k == 0:
            zt = H - 25
            v.rect(g["Y_INTERF1"], zt - 60, g["Y_CUB1"] - 40, zt, fill=C["menc"])
            v.poly([(g["Y_INTERF1"], cz1 - 190), (g["Y_INTERF1"], zt - 60), (g["Y_INTERF1"] + 330, zt - 60)], fill=C["menc"], op=0.8)
            v.rect(g["Y_CUB0"], zt, g["Y_CUB1"], H, fill=C["cub"])
        else:
            # plataforma corta + brazo articulado
            zp = cz1 - 20
            v.rect(g["Y_INTERF1"], zp - 50, 420, zp, fill=C["menc"])
            v.poly([(g["Y_INTERF1"], cz1 - 190), (g["Y_INTERF1"], zp - 50), (g["Y_INTERF1"] + 200, zp - 50)], fill=C["menc"], op=0.8)
            bx, bz = 330, zp
            v.rect(bx - 60, bz, bx + 60, bz + 70, fill="#3b4a5a")              # base giratoria
            sx, sz = bx, bz + 100
            ex, ez = sx + 170, sz + 230                                          # codo
            wx, wz = ex + 220, ez - 110                                          # muñeca
            for (a0, b0, a1, b1) in ((sx, sz, ex, ez), (ex, ez, wx, wz)):
                ang = math.atan2(b1 - b0, a1 - a0); n = (-math.sin(ang) * 28, math.cos(ang) * 28)
                v.poly([(a0 + n[0], b0 + n[1]), (a1 + n[0], b1 + n[1]), (a1 - n[0], b1 - n[1]), (a0 - n[0], b0 - n[1])], fill="#4f7cac")
            for (a, b) in ((sx, sz), (ex, ez), (wx, wz)):
                v.circle(a, b, 40, fill="#26292e")
            v.poly([(wx + 30, wz), (wx + 110, wz + 30), (wx + 110, wz + 10), (wx + 50, wz)], fill="#26292e")
            v.poly([(wx + 30, wz), (wx + 110, wz - 30), (wx + 110, wz - 10), (wx + 50, wz)], fill="#26292e")
            v.text(sx, sz - 70, "base giratoria", size=7.5, dy=0)
            v.text(ex, ez + 60, "codo", size=7.5)
            v.text(wx + 70, wz - 55, "pinza", size=7.5)
            if k == 2:
                v.rect(-40, g["Z_COL1"], 40, g["Z_COL1"] + 40, fill="#26292e")
                v.circle(30, g["Z_COL1"] + 20, 14, fill="#5aa0e0")
                v.text(0, g["Z_COL1"] + 80, "cámara", size=8)
                v.rect(-200, 600, -80, 720, fill="#2e8b57")
                v.text(-140, 735, "Raspberry Pi", size=7.5)
                v.text(-140, 575, "mic · parlante", size=7.5)
                v.text(-140, 900, "☁ Claude", size=11, bold=True, color="#6b4fa0")
                v.line(-140, 860, -140, 725, stroke="#6b4fa0", dash="4 3", sw=1)
        v.text(250, 1420, titulo, size=11.5, bold=True)
        out.append(v.svg())
    out.append(nota(60, 120, [
        "Ejemplo de interacción futura:",
        "Tú: «Voy a revisar el vibrador de inmersión, súbeme la mesa.»",
        "Asistente: llama a la herramienta subir_mesa(1050) → Arduino: «OK LLEGUE 1050.0»",
        "Tú: «¿Qué le ves a este rotor?» → la cámara toma una foto y Claude responde.",
    ], ancho=560, titulo="Para validar la idea"))
    return "\n".join(out)


def html():
    laminas = [
        (lamina_iso, "Vista general isométrica", "Sin escala"),
        (lamina_vistas, "Vistas generales: frontal, lateral y planta", "Escala aprox. 1:10"),
        (lamina_columna, "Detalle columna, rieles, husillo y carro", "Escala aprox. 1:7 / 1:2"),
        (lamina_base, "Base en H y unión columna–base", "Escala aprox. 1:10 / 1:4"),
        (lamina_mensula, "Ménsula en voladizo e interfaz estándar", "Escala aprox. 1:8 / 1:4"),
        (lamina_electrica, "Diagrama de bloques eléctrico", "Sin escala"),
        (lamina_futuro, "Concepto de evolución del proyecto", "Sin escala"),
    ]
    n = len(laminas)
    paginas = [pagina(f(), i + 1, n, nom, esc) for i, (f, nom, esc) in enumerate(laminas)]
    return ("<!doctype html><html lang='es'><head><meta charset='utf-8'><title>Planos Fase 1</title>"
            "<style>@page{size:A4 landscape;margin:0}body{margin:0;background:#fff}"
            ".hoja{width:1123px;height:794px;page-break-after:always;overflow:hidden}</style></head><body>"
            + "".join(paginas) + "</body></html>")


if __name__ == "__main__":
    aqui = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(aqui, "planos-fase1.html"), "w", encoding="utf-8") as f:
        f.write(html())
    print("OK planos-fase1.html")
