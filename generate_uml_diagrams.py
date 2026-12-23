"""
generate_uml_diagrams.py
Generates formal UML Activity and Sequence Diagrams for xBitCompressor backend execution flow.
Outputs:
  - docs/uml_activity_flow.png
  - docs/uml_sequence_diagram.png
"""

import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from matplotlib.patches import FancyBboxPatch, Polygon, Circle

os.makedirs('docs', exist_ok=True)

# Styling Palette (Modern UML Standard)
BG_CANVAS = "#FFFFFF"
LANE_BG_EVEN = "#F8FAFC"
LANE_BG_ODD = "#F1F5F9"
LANE_BORDER = "#94A3B8"
LANE_HEADER_BG = "#1E293B"
LANE_HEADER_TEXT = "#FFFFFF"

# UML Element Colors
ACTION_BG = "#EFF6FF"
ACTION_BORDER = "#2563EB"
ACTION_TEXT = "#0F172A"

DECISION_BG = "#FEF3C7"
DECISION_BORDER = "#D97706"
DECISION_TEXT = "#78350F"

OBJECT_BG = "#ECFDF5"
OBJECT_BORDER = "#059669"
OBJECT_TEXT = "#064E3B"

ERROR_BG = "#FEE2E2"
ERROR_BORDER = "#DC2626"
ERROR_TEXT = "#7F1D1D"

ARROW_COLOR = "#334155"
ARROW_ERROR = "#DC2626"
ARROW_DATA = "#059669"


def draw_initial_node(ax, cx, cy, radius=0.012):
    """UML Initial Node: Solid circle"""
    circle = Circle((cx, cy), radius, facecolor="#0F172A", edgecolor="#0F172A", zorder=10)
    ax.add_patch(circle)


def draw_final_node(ax, cx, cy, radius=0.014):
    """UML Activity Final Node: Bullseye (Outer circle + filled inner circle)"""
    outer = Circle((cx, cy), radius, facecolor="#FFFFFF", edgecolor="#0F172A", lw=2, zorder=10)
    inner = Circle((cx, cy), radius * 0.6, facecolor="#0F172A", edgecolor="#0F172A", zorder=11)
    ax.add_patch(outer)
    ax.add_patch(inner)


def draw_action_state(ax, x, y, w, h, text, subtitle="", bg=ACTION_BG, border=ACTION_BORDER, text_color=ACTION_TEXT, lw=1.8, fontsize=8):
    """UML Action State: Rounded rectangle"""
    box = FancyBboxPatch((x, y), w, h,
                         boxstyle="round,pad=0.01,rounding_size=0.015",
                         facecolor=bg, edgecolor=border, linewidth=lw, zorder=4)
    ax.add_patch(box)
    if subtitle:
        ax.text(x + w / 2, y + h - 0.015, subtitle, ha='center', va='top', fontsize=fontsize - 1, fontweight='bold', color=border, zorder=5)
        ax.text(x + w / 2, y + (h - 0.015) / 2, text, ha='center', va='center', fontsize=fontsize, color=text_color, zorder=5, multialignment='center')
    else:
        ax.text(x + w / 2, y + h / 2, text, ha='center', va='center', fontsize=fontsize, color=text_color, zorder=5, multialignment='center')


def draw_decision_node(ax, cx, cy, w, h, label="", bg=DECISION_BG, border=DECISION_BORDER):
    """UML Decision / Merge Node: Diamond"""
    pts = [
        [cx, cy + h / 2],
        [cx + w / 2, cy],
        [cx, cy - h / 2],
        [cx - w / 2, cy]
    ]
    poly = Polygon(pts, closed=True, facecolor=bg, edgecolor=border, linewidth=1.8, zorder=6)
    ax.add_patch(poly)
    if label:
        ax.text(cx, cy, label, ha='center', va='center', fontsize=7.5, fontweight='bold', color=DECISION_TEXT, zorder=7, multialignment='center')


def draw_object_node(ax, x, y, w, h, name, state=""):
    """UML Object Node / Central Buffer: Rectangle"""
    box = patches.Rectangle((x, y), w, h, facecolor=OBJECT_BG, edgecolor=OBJECT_BORDER, lw=1.5, zorder=4)
    ax.add_patch(box)
    full_text = f"«object»\n{name}"
    if state:
        full_text += f"\n[{state}]"
    ax.text(x + w / 2, y + h / 2, full_text, ha='center', va='center', fontsize=7.5, color=OBJECT_TEXT, zorder=5, multialignment='center')


def draw_uml_arrow(ax, start, end, guard="", offset=(0, 0.015), color=ARROW_COLOR, lw=1.5, style="->", rad=0.0, dashed=False):
    """UML Control Flow arrow with guard condition [guard]"""
    connectionstyle = f"arc3,rad={rad}" if rad != 0.0 else "arc3"
    linestyle = '--' if dashed else '-'
    ax.annotate("", xy=end, xytext=start,
                arrowprops=dict(arrowstyle=style, color=color, lw=lw,
                                connectionstyle=connectionstyle, shrinkA=3, shrinkB=3,
                                linestyle=linestyle),
                zorder=3)
    if guard:
        lx = start[0] + (end[0] - start[0]) * 0.5 + offset[0]
        ly = start[1] + (end[1] - start[1]) * 0.5 + offset[1]
        ax.text(lx, ly, f"[{guard}]", ha='center', va='center', fontsize=7.5, color="#0F172A",
                fontweight='semibold', zorder=8,
                bbox=dict(boxstyle="round,pad=0.18", facecolor="#FFFFFF", edgecolor="#CBD5E1", lw=0.8, alpha=0.95))


# ==============================================================================
# 1. UML ACTIVITY DIAGRAM (WITH COMPONENT SWIMLANES / PARTITIONS)
# ==============================================================================
def generate_uml_activity_diagram():
    fig, ax = plt.subplots(figsize=(20, 26), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')
    fig.patch.set_facecolor(BG_CANVAS)

    # Diagram Title
    ax.text(50, 99.2, "xBitCompressor - UML 2.5 Activity Diagram: Full End-to-End Execution Flow",
            ha='center', va='top', fontsize=17, fontweight='bold', color="#0F172A")
    ax.text(50, 98.2, "Formal swimlane partition model depicting control flow, object states, decision guards, and exception handling",
            ha='center', va='top', fontsize=9.5, fontstyle='italic', color="#475569")

    # Swimlane Partitions Definition
    lanes = [
        {"name": "Client / Consumer\n(Frontend / API Client)", "x0": 1, "x1": 17, "bg": "#F8FAFC"},
        {"name": "Web Server Layer\n(app.py / Flask CORS / Config)", "x0": 17, "x1": 33, "bg": "#FFFFFF"},
        {"name": "Routing & Validation\n(compress_route.py & utils)", "x0": 33, "x1": 53, "bg": "#F8FAFC"},
        {"name": "Controller Layer\n(compress_controller.py)", "x0": 53, "x1": 69, "bg": "#FFFFFF"},
        {"name": "Image Service & PyVips Engine\n(ImageService & CustomSize)", "x0": 69, "x1": 87, "bg": "#F8FAFC"},
        {"name": "Memory & Stream Delivery\n(GC / Response Stream)", "x0": 87, "x1": 99, "bg": "#FFFFFF"},
    ]

    header_y = 96.8
    header_h = 2.2
    lane_bottom = 2.0

    for l in lanes:
        w = l["x1"] - l["x0"]
        # Header box
        hdr = patches.Rectangle((l["x0"], header_y - header_h), w, header_h,
                                facecolor=LANE_HEADER_BG, edgecolor=LANE_BORDER, lw=1.2, zorder=2)
        ax.add_patch(hdr)
        ax.text(l["x0"] + w / 2, header_y - header_h / 2, l["name"],
                ha='center', va='center', fontsize=8.5, fontweight='bold', color=LANE_HEADER_TEXT, multialignment='center', zorder=3)
        # Lane Body
        body = patches.Rectangle((l["x0"], lane_bottom), w, (header_y - header_h) - lane_bottom,
                                 facecolor=l["bg"], edgecolor=LANE_BORDER, lw=0.8, linestyle="--", zorder=1)
        ax.add_patch(body)

    # --------------------------------------------------------------------------
    # Flow Elements Placement
    # --------------------------------------------------------------------------

    # 1. Initial Node (Client Lane)
    draw_initial_node(ax, 9, 93)
    ax.text(9, 93.8, "User Action", ha='center', va='bottom', fontsize=8, fontweight='bold', color="#1E293B")

    # 2. Action: Select Image & Submit POST
    draw_action_state(ax, 2.5, 88.5, 13, 3.2,
                      "Upload image file & params\n(r in [0,1] XOR s > 0, allow_resize)\nTarget: /compress or /estimate",
                      subtitle="«action» Submit Request")
    draw_uml_arrow(ax, (9, 93 - 0.012), (9, 91.7))

    # Object: Multipart HTTP Payload
    draw_object_node(ax, 2.5, 83.5, 13, 3.2, "HTTP Multipart Request", "Image Buffer + Query Params")
    draw_uml_arrow(ax, (9, 88.5), (9, 86.7), style="->", dashed=True)

    # Cross to Web Server Layer: Ingestion & 1GB Guard
    draw_uml_arrow(ax, (15.5, 85.1), (25, 85.1), guard="HTTP POST", offset=(0, 0.8))

    # Action in Web Server: Intercept & Check Size
    draw_action_state(ax, 18.5, 83.5, 13, 3.2,
                      "Intercept Request\nCheck MAX_CONTENT_LENGTH\n(1 GB max limit)",
                      subtitle="«action» Payload Guard")

    # Decision Node in Web Server: Size <= 1GB?
    draw_decision_node(ax, 25, 78, 6, 3, "Size\n<= 1GB?")
    draw_uml_arrow(ax, (25, 83.5), (25, 79.5))

    # Error Path 1: Payload > 1GB -> 413
    draw_action_state(ax, 18.5, 71.5, 13, 3.0,
                      "Trap RequestEntityTooLarge\nReturn HTTP 413 JSON\n'File exceeds 1 GB'",
                      subtitle="«exception» 413 Handler", bg=ERROR_BG, border=ERROR_BORDER, text_color=ERROR_TEXT)
    draw_uml_arrow(ax, (22, 78), (12, 78), guard="Payload > 1GB", offset=(0, 0.8), color=ARROW_ERROR)
    draw_uml_arrow(ax, (22, 78), (25, 74.5), color=ARROW_ERROR)

    # 413 directly aborts to Final Node in Client
    draw_final_node(ax, 9, 73)
    draw_uml_arrow(ax, (18.5, 73), (10.5, 73), guard="Receive 413", color=ARROW_ERROR, offset=(0, 0.8))

    # Pass Path: Size <= 1GB -> Route to compress_route
    draw_uml_arrow(ax, (28, 78), (43, 78), guard="Size <= 1GB", offset=(0, 0.8))

    # 3. Routing & Validation Layer
    draw_action_state(ax, 35, 76.5, 16, 3.2,
                      "request.files.get('image')\npayload_image.read()\nExtract image_bytes",
                      subtitle="«action» Read Payload")

    # Decision Node: Image Provided?
    draw_decision_node(ax, 43, 71.5, 6, 2.8, "Image\nPresent?")
    draw_uml_arrow(ax, (43, 76.5), (43, 72.9))

    # Error: No image provided -> 400
    draw_action_state(ax, 35, 65.5, 7.5, 2.8, "Return 400\n'No image provided'",
                      bg=ERROR_BG, border=ERROR_BORDER, text_color=ERROR_TEXT, fontsize=7.5)
    draw_uml_arrow(ax, (40, 71.5), (38.75, 68.3), guard="image is None", color=ARROW_ERROR, offset=(-2.5, 0))
    draw_uml_arrow(ax, (35, 66.9), (9, 66.9), color=ARROW_ERROR, guard="HTTP 400", offset=(0, 0.8))
    draw_final_node(ax, 9, 66.9)

    # Success: Validate Image Signature
    draw_action_state(ax, 44, 65.5, 8.5, 2.8,
                      "exception_handler\n.handle_invalid_image()\nis_image(bytes)",
                      subtitle="«action» Signature Check", fontsize=7.5)
    draw_uml_arrow(ax, (46, 71.5), (48.25, 68.3), guard="image present", offset=(2.8, 0))

    # Decision: Valid Magic Byte? (PNG / JPEG / WEBP)
    draw_decision_node(ax, 48.25, 60.5, 6.5, 2.8, "Valid\nMIME?")
    draw_uml_arrow(ax, (48.25, 65.5), (48.25, 61.9))

    # Error: Corrupt or Unsupported MIME -> 400
    draw_action_state(ax, 34.5, 59.1, 8.5, 2.8,
                      "del image_bytes\nReturn 400\n'MIME not supported'",
                      bg=ERROR_BG, border=ERROR_BORDER, text_color=ERROR_TEXT, fontsize=7.5)
    draw_uml_arrow(ax, (45, 60.5), (43, 60.5), guard="Invalid", color=ARROW_ERROR, offset=(0, 0.8))
    draw_uml_arrow(ax, (34.5, 60.5), (9, 60.5), color=ARROW_ERROR, guard="HTTP 400", offset=(0, 0.8))
    draw_final_node(ax, 9, 60.5)

    # Success: Validate Compression Params
    draw_action_state(ax, 40, 53.5, 16.5, 3.4,
                      "_validate_compression_params()\nCheck mutual exclusivity (r XOR s)\nBounds: r in [0,1], s > 0\nParse allow_resize flag",
                      subtitle="«action» Parameter Check", fontsize=7.5)
    draw_uml_arrow(ax, (48.25, 59.1), (48.25, 56.9), guard="Valid [png|jpg|webp]", offset=(0, 0.8))

    # Decision: Params Valid?
    draw_decision_node(ax, 48.25, 48, 6.5, 2.6, "Params\nValid?")
    draw_uml_arrow(ax, (48.25, 53.5), (48.25, 49.3))

    # Error: Params invalid -> 400
    draw_action_state(ax, 34.5, 46.6, 8.5, 2.8,
                      "Return 400\n'Mutual exclusivity / bounds error'",
                      bg=ERROR_BG, border=ERROR_BORDER, text_color=ERROR_TEXT, fontsize=7.5)
    draw_uml_arrow(ax, (45, 48), (43, 48), guard="Invalid", color=ARROW_ERROR, offset=(0, 0.8))
    draw_uml_arrow(ax, (34.5, 48), (9, 48), color=ARROW_ERROR, guard="HTTP 400", offset=(0, 0.8))
    draw_final_node(ax, 9, 48)

    # 4. Route to Controller Layer
    draw_uml_arrow(ax, (51.5, 48), (61, 48), guard="Valid Params", offset=(0, 0.8))

    draw_action_state(ax, 54.5, 46.3, 13, 3.4,
                      "compress_controller\n.forward() OR .estimate()\n(image, ratio, filetype,\ndesired_size, allow_resize)",
                      subtitle="«action» Controller Entry", fontsize=7.5)

    # Decision: Mode Selection (Target Size 's' vs Ratio 'r')
    draw_decision_node(ax, 61, 41, 6.5, 2.8, "Mode\nSelection?")
    draw_uml_arrow(ax, (61, 46.3), (61, 42.4))

    # Branch A: Ratio Mode -> Instantiate ImageService
    draw_action_state(ax, 54.5, 34.5, 12.5, 3.2,
                      "Instantiate ImageService:\nratio = r or 0.8\nQ = round(ratio * 100)",
                      subtitle="«instance» ImageService", fontsize=7.5)
    draw_uml_arrow(ax, (57.75, 41), (57.75, 37.7), guard="s is None (Ratio)", offset=(-3, 0))

    # Branch B: Target Size Mode -> Instantiate CustomSize
    draw_action_state(ax, 71, 41, 14, 3.2,
                      "Instantiate CustomSize:\ntarget_size = s, tolerance=0.05\nallow_resize = allow_resize",
                      subtitle="«instance» CustomSize", fontsize=7.5)
    draw_uml_arrow(ax, (64.25, 41), (71, 41), guard="s is not None (Target Size)", offset=(0, 0.8))

    # 5. Image Service & PyVips Engine Execution
    # Merge/Forward into Service Pipeline
    draw_uml_arrow(ax, (67, 36.1), (71, 36.1), guard="image_service.compress", offset=(0, 0.8))

    draw_action_state(ax, 71, 34.5, 14.5, 3.2,
                      "vips.Image.new_from_buffer(buf)\n.autorot()\n(Orientation baked into matrix)",
                      subtitle="«engine» PyVips Pipeline Init", fontsize=7.5)

    # Metadata scrubbing
    draw_action_state(ax, 71, 29.5, 14.5, 3.2,
                      "_remove_metadata(target_image)\nRegex purge: exif, xmp, iptc,\nphotoshop, thumbnails, comments",
                      subtitle="«pipeline» Metadata Stripping", fontsize=7.5)
    draw_uml_arrow(ax, (78.25, 34.5), (78.25, 32.7))

    # CustomSize Specific Processing (Matte + BPP Budgeting + Binary Search)
    draw_action_state(ax, 71, 23.5, 14.5, 4.4,
                      "CustomSize Adaptive Sizing:\n• If JPEG & alpha: matte over [255,255,255]\n• Budget target_pixels = (target_size*8)/BPP\n• If allow_resize: scale = sqrt(target_px/orig_px)\n• Binary Search Q in [15..95] or [1..95] (6-8 iters)\n• Fallback scale reduction or Q=1 floor",
                      subtitle="«algorithm» Adaptive Solver", fontsize=7)
    draw_uml_arrow(ax, (78.25, 29.5), (78.25, 27.9))

    # Encoder Execution
    draw_action_state(ax, 71, 18.2, 14.5, 3.5,
                      "Execute Codec Encoder:\n• JPEG: jpegsave_buffer(trellis, dering, interlace)\n• WebP: webpsave_buffer(effort=4, min_size)\n• PNG: pngsave_buffer(palette=True, comp=9)",
                      subtitle="«codec» Optimized Serialization", fontsize=7.2)
    draw_uml_arrow(ax, (78.25, 23.5), (78.25, 21.7))

    # Object: Compressed Bytes
    draw_object_node(ax, 71, 13.5, 14.5, 2.8, "Compressed Image Bytes", "in-memory buffer")
    draw_uml_arrow(ax, (78.25, 18.2), (78.25, 16.3), dashed=True)

    # Return to Controller & Endpoint Decision
    draw_uml_arrow(ax, (71, 14.9), (63, 14.9), guard="Return Bytes to Controller", offset=(0, 0.8))

    # Controller finally: image_service.cleanup()
    draw_action_state(ax, 54, 13.5, 9, 2.8,
                      "finally:\nimage_service.cleanup()\n(Nullify refs / close)",
                      subtitle="«cleanup» Release", fontsize=7)

    # Decision: Endpoint Target (/compress vs /estimate)
    draw_decision_node(ax, 58.5, 8.5, 7, 2.8, "Target\nEndpoint?")
    draw_uml_arrow(ax, (58.5, 13.5), (58.5, 9.9))

    # Branch /estimate: compute len(data) -> JSON
    draw_action_state(ax, 38, 7.1, 14, 2.8,
                      "return len(data)\nWrap in JSON:\n{'estimated_bytes': n}",
                      subtitle="«response» Estimate JSON", fontsize=7.5)
    draw_uml_arrow(ax, (55, 8.5), (52, 8.5), guard="/estimate", offset=(0, 0.8))

    # Branch /compress: fake.uuid4() -> Attachment Stream
    draw_action_state(ax, 69, 7.1, 14, 2.8,
                      "Generate UUID v4 filename\nResponse(data, mimetype=image/*,\nContent-Disposition: attachment)",
                      subtitle="«response» Binary Stream", fontsize=7.5)
    draw_uml_arrow(ax, (62, 8.5), (69, 8.5), guard="/compress", offset=(0, 0.8))

    # 6. Memory & Stream Delivery Layer
    # Both paths converge to Route finally: del image_bytes + gc.collect()
    draw_decision_node(ax, 93, 7.1, 4, 2.4, "Merge")
    draw_uml_arrow(ax, (83, 8.5), (91, 8.5), guard="Payload")
    draw_uml_arrow(ax, (45, 7.1), (91, 7.1), rad=0.2, guard="JSON Result", offset=(0, -1.0))

    draw_action_state(ax, 88.5, 12, 9.5, 3.4,
                      "Route finally:\n• del image_bytes\n• if size > 5 MB:\n  gc.collect()",
                      subtitle="«runtime» GC Reclamation", fontsize=7)
    draw_uml_arrow(ax, (93, 8.3), (93, 12))

    # Deliver to Client
    draw_action_state(ax, 2.5, 7.1, 13, 2.8,
                      "Client Receives Payload:\n• Stream: Save image attachment\n• JSON: Render size estimate badge",
                      subtitle="«consume» Client Completion", fontsize=7.5)
    draw_uml_arrow(ax, (93, 15.4), (9, 15.4), rad=-0.15, guard="HTTP 200 Stream / JSON", offset=(0, 1.0), color=ARROW_DATA)
    draw_uml_arrow(ax, (9, 15.4), (9, 9.9))

    # Activity Final Node
    draw_final_node(ax, 9, 4.5)
    draw_uml_arrow(ax, (9, 7.1), (9, 4.5 + 0.014))
    ax.text(9, 3.4, "Execution Complete\n(Zero Disk Persistence)", ha='center', va='top', fontsize=7.5, fontweight='bold', color="#1E293B")

    # Legend / UML Component Guide at bottom
    legend_box = patches.Rectangle((20, 2.2), 65, 2.2, facecolor="#F1F5F9", edgecolor="#CBD5E1", lw=1, zorder=2)
    ax.add_patch(legend_box)
    ax.text(52.5, 3.3,
            "UML 2.5 Legend:  ● Initial Node  |  ( ) Action State  |  ◇ Decision / Merge Node  |  [ ] Object Node  |  ◎ Activity Final Node  |  --> Control Flow  |  --. Object Flow",
            ha='center', va='center', fontsize=7.8, fontweight='semibold', color="#334155")

    plt.tight_layout()
    plt.savefig('docs/uml_activity_flow.png', dpi=300, facecolor=BG_CANVAS)
    plt.savefig('docs/uml_activity_flow.svg', format='svg', facecolor=BG_CANVAS, bbox_inches='tight')
    plt.close()
    print("Saved docs/uml_activity_flow.png and docs/uml_activity_flow.svg")


# ==============================================================================
# 2. UML SEQUENCE DIAGRAM
# ==============================================================================
def generate_uml_sequence_diagram():
    fig, ax = plt.subplots(figsize=(22, 18), dpi=300)
    ax.set_xlim(0, 100)
    ax.set_ylim(0, 100)
    ax.axis('off')
    fig.patch.set_facecolor(BG_CANVAS)

    # Title
    ax.text(50, 98.8, "xBitCompressor - UML 2.5 Sequence Diagram: Component Interaction Flow",
            ha='center', va='top', fontsize=16, fontweight='bold', color="#0F172A")
    ax.text(50, 97.6, "Chronological message interactions between Client, Flask Server, Route, Middleware, Controller, Service, PyVips, and GC",
            ha='center', va='top', fontsize=9.5, fontstyle='italic', color="#475569")

    # Participants (Lifelines)
    participants = [
        {"name": ":Client", "sub": "Frontend / Actor", "x": 6},
        {"name": "server:Flask", "sub": "app.py", "x": 19},
        {"name": "route:CompressRoute", "sub": "compress_route.py", "x": 32},
        {"name": "handler:ExceptionHandler", "sub": "exception_handler.py", "x": 46},
        {"name": "ctrl:CompressController", "sub": "compress_controller.py", "x": 60},
        {"name": "svc:ImageService", "sub": "CustomSize / Service", "x": 74},
        {"name": "engine:PyVips", "sub": "libvips C Engine", "x": 86},
        {"name": "runtime:GC", "sub": "Garbage Collector", "x": 95},
    ]

    top_y = 95.0
    bot_y = 4.0

    for p in participants:
        # Participant Box
        box = patches.Rectangle((p["x"] - 5, top_y - 2.5), 10, 2.5,
                                facecolor="#1E293B", edgecolor="#0F172A", lw=1.2, zorder=5)
        ax.add_patch(box)
        ax.text(p["x"], top_y - 0.9, p["name"], ha='center', va='center', fontsize=8, fontweight='bold', color="#FFFFFF", zorder=6)
        ax.text(p["x"], top_y - 1.9, p["sub"], ha='center', va='center', fontsize=6.8, color="#94A3B8", zorder=6)

        # Lifeline dashed vertical line
        ax.plot([p["x"], p["x"]], [top_y - 2.5, bot_y], color="#94A3B8", linestyle="--", lw=1.2, zorder=1)

        # Bottom participant box
        bbox = patches.Rectangle((p["x"] - 5, bot_y - 2.0), 10, 2.0,
                                 facecolor="#1E293B", edgecolor="#0F172A", lw=1.2, zorder=5)
        ax.add_patch(bbox)
        ax.text(p["x"], bot_y - 1.0, p["name"], ha='center', va='center', fontsize=8, fontweight='bold', color="#FFFFFF", zorder=6)

    def draw_msg(y, p_from, p_to, text, return_msg=False, error=False, self_call=False):
        x1 = participants[p_from]["x"]
        x2 = participants[p_to]["x"]
        color = "#DC2626" if error else ("#059669" if return_msg else "#1E293B")
        style = "->"
        linestyle = "--" if return_msg else "-"
        
        if self_call:
            ax.plot([x1, x1 + 3, x1 + 3, x1], [y, y, y - 1.5, y - 1.5], color=color, lw=1.3, zorder=3)
            ax.annotate("", xy=(x1, y - 1.5), xytext=(x1 + 0.8, y - 1.5),
                        arrowprops=dict(arrowstyle="->", color=color, lw=1.3), zorder=4)
            ax.text(x1 + 3.3, y - 0.75, text, ha='left', va='center', fontsize=7.5, color=color, fontweight='semibold', zorder=5)
            return

        ax.annotate("", xy=(x2, y), xytext=(x1, y),
                    arrowprops=dict(arrowstyle=style, color=color, lw=1.3, linestyle=linestyle, shrinkA=2, shrinkB=2),
                    zorder=3)
        mid_x = (x1 + x2) / 2
        ax.text(mid_x, y + 0.6, text, ha='center', va='bottom', fontsize=7.5, color=color, fontweight='semibold', zorder=5,
                bbox=dict(boxstyle="round,pad=0.15", facecolor="#FFFFFF", edgecolor="#CBD5E1", lw=0.6, alpha=0.9))

    def draw_fragment(y_top, y_bot, label, title="alt"):
        w = 97
        box = patches.Rectangle((2, y_bot), w, y_top - y_bot,
                                facecolor="#F8FAFC", edgecolor="#64748B", lw=1, linestyle="--", alpha=0.6, zorder=2)
        ax.add_patch(box)
        # Tab
        tab = patches.Polygon([[2, y_top], [8, y_top], [10, y_top - 1.8], [2, y_top - 1.8]],
                              closed=True, facecolor="#E2E8F0", edgecolor="#64748B", lw=1, zorder=3)
        ax.add_patch(tab)
        ax.text(5, y_top - 0.9, title, ha='center', va='center', fontsize=7.5, fontweight='bold', color="#0F172A", zorder=4)
        ax.text(11, y_top - 0.9, f"[{label}]", ha='left', va='center', fontsize=7.2, fontstyle='italic', color="#475569", zorder=4)

    # 1. Ingestion
    draw_msg(90.0, 0, 1, "1: POST /api/v1/compress (image bytes, ?r=0.8 OR ?s=500000)")
    draw_msg(87.5, 1, 1, "2: Check MAX_CONTENT_LENGTH <= 1 GB", self_call=True)

    # alt fragment: file > 1GB
    draw_fragment(85.5, 82.0, "Payload > 1 GB", "opt")
    draw_msg(83.5, 1, 0, "413 RequestEntityTooLarge ('File exceeds 1 GB')", return_msg=True, error=True)

    # Normal routing
    draw_msg(80.5, 1, 2, "3: Dispatch to compress_image() [compress_route]")
    draw_msg(78.5, 2, 2, "4: payload_image.read() -> image_bytes", self_call=True)

    # Validation
    draw_msg(76.0, 2, 3, "5: handle_invalid_image(image_bytes)")
    draw_msg(74.0, 3, 3, "6: Inspect magic bytes: PNG, JPEG, WEBP", self_call=True)
    draw_msg(72.0, 3, 2, "7: return (True, 'jpeg')", return_msg=True)

    # alt: invalid MIME
    draw_fragment(70.5, 67.0, "Invalid signature or corrupted", "opt")
    draw_msg(68.5, 2, 0, "400 Bad Request ('MIME not supported / corrupted')", return_msg=True, error=True)

    # Param check
    draw_msg(65.0, 2, 2, "8: _validate_compression_params() (r in [0,1], s > 0, r XOR s)", self_call=True)

    # Controller dispatch
    draw_msg(62.5, 2, 4, "9: forward(image, ratio, desired_size, filetype, allow_resize)")

    # Service Instantiation
    draw_fragment(60.5, 50.5, "desired_size is provided -> CustomSize | else ImageService", "alt")
    draw_msg(58.5, 4, 5, "10a: CustomSize(image, filetype, target_size, allow_resize)")
    draw_msg(56.5, 4, 5, "10b: ImageService(image, filetype, ratio)")
    draw_msg(54.0, 4, 5, "11: invoke image_service.compress")

    # Engine transformation
    draw_msg(51.5, 5, 6, "12: new_from_buffer(sequential).autorot()")
    draw_msg(49.0, 5, 6, "13: _remove_metadata() (purge exif, xmp, iptc, comments)")
    draw_msg(46.5, 5, 6, "14: if JPEG & hasalpha() -> flatten(white background)")

    # Target size search loop
    draw_fragment(44.5, 36.5, "CustomSize: Binary search Q in [15..95] / [1..95] (6-8 iters)", "loop")
    draw_msg(42.5, 5, 6, "15: _encode_trial(working_image, mid_q)")
    draw_msg(40.5, 6, 5, "16: return trial_buf bytes", return_msg=True)
    draw_msg(38.5, 5, 5, "17: Evaluate size vs target_size (within 5% tolerance)", self_call=True)

    # Codec serialization
    draw_msg(34.5, 5, 6, "18: Final save_buffer (trellis_quant, deringing, palette, etc.)")
    draw_msg(32.5, 6, 5, "19: return final compressed bytes", return_msg=True)

    # Cleanup in service
    draw_msg(30.0, 4, 5, "20: finally: image_service.cleanup() (close & nullify)", return_msg=False)
    draw_msg(28.0, 5, 4, "21: return compressed bytes", return_msg=True)

    # Controller response building
    draw_msg(25.5, 4, 4, "22: fake.uuid4() -> generate download filename", self_call=True)
    draw_msg(23.0, 4, 2, "23: Response(data, mimetype=image/*, Content-Disposition: attachment)", return_msg=True)

    # Garbage Collection
    draw_msg(20.5, 2, 7, "24: if len(image_bytes) > 5MB: del image_bytes -> gc.collect()")
    draw_msg(18.0, 7, 2, "25: Memory reclaimed", return_msg=True)

    # Stream delivered to client
    draw_msg(15.5, 2, 0, "26: HTTP 200 Binary Stream (Content-Disposition: attachment; filename={uuid}.jpg)", return_msg=True)

    # Client receives
    draw_msg(13.0, 0, 0, "27: Browser triggers file download / estimate render", self_call=True)

    plt.tight_layout()
    plt.savefig('docs/uml_sequence_diagram.png', dpi=300, facecolor=BG_CANVAS)
    plt.savefig('docs/uml_sequence_diagram.svg', format='svg', facecolor=BG_CANVAS, bbox_inches='tight')
    plt.close()
    print("Saved docs/uml_sequence_diagram.png and docs/uml_sequence_diagram.svg")


if __name__ == '__main__':
    generate_uml_activity_diagram()
    generate_uml_sequence_diagram()
    print("All UML diagrams generated successfully inside docs/ folder!")
