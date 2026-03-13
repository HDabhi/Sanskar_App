import { StyleSheet } from 'react-native';
import { COLORS } from './colors';

export const TYPOGRAPHY = StyleSheet.create({
  // Headings - Poppins
  heading1: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: 'Poppins',
  },
  heading2: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: 'Poppins',
  },
  heading3: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    fontFamily: 'Poppins',
  },
  heading4: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.text,
    fontFamily: 'Poppins',
  },

  // Body text - Lato
  bodyLarge: {
    fontSize: 16,
    fontWeight: '400',
    color: COLORS.text,
    fontFamily: 'Lato',
  },
  bodyRegular: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.text,
    fontFamily: 'Lato',
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: '400',
    color: COLORS.textLight,
    fontFamily: 'Lato',
  },

  // Button text
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    fontFamily: 'Lato',
  },

  // Caption
  caption: {
    fontSize: 11,
    fontWeight: '400',
    color: COLORS.textLight,
    fontFamily: 'Lato',
  },

  // Tagline
  tagline: {
    fontSize: 14,
    fontWeight: '400',
    color: COLORS.text,
    fontFamily: 'Lato',
    fontStyle: 'italic',
  },
});
