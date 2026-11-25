/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#f1f1ec',
    tint: '#b6ff4a',
    background: '#090a08',
    foreground: '#f1f1ec',
    card: '#141612',
    cardForeground: '#f1f1ec',
    primary: '#b6ff4a',
    primaryForeground: '#10120d',
    secondary: '#20231d',
    secondaryForeground: '#e8ebdf',
    muted: '#1b1e18',
    mutedForeground: '#92968a',
    accent: '#252b1e',
    accentForeground: '#b6ff4a',
    destructive: '#ff7068',
    destructiveForeground: '#190b0a',
    border: '#282c24',
    input: '#30352b',
  },
  dark: {
    text: '#f1f1ec',
    tint: '#b6ff4a',
    background: '#090a08',
    foreground: '#f1f1ec',
    card: '#141612',
    cardForeground: '#f1f1ec',
    primary: '#b6ff4a',
    primaryForeground: '#10120d',
    secondary: '#20231d',
    secondaryForeground: '#e8ebdf',
    muted: '#1b1e18',
    mutedForeground: '#92968a',
    accent: '#252b1e',
    accentForeground: '#b6ff4a',
    destructive: '#ff7068',
    destructiveForeground: '#190b0a',
    border: '#282c24',
    input: '#30352b',
  },
  radius: 18,
};

export default colors;
