import { Platform } from "react-native";

const primaryAction = "#5B9FED";
const primaryActionDark = "#4A8DD9";

export const Colors = {
  light: {
    text: "#1A1A1A",
    textSecondary: "#666666",
    buttonText: "#FFFFFF",
    tabIconDefault: "#666666",
    tabIconSelected: primaryAction,
    link: primaryAction,
    backgroundRoot: "#FAFAFA",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#F5F5F5",
    backgroundTertiary: "#E5E5E5",
    primary: primaryAction,
    success: "#7BC67E",
    warning: "#F5A962",
    error: "#F07B7B",
    pastelBlue: "#B3D9FF",
    pastelGreen: "#C1F0C1",
    pastelPink: "#FFD6E8",
    pastelYellow: "#FFF4C1",
    pastelPurple: "#E6D5FF",
    pastelOrange: "#FFE4C1",
    border: "rgba(0,0,0,0.05)",
    inputBackground: "#F5F5F5",
    progressBackground: "#E5E5E5",
  },
  dark: {
    text: "#ECEDEE",
    textSecondary: "#9BA1A6",
    buttonText: "#FFFFFF",
    tabIconDefault: "#9BA1A6",
    tabIconSelected: primaryActionDark,
    link: primaryActionDark,
    backgroundRoot: "#1F2123",
    backgroundDefault: "#2A2C2E",
    backgroundSecondary: "#353739",
    backgroundTertiary: "#404244",
    primary: primaryActionDark,
    success: "#6BAF6E",
    warning: "#E09952",
    error: "#E06B6B",
    pastelBlue: "#3A5A7F",
    pastelGreen: "#4A6B4A",
    pastelPink: "#7F4A63",
    pastelYellow: "#7F7242",
    pastelPurple: "#5A4A7F",
    pastelOrange: "#7F5A42",
    border: "rgba(255,255,255,0.05)",
    inputBackground: "#353739",
    progressBackground: "#404244",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  inputHeight: 48,
  buttonHeight: 48,
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 28,
  full: 9999,
};

export const Typography = {
  largeTitle: {
    fontSize: 34,
    fontWeight: "600" as const,
  },
  title: {
    fontSize: 20,
    fontWeight: "600" as const,
  },
  body: {
    fontSize: 16,
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 14,
    fontWeight: "400" as const,
  },
  small: {
    fontSize: 12,
    fontWeight: "400" as const,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
