import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas
from active_files_pdf_data import NAV_MATRIX_ROWS, ACTIVE_FILES, PURGED_DATA_ROWS, SIGNOFF_DATA_ROWS

class NumberedCanvas(canvas.Canvas):
    """
    Two-pass canvas to calculate total page count and draw running header/footer.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super().showPage()
        super().save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (Pages 2+)
        if self._pageNumber > 1:
            self.drawString(54, 11 * 72 - 36, "RENNTO MOBILE PLATFORM — ACTIVE FILES, NAVIGATION & CODE SPECIFICATION")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 11 * 72 - 42, 8.5 * 72 - 54, 11 * 72 - 42)

        # Footer (All pages)
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(54, 45, 8.5 * 72 - 54, 45)
        
        self.drawString(54, 32, "Confidential · Rennto Mobile Production Architecture Guide")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(8.5 * 72 - 54, 32, page_str)
        self.restoreState()


def build_active_files_pdf(output_path):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()
    
    # Color Palette matching Rennto Brand
    C_PRIMARY = colors.HexColor("#581C87")     # Deep purple
    C_SECONDARY = colors.HexColor("#7E22CE")   # Vivid purple
    C_DARK = colors.HexColor("#0F172A")        # Slate 900
    C_MUTED = colors.HexColor("#475569")       # Slate 600
    C_BG_LIGHT = colors.HexColor("#F8FAFC")    # Slate 50
    C_PURPLE_LIGHT = colors.HexColor("#FAF5FF")# Purple 50
    C_BORDER = colors.HexColor("#E2E8F0")      # Slate 200

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=C_PRIMARY,
        spaceAfter=4
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9.5,
        leading=13,
        textColor=C_MUTED,
        spaceAfter=8
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=C_PRIMARY,
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.8,
        leading=11,
        textColor=C_DARK,
        spaceAfter=4
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.2,
        leading=9,
        textColor=colors.white
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7,
        leading=9.5,
        textColor=C_DARK
    )

    table_cell_code = ParagraphStyle(
        'TableCellCode',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.5,
        leading=8.5,
        textColor=C_PRIMARY
    )

    file_card_title = ParagraphStyle(
        'FileCardTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10.5,
        textColor=C_PRIMARY
    )

    file_card_meta = ParagraphStyle(
        'FileCardMeta',
        parent=styles['Normal'],
        fontName='Courier-Bold',
        fontSize=6.8,
        leading=8.8,
        textColor=C_SECONDARY
    )

    file_card_desc = ParagraphStyle(
        'FileCardDesc',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.2,
        leading=9.8,
        textColor=C_DARK
    )

    file_card_code = ParagraphStyle(
        'FileCardCode',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=6.5,
        leading=8.3,
        textColor=colors.HexColor("#1E293B")
    )

    story = []

    # Title & Header
    story.append(Paragraph("RENNTO MOBILE PLATFORM — COMPLETE PRODUCTION AUDIT", ParagraphStyle('Tag', fontName='Helvetica-Bold', fontSize=8, textColor=C_SECONDARY, leading=10)))
    story.append(Paragraph("Active Codebase Files, Architecture & Navigation Specification", title_style))
    story.append(Paragraph("Exhaustive Guide to Every Active File: Exact Path, Functional Role, Navigation Triggers, Code Structure & Purged Scaffold Inventory", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=C_PRIMARY, spaceAfter=8))

    # Metadata Summary Box
    meta_data = [
        [
            Paragraph("<b>Project:</b> Rennto Mobile (React Native / Expo SDK 57)", table_cell_style),
            Paragraph("<b>Package / Bundle ID:</b> <code>in.rennto.app</code>", table_cell_style),
        ],
        [
            Paragraph("<b>Active Scope:</b> Splash → Onboarding Carousel → Role Selection", table_cell_style),
            Paragraph("<b>Terminal Boundary:</b> Stops at Role Selection (No dead screen navigation)", table_cell_style),
        ],
        [
            Paragraph("<b>TypeScript Health:</b> 0 Errors (<code>tsc --noEmit</code> clean exit code 0)", table_cell_style),
            Paragraph("<b>Metro Bundler:</b> 100% Resolved (935+ modules, clean asset resolution)", table_cell_style),
        ]
    ]
    meta_table = Table(meta_data, colWidths=[250, 254])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), C_PURPLE_LIGHT),
        ('BOX', (0,0), (-1,-1), 1, C_SECONDARY),
        ('INNERGRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 8))

    # SECTION 1: Master Navigation Routing Table
    story.append(Paragraph("1. Navigation Flow & Transition Specification (Where to Navigate)", h1_style))
    story.append(Paragraph(
        "Navigation is strictly managed by <code>@react-navigation/native-stack</code> via <code>RootStackParamList</code> in <code>src/navigation/navigation.types.ts</code>. "
        "The application enforces a safe, deliberate boundary: users complete onboarding and land on <b>Role Selection</b>, where selecting a role records their choice in local storage without attempting to navigate into unmounted or unbuilt screens.",
        body_style
    ))

    nav_matrix = [
        [
            Paragraph("<b>From Screen</b>", table_header_style),
            Paragraph("<b>Trigger / Event</b>", table_header_style),
            Paragraph("<b>Destination Screen</b>", table_header_style),
            Paragraph("<b>Navigation Mechanism & State Impact</b>", table_header_style)
        ]
    ]
    for row in NAV_MATRIX_ROWS:
        nav_matrix.append([
            Paragraph(f"<b>{row[0]}</b>", table_cell_style),
            Paragraph(row[1], table_cell_style),
            Paragraph(f"<b>{row[2]}</b>", table_cell_code),
            Paragraph(row[3], table_cell_style),
        ])

    nav_table = Table(nav_matrix, colWidths=[80, 105, 115, 204])
    nav_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), C_PRIMARY),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, C_BG_LIGHT]),
        ('GRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
        ('LEFTPADDING', (0,0), (-1,-1), 4),
        ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(nav_table)
    story.append(Spacer(1, 8))

    # SECTION 2: Detailed File Breakdown
    story.append(Paragraph("2. Exhaustive Active Files Directory (Exact Paths & Code Contents)", h1_style))
    story.append(Paragraph(
        "Below is every single active file running in the application. For each file, the exact absolute path on disk, its primary purpose, navigation involvement, and internal code architecture are documented.",
        body_style
    ))

    def make_file_box(file_name, layer, rel_path, abs_path, purpose, nav_role, code_summary):
        content = [
            [Paragraph(f"<b>{file_name}</b> &nbsp;&nbsp;|&nbsp;&nbsp; <font color='{C_SECONDARY.hexval()}'>{layer}</font>", file_card_title)],
            [Paragraph(f"<b>Relative:</b> {rel_path}<br/><b>Absolute:</b> <code>{abs_path}</code>", file_card_meta)],
            [Paragraph(f"<b>Purpose:</b> {purpose}", file_card_desc)],
            [Paragraph(f"<b>Navigation Role:</b> {nav_role}", file_card_desc)],
            [Paragraph(f"<b>Inside What Code Is:</b><br/>{code_summary}", file_card_code)],
        ]
        t = Table(content, colWidths=[504])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.white),
            ('BOX', (0,0), (-1,-1), 0.75, C_BORDER),
            ('LINELEFT', (0,0), (0,-1), 3, C_SECONDARY),
            ('TOPPADDING', (0,0), (-1,-1), 2.5),
            ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
            ('LEFTPADDING', (0,0), (-1,-1), 6),
            ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ]))
        return t

    for item in ACTIVE_FILES:
        box = make_file_box(item[0], item[1], item[2], item[3], item[4], item[5], item[6])
        story.append(box)
        story.append(Spacer(1, 4))

    # SECTION 3: Purged Files Inventory
    story.append(Spacer(1, 6))
    story.append(Paragraph("3. Purged Files Inventory (Cleanup Audit)", h1_style))
    story.append(Paragraph(
        "To achieve a rock-solid, crash-free architecture, all inactive, unmounted, or unmaintained files were permanently removed from the project:",
        body_style
    ))

    purged_data = [
        [Paragraph("<b>Category</b>", table_header_style), Paragraph("<b>Purged Paths & Files</b>", table_header_style), Paragraph("<b>Rationale for Removal</b>", table_header_style)]
    ]
    for row in PURGED_DATA_ROWS:
        purged_data.append([
            Paragraph(f"<b>{row[0]}</b>", table_cell_style),
            Paragraph(f"<code>{row[1]}</code>", table_cell_code),
            Paragraph(row[2], table_cell_style)
        ])

    purged_table = Table(purged_data, colWidths=[100, 240, 164])
    purged_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#DC2626")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, C_BG_LIGHT]),
        ('GRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
        ('LEFTPADDING', (0,0), (-1,-1), 4),
        ('RIGHTPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(purged_table)
    story.append(Spacer(1, 8))

    # SECTION 4: Quality & Verification Sign-Off
    story.append(Paragraph("4. Quality & Build Verification Sign-Off", h1_style))
    signoff_data = [
        [
            Paragraph("<b>Verification Check</b>", table_header_style),
            Paragraph("<b>Command / Tool</b>", table_header_style),
            Paragraph("<b>Result & Status</b>", table_header_style)
        ]
    ]
    for row in SIGNOFF_DATA_ROWS:
        signoff_data.append([
            Paragraph(row[0], table_cell_style),
            Paragraph(f"<code>{row[1]}</code>", table_cell_code),
            Paragraph(f"<font color='#16A34A'><b>{row[2].split(' — ')[0]}</b></font> — {row[2].split(' — ')[1]}", table_cell_style)
        ])

    signoff_table = Table(signoff_data, colWidths=[120, 180, 204])
    signoff_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), C_PRIMARY),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, C_BG_LIGHT]),
        ('GRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 2.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2.5),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(signoff_table)

    # Build the document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Final active files PDF generated at: {output_path}")

if __name__ == '__main__':
    out_file = sys.argv[1] if len(sys.argv) > 1 else "Rennto_Mobile_Active_Files_and_Navigation_Documentation.pdf"
    build_active_files_pdf(out_file)
