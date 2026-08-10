/**
 * Semantic design tokens for Clarity Mobile.
 *
 * Synced from the Brighthouse Clarity web app (artifacts/clarity/src/index.css):
 * warm paper background, deep navy ink, deep teal secondary, brass accent.
 */

const colors = {
  light: {
    // Legacy aliases (kept for backward compatibility)
    text: '#0A192F',
    tint: '#0A192F',

    // Core surfaces — warm paper + deep navy ink
    background: '#FCFBF9',
    foreground: '#0A192F',

    // Cards / elevated surfaces — pure white
    card: '#FFFFFF',
    cardForeground: '#0A192F',

    // Primary action color — deep navy/ink
    primary: '#0A192F',
    primaryForeground: '#FFFFFF',

    // Secondary — deep teal
    secondary: '#115E59',
    secondaryForeground: '#FFFFFF',

    // Muted / subdued elements — pale warm gray
    muted: '#F4F3F0',
    mutedForeground: '#48596A',

    // Accent — brass / ochre
    accent: '#8D6C35',
    accentForeground: '#FFFFFF',

    // Destructive — dignified crimson
    destructive: '#981F2A',
    destructiveForeground: '#FFFFFF',

    // Warning — amber/ochre
    warning: '#A95C04',
    warningForeground: '#FFFFFF',

    // Info — deep teal
    info: '#115E59',
    infoForeground: '#FFFFFF',

    // Positive/ok state — deep teal family
    success: '#115E59',
    successForeground: '#FFFFFF',

    // Borders and input outlines — soft warm gray
    border: '#E5E2DB',
    input: '#E5E2DB',
  },

  // Border radius (px) — synced from the web app's --radius (0.375rem)
  radius: 6,
};

export default colors;
