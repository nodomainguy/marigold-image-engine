"""
Generate DFD Level 1 for xBitCompressor matching the user's referenced style with precision:
- Left Column: Client (Yellow Rectangle: #FFF2CC, #D6B656)
- Right Column: CORE (Pink Rectangle: #F8CECC, #B85450)
- Center: 6 Level 1 Processes (Green Circles: #D5E8D4, #82B366)
- Bottom: Data Stores [D2] & [D3] (Blue Cards: #DAE8FC, #6C8EBF)
- Strict Orthogonal & Margin Separation: Zero Overlap, Perfect Padding, Clear Channels
"""

import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches

def generate_dfd_level_1():
    # Ultra-high-res 24 x 14.5 inches @ 300 DPI = 7200 x 4350 pixels
    fig, ax = plt.subplots(figsize=(24, 14.5), dpi=300)
    
    ax.set_xlim(0, 2400)
    ax.set_ylim(0, 1450)
    ax.set_aspect('equal')
    ax.axis('off')
    
    BG_CANVAS = "#FFFFFF"
    fig.patch.set_facecolor(BG_CANVAS)
    ax.set_facecolor(BG_CANVAS)
    
    # Palette matching user reference
    YELLOW_BG = "#FFF2CC"
    YELLOW_BORDER = "#D6B656"
    
    GREEN_BG = "#D5E8D4"
    GREEN_BORDER = "#82B366"
    
    PINK_BG = "#F8CECC"
    PINK_BORDER = "#B85450"
    
    BLUE_BG = "#DAE8FC"
    BLUE_BORDER = "#6C8EBF"
    
    ARROW_COLOR = "#0F172A"
    ERROR_COLOR = "#DC2626"
    SUCCESS_COLOR = "#059669"
    CLEANUP_COLOR = "#7C3AED"
    
    # -------------------------------------------------------------------------
    # Header: Title & Subtitle
    # -------------------------------------------------------------------------
    ax.text(1200, 1390, "xBitCompressor — Data Flow Diagram (DFD Level 1: System Decomposition)", 
            ha='center', va='center', fontsize=21, fontweight='bold', color="#0F172A")
    ax.text(1200, 1352, "Stateless In-Memory Microservice Architecture • Zero Disk Transient Execution • Strict 1 GB Boundary Guard", 
            ha='center', va='center', fontsize=12, fontstyle='italic', color="#475569")

    # -------------------------------------------------------------------------
    # Drawing Helpers
    # -------------------------------------------------------------------------
    def draw_entity(x, y, w, h, title, bullets, bg=YELLOW_BG, border=YELLOW_BORDER, title_color="#0F172A"):
        box = patches.Rectangle((x, y), w, h, facecolor=bg, edgecolor=border, linewidth=2.4, zorder=3)
        ax.add_patch(box)
        # Title
        ax.text(x + w/2, y + h - 28, title, ha='center', va='top', fontsize=13.5, fontweight='bold', color=title_color, zorder=4)
        # Separator line
        ax.plot([x + 18, x + w - 18], [y + h - 48, y + h - 48], color=border, lw=1.5, zorder=4)
        # Bullets
        lines = bullets.strip().split('\n')
        line_y = y + h - 74
        for line in lines:
            ax.text(x + 20, line_y, line, ha='left', va='top', fontsize=9.8, color="#0F172A", zorder=4)
            line_y -= 25

    def draw_process(cx, cy, radius, proc_id, title_lines, bg=GREEN_BG, border=GREEN_BORDER):
        circle = patches.Circle((cx, cy), radius, facecolor=bg, edgecolor=border, linewidth=2.5, zorder=4)
        ax.add_patch(circle)
        # Process ID
        ax.text(cx, cy + 30, proc_id, ha='center', va='center', fontsize=12.5, fontweight='bold', color="#166534", zorder=5)
        # Divider inside circle
        ax.plot([cx - 45, cx + 45], [cy + 15, cy + 15], color=border, lw=1.2, zorder=5)
        # Title text
        full_title = "\n".join(title_lines)
        ax.text(cx, cy - 18, full_title, ha='center', va='center', fontsize=10, fontweight='bold', color="#0F172A", zorder=5, multialignment='center')

    def draw_store(x, y, w, h, store_id, title, details, bg=BLUE_BG, border=BLUE_BORDER):
        box = patches.Rectangle((x, y), w, h, facecolor=bg, edgecolor=border, linewidth=2.0, zorder=3)
        ax.add_patch(box)
        ax.text(x + 20, y + h - 24, f"[{store_id}] {title}", ha='left', va='top', fontsize=11.5, fontweight='bold', color="#1E3A8A", zorder=4)
        ax.plot([x + 20, x + w - 20], [y + h - 42, y + h - 42], color=border, lw=1.3, zorder=4)
        lines = details.strip().split('\n')
        line_y = y + h - 62
        for line in lines:
            ax.text(x + 22, line_y, line, ha='left', va='top', fontsize=9.2, color="#0F172A", zorder=4)
            line_y -= 21

    def draw_arrow(start, end, color=ARROW_COLOR, lw=2.2, style="->", rad=0.0):
        connectionstyle = f"arc3,rad={rad}" if rad != 0.0 else "arc3"
        ax.annotate("", xy=end, xytext=start,
                    arrowprops=dict(arrowstyle=style, color=color, lw=lw,
                                    connectionstyle=connectionstyle, shrinkA=2, shrinkB=2),
                    zorder=2)

    def draw_badge(x, y, label, color=ARROW_COLOR, border="#CBD5E1", bg="#FFFFFF", fs=9.2, pad=0.35, fw='bold'):
        ax.text(x, y, label, ha='center', va='center', fontsize=fs, color=color, fontweight=fw, zorder=6,
                bbox=dict(boxstyle=f"round,pad={pad}", facecolor=bg, edgecolor=border, lw=1.2, alpha=0.98))

    # =========================================================================
    # 1. GEOMETRY SPECIFICATION
    # =========================================================================
    R = 82
    
    # Process Coordinates:
    # Row 1 (Ingestion & Validation, Y = 950)
    P1 = (680, 950)
    P2 = (1200, 950)
    P3 = (1720, 950)
    
    # Row 2 (Execution, Engine & Delivery, Y = 630)
    P6 = (680, 630)
    P4 = (1200, 630)
    P5 = (1720, 630)

    # =========================================================================
    # 2. EXTERNAL ENTITY: CLIENT (LEFT COLUMN)
    # Matches user reference: Yellow rectangle with exact attributes
    # =========================================================================
    draw_entity(
        x=70, y=490, w=330, h=640,
        title="Client",
        bullets=(
            "- Web Browser (React UI)\n"
            "- Priority Queue Batch Dispatcher\n"
            "- Shortest Job First (Size, 45%)\n"
            "- Codec Speed (JPG > WEBP > PNG)\n"
            "- User Focus Boost (-1000 Score)\n"
            "- Uploads: PNG, JPEG, WEBP\n"
            "- Configures: Ratio (r) [0 - 1]\n"
            "- Configures: Target Size (s) in bytes\n"
            "- Parameter: allow_resize (true/false)\n"
            "- Targets: /compress OR /estimate\n"
            "- Ingests: Content-Disposition attachment\n"
            "- Receives: HTTP 200 / 400 / 413 / 500"
        ),
        bg=YELLOW_BG, border=YELLOW_BORDER
    )

    # =========================================================================
    # 3. CORE SUBSYSTEM: IN-MEMORY PIPELINES & BUFFER (RIGHT COLUMN)
    # Matches user reference: Pink rectangle with exact attributes
    # =========================================================================
    draw_entity(
        x=2000, y=490, w=330, h=640,
        title="CORE",
        bullets=(
            "- In-memory sequential streaming\n"
            "- Dual Mode: Ratio & Custom Size\n"
            "- Parallel pyvips pipelines\n"
            "- Zero Disk Transient Execution\n"
            "- pyvips.cache_set_max(0) cache flush\n"
            "- Ephemeral RAM Buffer Pool [D1]\n"
            "- Memoryview sequential buffer reads\n"
            "- EXIF orientation bake (autorot)\n"
            "- Metadata scrubbing dictionary\n"
            "- Binary search Q & scale budgeting\n"
            "- Alpha channel flattening on white matte\n"
            "- Immediate gc.collect() if > 5 MB"
        ),
        bg=PINK_BG, border=PINK_BORDER, title_color="#991B1B"
    )

    # =========================================================================
    # 4. LEVEL 1 PROCESSES (GREEN CIRCLES)
    # =========================================================================
    draw_process(P1[0], P1[1], R, "1.0", ["Payload Ingestion", "& Size Guard"])
    draw_process(P2[0], P2[1], R, "2.0", ["Magic Byte &", "MIME Validation"])
    draw_process(P3[0], P3[1], R, "3.0", ["Parameter Policy", "& Bounds Check"])
    draw_process(P4[0], P4[1], R, "4.0", ["Controller & Mode", "Dispatcher"])
    draw_process(P5[0], P5[1], R, "5.0", ["PyVips In-Memory", "Compression Engine"])
    draw_process(P6[0], P6[1], R, "6.0", ["Memory Cleanup", "& Response Streamer"])

    # =========================================================================
    # 5. DATA STORES (ROW 3: Y = 170..390)
    # Repositioned to Columns 2 & 3 so Column 1 has 100% clear vertical channel!
    # =========================================================================
    draw_store(
        x=950, y=170, w=480, h=220,
        store_id="D2", title="Codec Optimization Heuristics",
        details=(
            "• Target Bits-Per-Pixel (BPP) Heuristics:\n"
            "    - JPEG: 0.80 bpp  |  WebP: 0.65 bpp  |  PNG: 1.80 bpp\n"
            "• Pixel Budget Formula: target_pixels = (target_size * 8) / BPP\n"
            "• Dimension Scaling: scale = min(1.0, sqrt(target_px / orig_px))\n"
            "• Binary Search Quality Bounds: Q in [15, 95] (resize) or [1, 95] (locked)\n"
            "• Iteration Bounds: 6 passes (normal) / 8 passes (resize=False, tolerance=5%)"
        )
    )

    draw_store(
        x=1470, y=170, w=480, h=220,
        store_id="D3", title="Metadata Scrubbing Rules",
        details=(
            "• Regex Garbage Pattern Dictionary (image_garbage_metadata):\n"
            "    - Containers: ^exif-.*, ^xmp-.*, ^iptc-.*\n"
            "    - Previews & Thumbs: ^jpeg-thumbnail-.*, ^thumbnail-.*\n"
            "    - Descriptions & Comments: .*(?:comment|description|caption).*\n"
            "    - Software & History: .*(?:software|processing-history|history).*\n"
            "• target_image.remove(field) removes bloat while preserving ICC profiles"
        )
    )

    # =========================================================================
    # 6. DATA FLOW ARROWS & LABELS (STRICT COLLISION-FREE CLEARANCE)
    # =========================================================================

    # -------------------------------------------------------------------------
    # Forward Flow 1: Client -> Process 1.0 (Horizontal)
    # -------------------------------------------------------------------------
    draw_arrow((400, 950), (P1[0] - R, 950), color=ARROW_COLOR, lw=2.4)
    draw_badge(495, 985, "Multipart POST: Image bytes\n+ Mode Params (?r, ?s, resize)", color=ARROW_COLOR)

    # -------------------------------------------------------------------------
    # Forward Flow 2: Process 1.0 -> Process 2.0 (Horizontal)
    # -------------------------------------------------------------------------
    draw_arrow((P1[0] + R, 950), (P2[0] - R, 950), color=ARROW_COLOR, lw=2.4)
    draw_badge(940, 985, "Raw Ingested Image Bytes\n(image_bytes = file.read())", color=ARROW_COLOR)

    # -------------------------------------------------------------------------
    # Forward Flow 3: Process 2.0 -> Process 3.0 (Horizontal)
    # -------------------------------------------------------------------------
    draw_arrow((P2[0] + R, 950), (P3[0] - R, 950), color=ARROW_COLOR, lw=2.4)
    draw_badge(1460, 985, "Verified Stream + MIME Type\n(jpeg / png / webp)", color=ARROW_COLOR)

    # -------------------------------------------------------------------------
    # Forward Flow 4: Process 3.0 -> Process 4.0 (Orthogonal Stepped Route)
    # Routes from P3 bottom (1720, 868) -> down to Y=790 -> left to X=1200 -> down into P4 (1200, 712)
    # -------------------------------------------------------------------------
    ax.plot([P3[0], P3[0]], [P3[1] - R, 790], color=ARROW_COLOR, lw=2.2, zorder=2)
    ax.plot([P3[0], P4[0]], [790, 790], color=ARROW_COLOR, lw=2.2, zorder=2)
    draw_arrow((P4[0], 790), (P4[0], P4[1] + R), color=ARROW_COLOR, lw=2.2)
    draw_badge(1460, 790, "Validated Parameters (r XOR s)\n+ allow_resize + filetype", color=ARROW_COLOR)

    # -------------------------------------------------------------------------
    # Forward Flow 5: Process 4.0 -> Process 5.0 (Horizontal: Dispatch Pipeline)
    # -------------------------------------------------------------------------
    # Upper track: Y = 655 from P4 to P5
    draw_arrow((P4[0] + R, 655), (P5[0] - R, 655), color=ARROW_COLOR, lw=2.4)
    draw_badge(1460, 685, "Dispatch Pipeline Execution\nRatio: ImageService | Target: CustomSize", color=ARROW_COLOR)

    # -------------------------------------------------------------------------
    # Return Flow 6: Process 5.0 -> Process 4.0 (Horizontal: Yield Output)
    # -------------------------------------------------------------------------
    # Lower track: Y = 605 from P5 to P4
    draw_arrow((P5[0] - R, 605), (P4[0] + R, 605), color="#0369A1", lw=2.2)
    draw_badge(1460, 575, "Yield Compressed Bytes\n+ Computed Q & Scale Stats", color="#0369A1", border="#93C5FD")

    # -------------------------------------------------------------------------
    # Forward Flow 7: Process 5.0 -> CORE (Horizontal Right into Pink Box)
    # Matches user reference: "binary attachment stream"
    # -------------------------------------------------------------------------
    draw_arrow((P5[0] + R, 630), (2000, 630), color=PINK_BORDER, lw=2.4)
    draw_badge(1890, 665, "binary attachment stream\n(Zero Disk RAM IO)", color="#991B1B", border=PINK_BORDER)

    # Return Flow from CORE -> Process 5.0
    draw_arrow((2000, 595), (P5[0] + R, 595), color=PINK_BORDER, lw=2.0)
    draw_badge(1890, 565, "Sequential Buffer Stream\n(vips.Image.new_from_buffer)", color="#991B1B", border=PINK_BORDER, fs=8.5)

    # -------------------------------------------------------------------------
    # Forward Flow 8: Process 4.0 -> Process 6.0 (Horizontal Left: Encoded Stream)
    # -------------------------------------------------------------------------
    draw_arrow((P4[0] - R, 630), (P6[0] + R, 630), color=ARROW_COLOR, lw=2.4)
    draw_badge(940, 665, "Forward Encoded Binary\n+ UUID File Attachment Header", color=ARROW_COLOR)

    # -------------------------------------------------------------------------
    # Terminal Delivery Flow 9: Process 6.0 -> Client (Direct Output Stream)
    # Matches user reference: "JSON Response: Processed binary or HTTP 400/413/500"
    # -------------------------------------------------------------------------
    draw_arrow((P6[0] - R, 630), (400, 630), color=SUCCESS_COLOR, lw=2.6)
    draw_badge(495, 665, "JSON Response: Processed binary or\nHTTP 400/413/500 Stream Response", color=SUCCESS_COLOR, border=SUCCESS_COLOR)

    # -------------------------------------------------------------------------
    # Flow 10: Process 6.0 -> CORE (Buffer Cleanup & Dereference)
    # Completely clear channel! Runs down from P6 along open space, then right to CORE!
    # -------------------------------------------------------------------------
    ax.plot([P6[0], P6[0]], [P6[1] - R, 120], color=CLEANUP_COLOR, lw=2.0, zorder=2)
    ax.plot([P6[0], 2165], [120, 120], color=CLEANUP_COLOR, lw=2.0, zorder=2)
    draw_arrow((2165, 120), (2165, 490), color=CLEANUP_COLOR, lw=2.0)
    draw_badge(1420, 120, "image_service.cleanup() • Close Underlying Buffers • gc.collect() if Payload > 5 MB", 
               color="#6D28D9", border="#C4B5FD", fs=9.2)

    # -------------------------------------------------------------------------
    # Flow 11: Data Stores [D2] & [D3] -> Process 5.0
    # -------------------------------------------------------------------------
    # D2 -> Process 5.0: Clean upward route into P5
    draw_arrow((1190, 390), (P5[0] - 50, P5[1] - R), color=BLUE_BORDER, lw=2.0)
    draw_badge(1340, 485, "Read Codec BPP Rules\n& Q Search Bounds", color="#1E3A8A", border=BLUE_BORDER)

    # D3 -> Process 5.0: Direct vertical connection into Process 5.0
    draw_arrow((1710, 390), (P5[0] + 10, P5[1] - R), color=BLUE_BORDER, lw=2.0)
    draw_badge(1750, 485, "Read Regex Scrub Dictionary\n(^exif-.*, ^xmp-.*, ^iptc-.*)", color="#1E3A8A", border=BLUE_BORDER)

    # -------------------------------------------------------------------------
    # 7. DEDICATED ERROR BUS (TOP CORRIDOR: Y = 1140..1220)
    # -------------------------------------------------------------------------
    # Error trunk bus line running at Y = 1170 from X = 1720 down to X = 400
    ax.plot([400, 1720], [1170, 1170], color=ERROR_COLOR, lw=2.2, zorder=2)
    # Arrow into Client
    draw_arrow((420, 1170), (400, 1170), color=ERROR_COLOR, lw=2.2)

    # Feeders into Error Bus:
    # Feeder 1: From P1 (680, 1032) -> (680, 1170)
    ax.plot([P1[0], P1[0]], [P1[1] + R, 1170], color=ERROR_COLOR, lw=2.0, zorder=2)
    draw_badge(P1[0], 1105, "HTTP 413: Payload > 1GB\n(RequestEntityTooLarge)", color=ERROR_COLOR, border=ERROR_COLOR, fs=8.8)

    # Feeder 2: From P2 (1200, 1032) -> (1200, 1170)
    ax.plot([P2[0], P2[0]], [P2[1] + R, 1170], color=ERROR_COLOR, lw=2.0, zorder=2)
    draw_badge(P2[0], 1105, "HTTP 400: Corrupt Magic Bytes\nUnsupported MIME Signature", color=ERROR_COLOR, border=ERROR_COLOR, fs=8.8)

    # Feeder 3: From P3 (1720, 1032) -> (1720, 1170)
    ax.plot([P3[0], P3[0]], [P3[1] + R, 1170], color=ERROR_COLOR, lw=2.0, zorder=2)
    draw_badge(P3[0], 1105, "HTTP 400: Param Conflict\n(r XOR s Mutual Exclusivity)", color=ERROR_COLOR, border=ERROR_COLOR, fs=8.8)

    # Master Error Banner
    draw_badge(1060, 1205, "Consolidated Error Return Channel: Traps HTTP 400, 413, and 500 Responses and Returns to Client", 
               color=ERROR_COLOR, border=ERROR_COLOR, fs=9.5)

    # =========================================================================
    # 8. LEGEND BAR (BOTTOM: Y = 35..90) - EQUAL REFINED MARGINS
    # =========================================================================
    legend_box = patches.Rectangle((70, 35), 2260, 55, facecolor="#F8FAFC", edgecolor="#CBD5E1", linewidth=1.4, zorder=3)
    ax.add_patch(legend_box)

    # Legend 1: Yellow Entity
    b1 = patches.Rectangle((95, 50), 24, 20, facecolor=YELLOW_BG, edgecolor=YELLOW_BORDER, lw=1.6, zorder=4)
    ax.add_patch(b1)
    ax.text(128, 60, "External Entity (Client)", va='center', fontsize=9.2, fontweight='bold', color="#0F172A", zorder=4)

    # Legend 2: Green Process
    c1 = patches.Circle((390, 60), 10, facecolor=GREEN_BG, edgecolor=GREEN_BORDER, lw=1.6, zorder=4)
    ax.add_patch(c1)
    ax.text(408, 60, "DFD Level 1 Process", va='center', fontsize=9.2, fontweight='bold', color="#0F172A", zorder=4)

    # Legend 3: Pink CORE Box
    b2 = patches.Rectangle((670, 50), 24, 20, facecolor=PINK_BG, edgecolor=PINK_BORDER, lw=1.6, zorder=4)
    ax.add_patch(b2)
    ax.text(703, 60, "CORE RAM Buffer [D1]", va='center', fontsize=9.2, fontweight='bold', color="#0F172A", zorder=4)

    # Legend 4: Blue Data Store
    b3 = patches.Rectangle((990, 50), 24, 20, facecolor=BLUE_BG, edgecolor=BLUE_BORDER, lw=1.6, zorder=4)
    ax.add_patch(b3)
    ax.text(1023, 60, "Rules & Heuristic Store [D2, D3]", va='center', fontsize=9.2, fontweight='bold', color="#0F172A", zorder=4)

    # Legend 5: Success Flow
    ax.annotate("", xy=(1450, 60), xytext=(1400, 60), arrowprops=dict(arrowstyle="->", color=SUCCESS_COLOR, lw=2.2), zorder=4)
    ax.text(1460, 60, "Output Stream (200 OK)", va='center', fontsize=9.2, fontweight='bold', color=SUCCESS_COLOR, zorder=4)

    # Legend 6: Error Flow
    ax.annotate("", xy=(1770, 60), xytext=(1720, 60), arrowprops=dict(arrowstyle="->", color=ERROR_COLOR, lw=2.2), zorder=4)
    ax.text(1780, 60, "Error Return Flow", va='center', fontsize=9.2, fontweight='bold', color=ERROR_COLOR, zorder=4)

    # Legend 7: Memory Cleanup
    ax.annotate("", xy=(2070, 60), xytext=(2020, 60), arrowprops=dict(arrowstyle="->", color=CLEANUP_COLOR, lw=2.0), zorder=4)
    ax.text(2080, 60, "Memory Cleanup Flow", va='center', fontsize=9.2, fontweight='bold', color=CLEANUP_COLOR, zorder=4)

    # =========================================================================
    # Save Artifacts
    # =========================================================================
    os.makedirs('docs', exist_ok=True)
    plt.tight_layout()
    plt.savefig('docs/dfd_level_1.png', dpi=300, facecolor=BG_CANVAS)
    plt.savefig('docs/dfd_level_1.svg', format='svg', facecolor=BG_CANVAS, bbox_inches='tight')
    plt.close()
    print("SUCCESS: Generated docs/dfd_level_1.png and docs/dfd_level_1.svg with reference style, proper margins, and zero overlap!")

if __name__ == '__main__':
    generate_dfd_level_1()
