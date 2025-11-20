# StudyFlow Design Guidelines

## Architecture Decisions

### Authentication
**No Authentication Required**
- This is a personal, single-user study planner with local data storage
- Include a **Settings > Profile** screen with:
  - User-customizable avatar (generate 3 preset student-themed avatars: minimalist book icon, graduation cap, study desk)
  - Display name field
  - Academic preferences (study pace, notification times)

### Navigation Architecture
**Tab Navigation (5 tabs)**
- Home (house icon)
- Planner (calendar icon) 
- Add Task (plus icon, center position - core action)
- Reports (bar chart icon)
- Settings (gear icon)

Position: Add Task in center as the primary creation action

### Information Architecture
Each tab contains:
- **Home Stack**: Today's tasks view → Task completion modal → Photo upload flow
- **Planner Stack**: View mode selector → Calendar views (Daily/Weekly/Monthly/Yearly) → Date detail modal
- **Add Task Stack**: Single modal screen (presented over tabs)
- **Reports Stack**: Analytics dashboard → Subject breakdown detail
- **Settings Stack**: Settings list → Profile edit → Fixed schedule manager → Subject manager

---

## Screen Specifications

### Home Screen
**Purpose**: Display today's assigned study tasks with quick completion tracking

**Layout**:
- Header: Custom transparent header
  - Title: "Today" (left-aligned, large title style)
  - Right button: Calendar icon (jump to Planner)
  - No search bar
- Main content: Scrollable vertical list
  - Greeting card at top: "Good [morning/afternoon], [Name]" with daily summary
  - Today's task cards (rounded, pastel backgrounds by subject)
  - Each card shows: subject badge, time assigned, progress bar, "Complete" button
  - Empty state: Motivational message with illustration
  - Floating action button: "Upload Planner Photo" (camera icon, bottom-right)
- Safe area insets: 
  - Top: headerHeight + Spacing.xl
  - Bottom: tabBarHeight + Spacing.xl

**Components**: 
- Task cards (pressable, subtle shadow on floating elements only)
- Progress bars (rounded, gradient fills)
- Modal: Completion form (time_spent, amount_done, notes fields)
- Modal: Photo upload preview with OCR extraction

---

### Planner Screen
**Purpose**: Navigate between time periods and view/edit distributed study tasks

**Layout**:
- Header: Default navigation header
  - Title: Current view mode ("Daily"/"Weekly"/"Monthly"/"Yearly")
  - Left button: None
  - Right button: None
  - Below header: Segmented control for view mode switching (sticky)
- Main content: Varies by mode
  - Daily: Scrollable list of subtasks
  - Weekly: Horizontal scroll of 7 day columns with task summaries
  - Monthly: Calendar grid with colored dots for task density
  - Yearly: Heatmap grid (12 months × weeks)
- Safe area insets:
  - Top: Spacing.xl (header is not transparent)
  - Bottom: tabBarHeight + Spacing.xl

**Components**:
- Segmented control (4 segments)
- Calendar components (grid cells, day headers)
- Dot indicators (color-coded by subject)
- Date detail modal (bottom sheet, shows subtasks for selected date)

---

### Add Task Screen (Modal)
**Purpose**: Create new study task with distribution parameters

**Layout**:
- Presented as full-screen modal over tab navigator
- Header: Default modal header
  - Left button: "Cancel"
  - Title: "New Task"
  - Right button: "Add" (primary action, disabled until valid)
- Main content: Scrollable form
  - Subject picker (dropdown or tag selector)
  - Amount input (toggle between "Time" and "Quantity")
  - Date range picker (start/end)
  - Weekday selector (multi-select chips: M T W T F S S)
  - All inputs have rounded backgrounds with pastel tint
  - Form has gentle padding and logical spacing between sections
- Safe area insets:
  - Top: Spacing.xl
  - Bottom: insets.bottom + Spacing.xl

**Components**:
- Form inputs (text fields, number pickers, date pickers)
- Weekday chips (toggle selection, rounded, color change on select)
- Subject dropdown with color badges

---

### Reports Screen
**Purpose**: View study analytics and performance insights

**Layout**:
- Header: Custom transparent header
  - Title: "Reports" (left-aligned, large title)
  - Right button: Time period selector (week/month toggle)
  - No search bar
- Main content: Scrollable vertical layout
  - Summary card at top: completion rate percentage (large, circular progress)
  - Chart cards (bar chart: time per subject, donut chart: distribution)
  - Text feedback card: "Your best subject this week: [Subject]"
  - Each card has rounded corners, minimal shadow, pastel accent colors
- Safe area insets:
  - Top: headerHeight + Spacing.xl
  - Bottom: tabBarHeight + Spacing.xl

**Components**:
- Stat cards with large numbers
- Simple bar and donut charts (use expo-charts or react-native-chart-kit)
- Insight cards with icon + text

---

### Settings Screen
**Purpose**: Manage profile, schedule constraints, subjects, and preferences

**Layout**:
- Header: Default navigation header
  - Title: "Settings"
  - No buttons
- Main content: Scrollable list (grouped sections)
  - Profile section (avatar, name)
  - Fixed Schedule section (list of unavailable time ranges)
  - Subject Manager (list of subjects with color tags)
  - Notifications section (toggle switches)
  - Each section has rounded background container
- Safe area insets:
  - Top: Spacing.xl
  - Bottom: tabBarHeight + Spacing.xl

**Components**:
- Avatar selector modal (3 preset options)
- List rows (pressable, chevron indicators)
- Toggle switches
- Time range picker modals
- Subject editor modal (name, color picker)

---

## Design System

### Color Palette
**Base Colors**:
- Background: #FAFAFA (light warm gray)
- Surface: #FFFFFF
- Text Primary: #1A1A1A
- Text Secondary: #666666

**Pastel Accent Colors** (for subjects/cards):
- Pastel Blue: #B3D9FF
- Pastel Green: #C1F0C1
- Pastel Pink: #FFD6E8
- Pastel Yellow: #FFF4C1
- Pastel Purple: #E6D5FF
- Pastel Orange: #FFE4C1

**Functional Colors**:
- Primary Action: #5B9FED (soft blue)
- Success: #7BC67E (soft green)
- Warning: #F5A962 (soft orange)
- Error: #F07B7B (soft red)

### Typography
- Large Title: 34pt, Semibold (screen headers)
- Title: 20pt, Semibold (section headers, card titles)
- Body: 16pt, Regular (main content)
- Caption: 14pt, Regular (metadata, hints)
- Small: 12pt, Regular (labels, badges)

Font: System default (SF Pro for iOS, Roboto for Android)

### Spacing Scale
```
xs: 4
sm: 8
md: 12
lg: 16
xl: 24
xxl: 32
```

### Component Specifications

**Cards**:
- Border radius: 16
- Padding: Spacing.lg
- Background: Subject pastel color at 20% opacity
- NO drop shadow for standard cards
- Minimal border: 1px solid rgba(0,0,0,0.05)

**Floating Action Button**:
- Size: 56x56
- Border radius: 28 (circular)
- Background: Primary Action color
- Icon: white, 24x24
- Position: bottom-right, 16pt from edges
- **Shadow**: shadowOffset {width: 0, height: 2}, shadowOpacity: 0.10, shadowRadius: 2

**Buttons** (primary action):
- Border radius: 12
- Height: 48
- Background: Primary Action color
- Text: white, 16pt Semibold
- Press state: opacity 0.8

**Input Fields**:
- Border radius: 12
- Height: 48
- Background: #F5F5F5
- Border: 1px solid transparent
- Focus border: Primary Action color
- Padding: Spacing.md

**Progress Bars**:
- Height: 8
- Border radius: 4
- Background: #E5E5E5
- Fill: Gradient from subject color to lighter tint

### Icons
- Use Feather icons from @expo/vector-icons
- Size: 24x24 for tab bar and headers, 20x20 for inline elements
- Color: Text Primary for active, Text Secondary for inactive

### Visual Feedback
- All touchable components: opacity 0.7 on press
- Tab bar items: scale 1.05 on press, color change to Primary Action when active
- Floating buttons: subtle scale 0.95 + shadow increase on press

### Critical Assets
1. **Student Avatar Presets** (3 options):
   - Minimalist book icon with pastel background
   - Graduation cap silhouette with pastel background
   - Study desk illustration with pastel background
   - Style: Clean line art, consistent with app aesthetic
   
2. **Empty State Illustration** (Home screen when no tasks):
   - Simple illustration of person studying
   - Pastel color scheme matching app
   - Encouraging, minimal style

3. **Planner Photo Placeholder**:
   - Camera icon with dashed border
   - Indicates upload area in modals

### Accessibility
- Minimum touch target: 44x44 points
- Text contrast ratio: 4.5:1 minimum
- Labels for all interactive elements
- Support for Dynamic Type (iOS) and font scaling (Android)
- Color is not the only indicator (use icons + text for status)