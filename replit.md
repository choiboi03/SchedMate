# SchedMate - Smart Study Planner

## Overview

SchedMate is a React Native mobile application built with Expo that helps students manage and distribute study tasks across their schedule. The app uses a rule-based task distribution algorithm to automatically break down study goals into daily subtasks, considering user preferences like available study days and fixed schedules. It provides a comprehensive planning interface with daily, weekly, monthly, and yearly views, along with analytics to track study progress across different subjects.

## Recent Changes

**November 22, 2025 - Instagram Story-Style Daily Planner Sharing**
- Implemented Instagram story-style shareable daily planner images
- Created ShareableDailyView component (1080x1920px, 9:16 aspect ratio)
  - Pastel gradient background (purple → pink → yellow)
  - Displays date, total study time, and timeline visualization
  - SchedMate branding watermark at bottom
- Added share button to Planner Daily view header (circular blue button with share icon)
- Integrated react-native-view-shot for high-quality image capture
- Native sharing via expo-sharing (works with all social apps, including Instagram)
- Loading state with ActivityIndicator during image generation
- Try/finally error handling ensures UI remains responsive
- Generated images match on-screen planner data exactly

**November 22, 2025 - 3-Step Wizard Task Creation & Tutorial Feature**
- Completely refactored AddTaskScreen into 3-step wizard UX pattern
  - Step 1: Subject + task name selection
  - Step 2: Amount input with real-time time conversion preview
  - Step 3: Date range + weekday selection with accurate distribution preview
- Real-time previews show estimated total time and date-by-date allocation
- Distribution preview uses actual fixed schedules and existing tasks for accuracy
- Added comprehensive validation with clear error messages
- Progress indicator shows current step (1/3, 2/3, 3/3) with visual dots
- Previous/Next navigation buttons for easy step navigation
- Implemented interactive tutorial modal with 6 swipeable slides
- Tutorial accessible from Settings > 도움말 > 앱 사용법
- Covers complete app workflow: welcome, task creation, auto-distribution, completion tracking, analytics, and usage tips
- Tutorial state properly resets when closed for consistent user experience
- Renamed app from StudyFlow to SchedMate with new logo icon
- Completed full Korean (한국어) localization of entire user interface
- Localized all screens: Today, Planner, Add Task, Reports, Settings
- Localized navigation tabs, buttons, labels, and messages
- Localized date/time formats, greetings, and alert dialogs
- Updated default subjects to Korean names (수학, 과학, 영어, 역사)
- Changed weekday/month displays to Korean format

**November 21, 2025 - 24-Hour Timeline & Task Editing**
- Extended TimelineView to display full 24-hour day (05:00 → 04:00 next day) instead of limited 08:00-20:00 window
- Implemented modulo-24 hour formatting (hour 25 → "01", hour 29 → "05") for seamless day boundary display
- Made Planner Daily view TO DO section interactive: clicking any subject opens Edit Task modal
- Added navigation support to PlannerScreen for task editing from any scheduled date
- Fixed task editing accessibility: users can now edit tasks scheduled for future dates (not just today)

**November 20, 2025 - Weighted Free-Time Distribution & Enhanced Navigation**
- Implemented weighted free-time distribution algorithm: tasks allocated proportionally based on each day's available time
- Added wakeUpTime/sleepTime fields to UserProfile (default 09:00-22:00) for personalized scheduling
- Enhanced task distribution with partial allocation: assigns maximum possible work when free time is limited
- Added user confirmation dialog for partial task allocation with clear unassigned time notification
- Improved planner navigation: clicking months in yearly view now navigates to monthly view (not daily)
- Fixed timezone issues with `formatDateToISO` helper ensuring consistent local-time formatting
- Made all planner views fully reactive with intelligent view-mode switching based on user intent
- Updated daily section UI with 2:3 timer-to-timetable ratio, larger headings, and subject aggregation
- Enhanced Fixed Schedule creation: now supports multi-select for days of week, creating one schedule per selected day automatically

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Platform**
- React Native with Expo SDK 54 for cross-platform mobile development (iOS, Android, Web)
- Uses Expo's new architecture with React Compiler enabled for performance optimization
- TypeScript for type safety across the codebase

**Navigation Structure**
- Root navigator uses native stack with modal presentation for task creation
- Bottom tab navigator with 5 main tabs: Today, Planner, Add Task, Reports, Settings
- Each tab has its own stack navigator for nested navigation flows
- Tab bar uses transparent blur effect on iOS for modern appearance

**UI Component Strategy**
- Theme system supports automatic light/dark mode switching based on device preferences
- Custom themed components (ThemedView, ThemedText) wrap native components with theme-aware styling
- Reusable screen wrapper components (ScreenScrollView, ScreenKeyboardAwareScrollView, ScreenFlatList) handle safe area insets and keyboard avoidance
- Animated interactions using Reanimated for smooth press states and gestures
- Design follows minimalist planner aesthetic with pastel colors, rounded corners, and subtle shadows
- TimelineView component renders 24-hour visual timetable with colored time blocks

**Daily Planner View** (Redesigned November 2025)
- Two-column layout inspired by reference design
- Left column: TIMERS section with subject list, color-coded vertical bars, and time durations (HH:MM:SS format)
- Right column: TIMETABLE section with visual timeline showing hourly blocks (0-23 hours)
- Header displays date in Korean format (YYYY.MM.DD(요일)) and total daily study time
- Timeline blocks positioned by actual start/end times, colored by subject
- Supports task splitting visualization when tasks span multiple time slots

**State Management**
- Local component state with React hooks (useState, useEffect, useCallback)
- No global state management library - relies on focus-triggered data reloads
- useFocusEffect hook refreshes data when screens come into focus

### Data Storage & Persistence

**Storage Solution**
- AsyncStorage for all persistent data storage
- No remote database or backend server - fully local, single-user application
- Data models: Tasks, DailySubtasks, Subjects, UserProfile, FixedSchedules, CompletionRecords

**Data Initialization**
- App initializes with default subjects (Math, Science, English, History, Languages, Arts) on first launch
- Default user profile created with placeholder values for averageMinutesPerUnit tracking

### Core Business Logic

**Task Distribution Algorithm**
- Rule-based (non-AI) distribution engine in `utils/taskDistribution.ts`
- Converts quantity-based tasks to time-based using user's historical average minutes per unit
- Distributes total minutes across available days (respecting selected weekdays)
- Rounds allocated time to nearest 5-minute increments for cleaner scheduling
- Avoids fixed schedule conflicts by filtering out blocked time slots
- Creates DailySubtask records for each distribution

**Time Slot Assignment** (November 2025)
- `assignTimeSlotsToSubtasks` function assigns non-overlapping time slots to daily subtasks
- Sequentially allocates tasks across available time slots (9:00 AM - 10:00 PM by default)
- Properly splits tasks across multiple time slots when they don't fit in one slot
- Creates segments with unique IDs for split tasks (`task-id-segment-N`)
- Marks unscheduled portions with undefined start/end times when slots are exhausted
- Respects fixed schedules to avoid conflicts with classes, meetings, etc.
- Ensures timeline accuracy with no minute loss or overlapping blocks

**Completion Tracking & Learning**
- Users record actual time spent and amount completed for each subtask
- System updates `averageMinutesPerUnit` based on completion records to improve future estimations
- Completion records stored separately from subtasks for historical analytics

**Analytics Engine**
- Calculates weekly and monthly reports from completed subtasks
- Tracks completion rates, total study time, subject breakdowns
- Identifies best-performing subjects and average daily study time

### User Customization

**Profile System**
- User can set display name and choose from preset avatars (book, graduation cap, study desk icons)
- No authentication required - single-user personal planner model

**Subject Management**
- Users can create custom subjects with color-coding
- Predefined color palette ensures visual consistency

**Fixed Schedule Support**
- Users define recurring unavailable time blocks (e.g., "Classes Mon-Fri 9AM-3PM")
- Distribution algorithm respects these blocks when allocating study time

### Design System

**Theme Constants**
- Centralized color palettes for light and dark modes
- Spacing scale (xs, sm, md, lg, xl, xxl) for consistent layout
- Typography scale (h1-h4, body, small, link) with platform-specific font rendering
- Border radius and shadow definitions for elevated surfaces

**Accessibility Considerations**
- Safe area insets handled automatically by wrapper components
- Keyboard-aware scrolling prevents input obstruction
- Theme-aware text colors maintain sufficient contrast ratios

## External Dependencies

### Core Framework
- **Expo SDK 54**: Unified development platform for React Native apps
- **React 19.1.0 / React Native 0.81.5**: Core rendering framework

### Navigation
- **@react-navigation/native & @react-navigation/native-stack**: Stack-based navigation
- **@react-navigation/bottom-tabs**: Tab bar navigation
- **@react-navigation/elements**: Shared navigation components (header utilities)

### UI Libraries
- **react-native-reanimated**: Performant animations and gestures
- **react-native-gesture-handler**: Native gesture recognition
- **expo-blur**: iOS blur effects for translucent surfaces
- **@expo/vector-icons (Feather)**: Icon library for consistent iconography
- **@react-native-segmented-control/segmented-control**: iOS-style view mode selector
- **expo-image**: Optimized image component with caching

### Platform Features
- **@react-native-community/datetimepicker**: Native date/time picker controls
- **expo-image-picker**: Camera and photo library access for planner photo uploads
- **expo-haptics**: Tactile feedback for user interactions
- **react-native-safe-area-context**: Safe area boundary detection

### Storage & State
- **@react-native-async-storage/async-storage**: Key-value persistent storage

### Keyboard Management
- **react-native-keyboard-controller**: Advanced keyboard handling and avoidance

### Development Tools
- **TypeScript**: Static type checking
- **ESLint with Prettier**: Code quality and formatting enforcement
- **babel-plugin-module-resolver**: Path alias support (@/ imports)

### Build & Deployment
- Custom build script (`scripts/build.js`) for Replit deployment
- Generates static landing page with QR code for mobile device access
- Uses Expo's bundler with environment-specific URL configuration