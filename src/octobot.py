"""
OctoBot - a pet-following soft octopus robot (CadQuery model)
=============================================================
Parts
  shell          white TPU, one piece: hollow head + 8 hollow tendon arms
  chassis        rigid (PETG/PLA): snap-in base plug + ring for 8 SG90 servos
  deck           rigid: electronics tray (MCU, battery) on 3 posts above servos
  eye_cartridge  rigid, x2: camera holder that presses into each TPU eye socket
  eyelid         rigid, x2: shutter blade that drops through the cartridge = blink

Coordinates: Z up, floor at Z=0, the face looks along +X.  Units: mm.
Run:  python octobot.py      -> writes STEP + STL files into ./out
"""
import math
from pathlib import Path
import cadquery as cq

# ----------------------------------------------------------------- parameters
# Head
HEAD_R = 62.0        # outer radius of the head sphere
HEAD_ZC = 32.0       # height of the sphere centre above the floor
WALL = 2.4           # head skin thickness (TPU)

# Arms (each is a squashed egg lying on the floor)
N_ARMS = 8
ARM_RC = 72.0        # distance from robot axis to arm centre
ARM_A = 36.0         # arm half-length (radial)
ARM_B = 19.0         # arm half-width / half-height
ARM_ZC = 12.0        # arm centre height (below ARM_B => flat printable bottom)
ARM_WALL = 1.6       # arm skin thickness (thin = bendy)
ARM_RIBS = (62.0, 76.0, 90.0)   # radial stations of the tendon-guide ribs
RIB_T = 1.2
TENDON_D = 2.0       # tendon bore (fishing line / braided cord)
TENDON_Z = 4.5       # bore height: low in the arm => pulling curls the tip down

# Face
EYE_AZ = 25.0        # eyes sit +-this many degrees either side of the nose line
EYE_EL = 8.0         # and this many degrees above the head equator
EYE_BORE = 21.6      # TPU socket bore (cartridge is 22 => light squeeze fit)
EYE_COLLAR_D = 28.0
EYE_COLLAR_L = 10.0
SMILE_R = 5.4
SMILE_DEPTH = 0.9

# Range-sensor windows (ToF / ultrasonic / PIR), in the gaps between arms
PORT_AZ = (45.0, -45.0, 135.0, -135.0)
PORT_EL = -9.0
PORT_D = 9.0

# Base opening / snap lip
LIP_R = 47.5         # inner radius of the TPU lip the chassis snaps past
LIP_H = 4.8
FIT = 0.35           # clearance between rigid parts and TPU

# Chassis
PLUG_H = 7.6
SERVO_L, SERVO_W = 23.2, 12.6     # SG90 body pocket (22.8 x 12.2 + clearance)
SERVO_TAB_H = 16.0                # underside of SG90 mounting tabs
SERVO_SCREW_PITCH = 27.5
SERVO_RC = 33.75                  # radial centre of each servo pocket
RING_RI, RING_RO = 16.5, 51.0
POST_R, POST_D = 47.2, 7.0
POST_AZ = (90.0, 180.0, 270.0)
DECK_Z = 57.0
DECK_R, DECK_T = 48.0, 2.4
DECK_FLAT_X = 34.0                # deck is cut flat here to clear the eyes

# Eye cartridge
CART_OD, CART_ID = 22.0, 18.0
CART_LEN = 22.0
LENS_D = 8.5
LID_D, LID_T = 19.0, 1.6

OUT = Path(__file__).parent / "out"


# -------------------------------------------------------------------- helpers
def radial_plane(az_deg, el_deg, r=HEAD_R):
    """Plane touching the head sphere at (azimuth, elevation); local Z points
    outward, local Y points 'up' along the head surface."""
    az, el = math.radians(az_deg), math.radians(el_deg)
    n = cq.Vector(math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el))
    origin = cq.Vector(0, 0, HEAD_ZC) + n * r
    xdir = cq.Vector(-math.sin(az), math.cos(az), 0)
    return cq.Plane(origin=origin, xDir=xdir, normal=n)


def spheroid(a, b):
    """Egg shape: sphere stretched to half-length a along X, half-width b."""
    m = cq.Matrix([[a, 0, 0, 0], [0, b, 0, 0], [0, 0, b, 0]])
    return cq.Workplane("XY").add(cq.Workplane("XY").sphere(1.0).val().transformGeometry(m))


def below(z):
    """Everything under height z (for trimming)."""
    return cq.Workplane("XY").box(600, 600, 300, centered=(True, True, False)).translate((0, 0, z - 300))


def head_r_at(z, r=HEAD_R):
    return math.sqrt(max(r * r - (z - HEAD_ZC) ** 2, 0.0))


# ---------------------------------------------------------------------- shell
def make_arm():
    """One arm in its own frame (pointing along +X): returns (outer, cavity)."""
    outer = spheroid(ARM_A, ARM_B).translate((ARM_RC, 0, ARM_ZC))
    cavity = spheroid(ARM_A - ARM_WALL, ARM_B - ARM_WALL).translate((ARM_RC, 0, ARM_ZC))
    cavity = cavity.cut(below(ARM_WALL))                       # closed floor
    for x in ARM_RIBS:                                         # leave ribs standing
        cavity = cavity.cut(cq.Workplane("XY").box(RIB_T, 80, 80).translate((x, 0, 20)))
    tendon = (cq.Workplane("YZ").workplane(offset=40).center(0, TENDON_Z)
              .circle(TENDON_D / 2).extrude(80))               # through ribs + tip
    return outer, cavity.union(tendon)


def make_shell():
    arm_outer, arm_cavity = make_arm()
    head = cq.Workplane("XY").sphere(HEAD_R).translate((0, 0, HEAD_ZC))
    outer = head
    cavity = cq.Workplane("XY").sphere(HEAD_R - WALL).translate((0, 0, HEAD_ZC))
    for i in range(N_ARMS):
        ang = (i + 0.5) * 360.0 / N_ARMS       # half-step: a gap sits under the face
        outer = outer.union(arm_outer.rotate((0, 0, 0), (0, 0, 1), ang))
        cavity = cavity.union(arm_cavity.rotate((0, 0, 0), (0, 0, 1), ang))
    outer = outer.cut(below(0))
    shell = outer.cut(cavity)

    # snap lip round the base opening: 45 deg underside so it prints unsupported
    r0 = head_r_at(0, HEAD_R - WALL)
    lip = (cq.Workplane("XZ")
           .polyline([(HEAD_R, 0), (r0, 0), (LIP_R, r0 - LIP_R), (LIP_R, LIP_H), (HEAD_R, LIP_H)])
           .close().revolve(360, (0, 0, 0), (0, 1, 0)))
    shell = shell.union(lip.intersect(outer))

    # eye sockets: thick collar inside, bore straight through
    for s in (1, -1):
        pl = radial_plane(s * EYE_AZ, EYE_EL)
        collar = (cq.Workplane(pl).workplane(offset=-EYE_COLLAR_L)
                  .circle(EYE_COLLAR_D / 2).extrude(EYE_COLLAR_L + 3))
        shell = shell.union(collar.intersect(head))
        shell = shell.cut(cq.Workplane(pl).workplane(offset=-30).circle(EYE_BORE / 2).extrude(40))

    # smile (engraved; fill with black TPU or paint)
    pl = radial_plane(0, -2.0)
    ring = (cq.Workplane(pl).workplane(offset=-SMILE_DEPTH)
            .circle(SMILE_R + 0.6).circle(SMILE_R - 0.6).extrude(5))
    lower = cq.Workplane(pl).workplane(offset=-5).center(0, -6.5).rect(16, 9).extrude(12)
    shell = shell.cut(ring.intersect(lower))

    # sensor windows
    for az in PORT_AZ:
        pl = radial_plane(az, PORT_EL)
        shell = shell.cut(cq.Workplane(pl).workplane(offset=-12).circle(PORT_D / 2).extrude(20))
    return shell


# -------------------------------------------------------------------- chassis
def make_chassis():
    r0 = head_r_at(0, HEAD_R - WALL) - FIT
    rn = LIP_R - FIT
    top_r = head_r_at(LIP_H + FIT, HEAD_R - WALL) - 1.0
    prof = [(0, 0), (r0, 0), (rn, r0 - rn), (rn, LIP_H + FIT),
            (top_r, LIP_H + FIT), (top_r, PLUG_H), (0, PLUG_H)]
    body = cq.Workplane("XZ").polyline(prof).close().revolve(360, (0, 0, 0), (0, 1, 0))

    ring = (cq.Workplane("XY").workplane(offset=PLUG_H)
            .circle(RING_RO).circle(RING_RI).extrude(SERVO_TAB_H))
    body = body.union(ring)
    ring_top = PLUG_H + SERVO_TAB_H

    for i in range(N_ARMS):                    # one servo under each arm root
        ang = (i + 0.5) * 360.0 / N_ARMS
        pocket = (cq.Workplane("XY").box(SERVO_L, SERVO_W, SERVO_TAB_H + 1, centered=(True, True, False))
                  .translate((SERVO_RC, 0, PLUG_H)))
        cable = (cq.Workplane("XY").box(10, 4, 8, centered=(False, True, False))
                 .translate((RING_RI - 1, 0, PLUG_H)))
        screws = (cq.Workplane("XY").workplane(offset=ring_top - 8)
                  .pushPoints([(SERVO_RC - SERVO_SCREW_PITCH / 2, 0), (SERVO_RC + SERVO_SCREW_PITCH / 2, 0)])
                  .circle(0.9).extrude(9))
        cut = pocket.union(cable).union(screws).rotate((0, 0, 0), (0, 0, 1), ang)
        body = body.cut(cut)

    for az in POST_AZ:                         # posts carrying the deck
        a = math.radians(az)
        x, y = POST_R * math.cos(a), POST_R * math.sin(a)
        post = (cq.Workplane("XY").workplane(offset=ring_top).center(x, y)
                .circle(POST_D / 2).extrude(DECK_Z - ring_top))
        hole = (cq.Workplane("XY").workplane(offset=DECK_Z - 10).center(x, y)
                .circle(1.25).extrude(11))
        body = body.union(post).cut(hole)

    # charge-cable / wiring hole through the floor
    body = body.cut(cq.Workplane("XY").circle(6).extrude(PLUG_H + 1))
    return body


def make_deck():
    deck = cq.Workplane("XY").workplane(offset=DECK_Z).circle(DECK_R).extrude(DECK_T)
    deck = deck.cut(cq.Workplane("XY").box(200, 200, 20).translate((DECK_FLAT_X + 100, 0, DECK_Z)))
    pts = [(POST_R * math.cos(math.radians(a)), POST_R * math.sin(math.radians(a))) for a in POST_AZ]
    deck = deck.cut(cq.Workplane("XY").workplane(offset=DECK_Z - 1).pushPoints(pts).circle(1.7).extrude(5))
    deck = deck.cut(cq.Workplane("XY").workplane(offset=DECK_Z - 1).circle(10).extrude(5))  # wiring chimney
    grid = [(x, y) for x in range(-40, 31, 10) for y in range(-40, 41, 10)
            if 15 < math.hypot(x, y) < 41 and all(math.hypot(x - px, y - py) > 8 for px, py in pts)]
    deck = deck.cut(cq.Workplane("XY").workplane(offset=DECK_Z - 1).pushPoints(grid).circle(1.35).extrude(5))
    for y in (-28, 28):                        # battery strap slots
        deck = deck.cut(cq.Workplane("XY").box(22, 3, 10).translate((-5, y + (5 if y < 0 else -5), DECK_Z)))
    return deck


# ----------------------------------------------------------------------- eyes
def make_cartridge():
    """Local frame: Z = outward through the eye, origin on the head surface."""
    c = cq.Workplane("XY").workplane(offset=-CART_LEN).circle(CART_OD / 2).extrude(CART_LEN - 1)
    c = c.cut(cq.Workplane("XY").workplane(offset=-CART_LEN + 2).circle(CART_ID / 2).extrude(CART_LEN))
    flange = (cq.Workplane("XY").workplane(offset=-EYE_COLLAR_L - 2.2)
              .circle(EYE_COLLAR_D / 2 - 0.5).circle(CART_ID / 2).extrude(2.0))
    c = c.union(flange)
    c = c.cut(cq.Workplane("XY").workplane(offset=-CART_LEN - 1).circle(LENS_D / 2).extrude(4))
    c = c.cut(cq.Workplane("XY").workplane(offset=-CART_LEN - 1)
              .pushPoints([(-6.5, 0), (6.5, 0)]).circle(1.0).extrude(4))      # camera screws
    # eyelid slot: blade drops in from above, behind the TPU collar
    z0 = -EYE_COLLAR_L - 5.2
    slot = cq.Workplane("XY").workplane(offset=z0).circle(LID_D / 2 + 0.3).extrude(LID_T + 0.8)
    slot = slot.union(cq.Workplane("XY").box(LID_D + 0.6, 14, LID_T + 0.8, centered=(True, False, False))
                      .translate((0, 0, z0)))
    return c.cut(slot)


def make_eyelid():
    z0 = -EYE_COLLAR_L - 5.2 + 0.4
    lid = cq.Workplane("XY").workplane(offset=z0).circle(LID_D / 2).extrude(LID_T)
    stem = (cq.Workplane("XY").box(6, 16, LID_T, centered=(True, False, False)).translate((0, 0, z0)))
    lid = lid.union(stem)
    return lid.cut(cq.Workplane("XY").workplane(offset=z0 - 1).center(0, 13.5).circle(0.8).extrude(4))


# ------------------------------------------------------------------- assembly
def build():
    parts = {"shell": make_shell(), "chassis": make_chassis(), "deck": make_deck()}
    cart, lid = make_cartridge(), make_eyelid()
    for name, s in (("L", 1), ("R", -1)):
        loc = cq.Location(radial_plane(s * EYE_AZ, EYE_EL))
        parts[f"eye_cartridge_{name}"] = cq.Workplane("XY").add(cart.val().located(loc))
        parts[f"eyelid_{name}"] = cq.Workplane("XY").add(
            lid.translate((0, LID_D - 1, 0)).val().located(loc))       # shown open
    printable = {"shell_TPU": parts["shell"], "chassis": parts["chassis"],
                 "deck": parts["deck"].translate((0, 0, -DECK_Z)),
                 "eye_cartridge_x2": cart.translate((0, 0, CART_LEN)),
                 "eyelid_x2": lid.rotate((0, 0, 0), (1, 0, 0), 0).translate((0, 0, EYE_COLLAR_L + 4.8))}
    return parts, printable


COLORS = {"shell": (1, 1, 1, 1), "chassis": (0.25, 0.55, 0.85, 1), "deck": (0.95, 0.6, 0.2, 1),
          "eye_cartridge": (0.1, 0.1, 0.1, 1), "eyelid": (0.9, 0.3, 0.45, 1)}

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    parts, printable = build()
    assy = cq.Assembly(name="octobot")
    for name, wp in parts.items():
        key = next(k for k in COLORS if name.startswith(k))
        assy.add(wp, name=name, color=cq.Color(*COLORS[key]))
    assy.save(str(OUT / "octobot_assembly.step"))
    for name, wp in printable.items():
        cq.exporters.export(wp, str(OUT / f"{name}.stl"), tolerance=0.05, angularTolerance=0.15)
        cq.exporters.export(wp, str(OUT / f"{name}.step"))
    for name, wp in parts.items():
        bb = wp.val().BoundingBox()
        print(f"{name:18s} volume {wp.val().Volume()/1000:7.1f} cm3   "
              f"size {bb.xlen:6.1f} x {bb.ylen:6.1f} x {bb.zlen:6.1f} mm")
