import os
import sys
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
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
        
        if self._pageNumber > 1:
            self.drawString(54, 11 * 72 - 36, "RENNTO MOBILE PLATFORM — CLEAN ARCHITECTURE & FILE DIRECTORY")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(54, 11 * 72 - 42, 8.5 * 72 - 54, 11 * 72 - 42)

        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(54, 45, 8.5 * 72 - 54, 45)
        
        self.drawString(54, 32, "Confidential · Rennto Mobile Production Engineering")
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(8.5 * 72 - 54, 32, page_str)
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=letter,
        leftMargin=54,
        rightMargin=54,
        topMargin=54,
        bottomMargin=54
    )

    styles = getSampleStyleSheet()
    
    C_PRIMARY = colors.HexColor("#581C87")
    C_SECONDARY = colors.HexColor("#7E22CE")
    C_DARK = colors.HexColor("#0F172A")
    C_MUTED = colors.HexColor("#475569")
    C_BG_LIGHT = colors.HexColor("#F8FAFC")
    C_PURPLE_LIGHT = colors.HexColor("#F5F3FF")
    C_BORDER = colors.HexColor("#E2E8F0")

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=22,
        leading=26,
        textColor=C_PRIMARY,
        spaceAfter=6
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=15,
        textColor=C_MUTED,
        spaceAfter=12
    )

    h1_style = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=17,
        textColor=C_PRIMARY,
        spaceBefore=12,
        spaceAfter=6,
        keepWithNext=True
    )

    h2_style = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=C_SECONDARY,
        spaceBefore=8,
        spaceAfter=3,
        keepWithNext=True
    )

    body_style = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=C_DARK,
        spaceAfter=5
    )

    table_header_style = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=10,
        textColor=colors.white
    )

    table_cell_style = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10,
        textColor=C_DARK
    )

    table_cell_code = ParagraphStyle(
        'TableCellCode',
        parent=styles['Normal'],
        fontName='Courier',
        fontSize=7,
        leading=9,
        textColor=C_PRIMARY
    )

    callout_style = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11.5,
        textColor=colors.HexColor("#334155")
    )

    story = []

    # Title & Metadata
    story.append(Paragraph("RENNTO MOBILE PLATFORM", ParagraphStyle('Tag', fontName='Helvetica-Bold', fontSize=8.5, textColor=C_SECONDARY, leading=10)))
    story.append(Paragraph("Clean Architecture & Active File Directory", title_style))
    story.append(Paragraph("Comprehensive Guide: Active Pipeline (Splash -> Onboarding -> Role Selection) & Cleanup Audit", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=C_PRIMARY, spaceAfter=12))

    meta_data = [
        [
            Paragraph("<b>Project:</b> Rennto Platform (Mobile App)", table_cell_style),
            Paragraph("<b>Framework:</b> React Native (Expo SDK 57 / Hermes)", table_cell_style),
        ],
        [
            Paragraph("<b>Application ID:</b> in.rennto.app", table_cell_style),
            Paragraph("<b>Active Scope:</b> Splash -> Onboarding -> Role Selection", table_cell_style),
        ],
        [
            Paragraph("<b>Clean Status:</b> Dead code & unmounted screens purged", table_cell_style),
            Paragraph("<b>Compiler Check:</b> 0 TypeScript Errors (Clean Exit Code 0)", table_cell_style)
        ]
    ]
    meta_table = Table(meta_data, colWidths=[250, 254])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), C_PURPLE_LIGHT),
        ('BOX', (0,0), (-1,-1), 1, C_SECONDARY),
        ('INNERGRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(meta_table)
    story.append(Spacer(1, 10))

    # Section 1: Lifecycle
    story.append(Paragraph("1. Active Application Pipeline & Lifecycle Flow", h1_style))
    story.append(Paragraph(
        "The Rennto Mobile app runs a streamlined, rock-solid flow up to Role Selection. All unused screens "
        "and scaffold files have been permanently purged, leaving a 100% clean, production-grade architecture.",
        body_style
    ))

    flow_steps = [
        [Paragraph("<b>Step</b>", table_header_style), Paragraph("<b>Module / Screen</b>", table_header_style), Paragraph("<b>Key Responsibilities & Guarantees</b>", table_header_style)],
        [Paragraph("<b>1. Native Boot</b>", table_cell_style), Paragraph("<code>app.json</code>", table_cell_code), Paragraph("Solid <code>#FFFFFF</code> white native background and central icon at 0ms. Prevents OS black flash.", table_cell_style)],
        [Paragraph("<b>2. JS Handoff</b>", table_cell_style), Paragraph("<code>SplashScreen.tsx</code>", table_cell_code), Paragraph("Smoothly dismisses native splash via <code>ExpoSplashScreen.hideAsync()</code> upon React mount. Evaluates session and transitions.", table_cell_style)],
        [Paragraph("<b>3. Walkthrough</b>", table_cell_style), Paragraph("<code>OnboardingCarouselScreen.tsx</code>", table_cell_code), Paragraph("3-step carousel with top-anchored 682x1024 artwork (no cropping of heads/badges), auto-slide timer (3000ms), and Skip/Next controls.", table_cell_style)],
        [Paragraph("<b>4. Boundary</b>", table_cell_style), Paragraph("<code>RoleSelectionScreen.tsx</code>", table_cell_code), Paragraph("Hero banner with ambient bubbles, Owner & Tenant cards (tapping stores selection without unmounted navigation), and <code>handleDevReset</code>.", table_cell_style)],
    ]
    flow_table = Table(flow_steps, colWidths=[75, 140, 289])
    flow_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), C_PRIMARY),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, C_BG_LIGHT]),
        ('GRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(flow_table)
    story.append(Spacer(1, 10))

    # Section 2: Complete File Directory
    story.append(Paragraph("2. Complete Directory of All Active Files (Exact Paths)", h1_style))
    file_rows = [
        [Paragraph("<b>Layer</b>", table_header_style), Paragraph("<b>File Name & Relative Path</b>", table_header_style), Paragraph("<b>Exact Absolute File Path & Functional Purpose</b>", table_header_style)],
        [
            Paragraph("<b>Native Config</b>", table_cell_style),
            Paragraph("<code>app.json</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\app.json</code><br/>Configures white splash (<code>#FFFFFF</code>), dark-content status bar, adaptive icons, and <code>expo-splash-screen</code> plugin.", table_cell_style)
        ],
        [
            Paragraph("<b>Root App</b>", table_cell_style),
            Paragraph("<code>App.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\App.tsx</code><br/>Calls <code>ExpoSplashScreen.preventAutoHideAsync()</code>. Hosts clean <code>Stack.Navigator</code> (Splash, Onboarding, RoleSelection).", table_cell_style)
        ],
        [
            Paragraph("<b>Navigation</b>", table_cell_style),
            Paragraph("<code>navigation.types.ts</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\navigation\\navigation.types.ts</code><br/>Defines strict <code>RootStackParamList</code> with ONLY Splash, Onboarding, and RoleSelection.", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Screens)</b>", table_cell_style),
            Paragraph("<code>SplashScreen.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\screens\\splash\\SplashScreen.tsx</code><br/>Animated spring logo, tagline, <code>hideAsync()</code> call, and session-driven routing.", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Screens)</b>", table_cell_style),
            Paragraph("<code>OnboardingCarouselScreen.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\screens\\onboarding\\OnboardingCarouselScreen.tsx</code><br/>Paging FlatList, auto-timer, pagination dots, Skip/Next handlers, and safe area framing.", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Screens)</b>", table_cell_style),
            Paragraph("<code>RoleSelectionScreen.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\screens\\role-selection\\RoleSelectionScreen.tsx</code><br/>Hero header, ambient bubbles, Owner & Tenant selection cards, and dev AsyncStorage reset.", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Components)</b>", table_cell_style),
            Paragraph("<code>OnboardingSlideCard.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\components\\onboarding\\OnboardingSlideCard.tsx</code><br/>Top-anchored 682x1024 artwork with <code>justifyContent: 'flex-start'</code> (zero top-cropping).", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Components)</b>", table_cell_style),
            Paragraph("<code>RoleSelectCard.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\components\\role-selection\\RoleSelectCard.tsx</code><br/>Spring-press card with gradient background, icon pill, and automated testID support.", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Common)</b>", table_cell_style),
            Paragraph("<code>RenntoLogo.tsx</code><br/><code>PaginationDots.tsx</code><br/><code>GradientCTAButton.tsx</code><br/><code>AmbientBubbles.tsx</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\components\\common\\...</code><br/>Design system components: Logo variants, animated pagination dots, gradient buttons, ambient particles.", table_cell_style)
        ],
        [
            Paragraph("<b>Presentation (Theme)</b>", table_cell_style),
            Paragraph("<code>colors.ts</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\presentation\\theme\\colors.ts</code><br/>Rennto color palette: <code>PRIMARY = '#581C87'</code>, <code>BRAND_GRADIENT</code>, text & shadow tokens.", table_cell_style)
        ],
        [
            Paragraph("<b>Domain Layer</b>", table_cell_style),
            Paragraph("<code>OnboardingStep.ts</code><br/><code>OnboardingSession.ts</code><br/><code>UserRole.ts</code><br/><code>onboardingRules.ts</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\domain\\onboarding\\...</code><br/>Pure domain models, entities, and business rules controlling launch targets and role types.", table_cell_style)
        ],
        [
            Paragraph("<b>Application Layer</b>", table_cell_style),
            Paragraph("<code>useOnboardingSession.ts</code><br/>Use Cases", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\application\\onboarding\\...</code><br/>Central hook managing session lifecycle, executing onboarding completion, role selection, and reset.", table_cell_style)
        ],
        [
            Paragraph("<b>Infrastructure</b>", table_cell_style),
            Paragraph("<code>AsyncStorageOnboardingRepository.ts</code><br/><code>assetRegistry.ts</code><br/><code>onboarding.content.json</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\infrastructure\\...</code><br/>AsyncStorage persistence, centralized asset mapping, and JSON onboarding content loader.", table_cell_style)
        ],
        [
            Paragraph("<b>API & Network</b>", table_cell_style),
            Paragraph("<code>apiClient.ts</code><br/><code>authApi.ts</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\src\\services\\api\\...</code><br/>Axios client with <code>process.env.EXPO_PUBLIC_API_URL</code> (fallback <code>http://10.0.2.2:8000/api/v1</code>).", table_cell_style)
        ],
        [
            Paragraph("<b>Automation Testing</b>", table_cell_style),
            Paragraph("<code>onboarding-flow.yaml</code><br/><code>AUTOMATION_TESTING_GUIDE.md</code>", table_cell_code),
            Paragraph("<b>Path:</b> <code>d:\\...\\rennto-mobile\\__tests__\\e2e\\...</code><br/>Maestro automated test script and master <code>testID</code> directory for Appium / Detox QA.", table_cell_style)
        ]
    ]

    file_table = Table(file_rows, colWidths=[85, 140, 279])
    file_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), C_PRIMARY),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, C_BG_LIGHT]),
        ('GRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 3.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3.5),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(file_table)
    story.append(Spacer(1, 10))

    # Section 3: Cleanup Audit
    story.append(Paragraph("3. Cleanup Audit: Unused Files Permanently Removed", h1_style))
    story.append(Paragraph(
        "All legacy scaffold files outside the active flow were permanently purged from the workspace:",
        body_style
    ))

    removed_items = [
        [Paragraph("<b>Category</b>", table_header_style), Paragraph("<b>Removed Paths</b>", table_header_style), Paragraph("<b>Status</b>", table_header_style)],
        [Paragraph("Legacy Auth & Profile Screens", table_cell_style), Paragraph("<code>src/screens/auth/LoginScreen.tsx</code><br/><code>src/screens/auth/RegisterScreen.tsx</code><br/><code>src/screens/profile/ProfileScreen.tsx</code>", table_cell_code), Paragraph("<b>Deleted</b> (Unmounted)", table_cell_style)],
        [Paragraph("Unmounted Role Workspaces", table_cell_style), Paragraph("<code>src/app/tenant-mobile/</code> (5 screens)<br/><code>src/app/owner-mobile/</code> (4 screens)", table_cell_code), Paragraph("<b>Deleted</b> (Unmounted)", table_cell_style)],
        [Paragraph("Legacy UI & Theme", table_cell_style), Paragraph("<code>src/components/UI.tsx</code><br/><code>src/theme.ts</code>", table_cell_code), Paragraph("<b>Deleted</b> (Replaced by presentation theme)", table_cell_style)],
        [Paragraph("Empty Scaffold Folders", table_cell_style), Paragraph("<code>src/config</code>, <code>src/constants</code>, <code>src/context</code>, <code>src/hooks</code>, <code>src/localization</code>, <code>src/store</code>, <code>src/types</code>, <code>src/utils</code>, <code>src/validation</code>", table_cell_code), Paragraph("<b>Deleted</b> (Contained only empty READMEs)", table_cell_style)],
    ]
    removed_table = Table(removed_items, colWidths=[110, 290, 104])
    removed_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#DC2626")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, C_BG_LIGHT]),
        ('GRID', (0,0), (-1,-1), 0.5, C_BORDER),
        ('TOPPADDING', (0,0), (-1,-1), 3.5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3.5),
        ('LEFTPADDING', (0,0), (-1,-1), 5),
        ('RIGHTPADDING', (0,0), (-1,-1), 5),
    ]))
    story.append(removed_table)
    story.append(Spacer(1, 10))

    # Summary box
    summary_box = [
        [Paragraph("<b>Production Status:</b> Codebase is 100% clean and compiles with <code>tsc --noEmit</code> (0 errors). Active directory contains only the 6 essential architectural modules (<code>application</code>, <code>domain</code>, <code>infrastructure</code>, <code>navigation</code>, <code>presentation</code>, <code>services</code>).", callout_style)]
    ]
    summary_table = Table(summary_box, colWidths=[504])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), C_PURPLE_LIGHT),
        ('BOX', (0,0), (-1,-1), 1, C_SECONDARY),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(summary_table)

    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF generated successfully at: {filename}")

if __name__ == '__main__':
    out_path = sys.argv[1] if len(sys.argv) > 1 else "Rennto_Mobile_Architecture_and_Files_Documentation.pdf"
    build_pdf(out_path)
