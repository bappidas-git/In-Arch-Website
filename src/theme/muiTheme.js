/* ============================================
   MUI theme — the admin panel in the IN-ARCH design system
   --------------------------------------------
   Loaded only by the admin surface (src/surfaces/AdminSurface.jsx); the
   public site never loads MUI.

   Every value comes from the IN-ARCH contract (src/styles/inarch/
   tokens.css). MUI needs real colours for its own colour maths, so the
   palette repeats the token hexes; style overrides use the --ia-* custom
   properties where MUI only emits CSS.

   - Surfaces: ivory canvas, paper fields and overlays, 1 px hairlines,
     2 px radius on controls; no shadow except on overlays (menus, dialogs,
     snackbars): 0 24px 60px rgba(22, 30, 25, .18).
   - Type: Manrope for text and UI, Fraunces for dialog titles; button
     labels in the CTA family's 0.75rem / 600 / 0.14em uppercase.
   - Accent: terracotta-700 for focus, active and selected states; the
     focus ring is the site's 2 px terracotta ring at a 3 px offset.
   - No ripples: the admin presses the way the site does (colour, not ink).
   - MUI's own icons (select chevron, sort arrow, pagination, checkbox,
     chip delete, alert icons) are swapped for the IN-ARCH line glyphs.
   ============================================ */

import React from 'react';
import { createTheme, alpha } from '@mui/material/styles';
import AdminIcon, {
  AlertCloseIcon,
  CheckboxGlyph,
  ChevronDownIcon,
  ChipDeleteIcon,
  NextPageIcon,
  PreviousPageIcon,
  SortArrowIcon,
} from '../admin/components/AdminIcon';

// The IN-ARCH contract, as MUI needs it (see src/styles/inarch/tokens.css).
export const IA = {
  ivory: '#F4EFE7',
  paper: '#FAF7F2',
  sand: '#E9E3D8',
  stone: '#DAD3C6',
  forest: '#161E19',
  forest2: '#1E2823',
  forest3: '#28342E',
  espresso: '#231B15',
  ink2: '#4F453D',
  ink3: '#6B6058',
  mist: '#B9BDB6',
  mist2: '#8E958D',
  terracotta700: '#8F4A2B',
  terracotta500: '#B5653F',
  terracotta300: '#DDA27F',
  hairline: '#D8D0C3',
  border: '#8A7F74',
  success: '#3F6B4F',
  successDark: '#8FBF9F',
  error: '#A4372A',
  errorDark: '#F0A090',
};

const SANS = '"Manrope", "Manrope Fallback", "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif';
const SERIF = '"Fraunces", "Fraunces Fallback", "Iowan Old Style", "Palatino Linotype", Georgia, serif';
const OVERLAY_SHADOW = '0 24px 60px rgba(22, 30, 25, 0.18)';
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** The site's focus ring. */
const ring = (colour = IA.terracotta700) => ({
  outline: `2px solid ${colour}`,
  outlineOffset: 3,
});

/** The CTA family's label: 12 px, 600, uppercase, 0.14em. */
const ctaLabel = {
  fontFamily: SANS,
  fontSize: '0.75rem',
  fontWeight: 600,
  letterSpacing: '0.14em',
  lineHeight: 1.25,
  textTransform: 'uppercase',
};

// Elevation: nothing below 6; every overlay (snackbar 6, menu 8, dialog 24)
// gets the one overlay shadow.
const shadows = Array.from({ length: 25 }, (_, i) => (i >= 6 ? OVERLAY_SHADOW : 'none'));

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: IA.espresso, light: IA.ink2, dark: '#120D0A', contrastText: IA.ivory },
    secondary: { main: IA.terracotta700, light: IA.terracotta500, dark: '#6E3820', contrastText: IA.ivory },
    error: { main: IA.error, light: '#C0503F', dark: '#82291F', contrastText: IA.ivory },
    success: { main: IA.success, light: '#4F8462', dark: '#2E513B', contrastText: IA.ivory },
    warning: { main: '#8A6A1F', contrastText: IA.ivory },
    info: { main: IA.forest, contrastText: IA.ivory },
    background: { default: IA.ivory, paper: IA.paper },
    text: { primary: IA.espresso, secondary: IA.ink2, disabled: IA.ink3 },
    divider: IA.hairline,
    action: {
      active: IA.ink2,
      hover: alpha(IA.espresso, 0.05),
      selected: alpha(IA.terracotta700, 0.08),
      focus: alpha(IA.terracotta700, 0.12),
      disabled: IA.ink3,
      disabledBackground: IA.stone,
    },
  },

  typography: {
    fontFamily: SANS,
    fontSize: 14,
    h1: { fontFamily: SERIF, fontWeight: 300, letterSpacing: '-0.02em' },
    h2: { fontFamily: SERIF, fontWeight: 300, letterSpacing: '-0.02em' },
    h3: { fontFamily: SERIF, fontWeight: 400, letterSpacing: '-0.02em' },
    h4: { fontFamily: SERIF, fontWeight: 400, letterSpacing: '-0.02em' },
    h5: { fontFamily: SERIF, fontWeight: 400, letterSpacing: '-0.02em' },
    h6: { fontFamily: SERIF, fontWeight: 400, letterSpacing: '-0.02em' },
    body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
    body2: { fontSize: '0.875rem', lineHeight: 1.55 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.5 },
    button: ctaLabel,
  },

  shape: { borderRadius: 2 },
  shadows,

  transitions: {
    easing: {
      easeInOut: 'cubic-bezier(0.65, 0, 0.35, 1)',
      easeOut: EASE,
      easeIn: 'cubic-bezier(0.65, 0, 0.35, 1)',
      sharp: EASE,
    },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: IA.ivory,
          color: IA.espresso,
          fontFamily: SANS,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
        '::selection': { backgroundColor: IA.terracotta700, color: IA.ivory },
      },
    },

    MuiButtonBase: {
      defaultProps: { disableRipple: true },
    },

    // ---------- Buttons ----------
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          ...ctaLabel,
          minHeight: 44,
          padding: '10px 20px',
          borderRadius: 2,
          gap: 4,
          transition: `background-color 240ms ${EASE}, color 240ms ${EASE}, border-color 240ms ${EASE}`,
          '&.Mui-focusVisible': ring(),
          '&:active': { transform: 'scale(0.98)' },
          '@media (prefers-reduced-motion: reduce)': { '&:active': { transform: 'none' } },
        },
        startIcon: { marginLeft: 0, marginRight: 4 },
        endIcon: { marginLeft: 4, marginRight: 0 },
        containedPrimary: {
          backgroundColor: IA.espresso,
          color: IA.ivory,
          '&:hover': { backgroundColor: IA.terracotta700 },
        },
        containedError: {
          backgroundColor: IA.error,
          color: IA.ivory,
          '&:hover': { backgroundColor: '#82291F' },
        },
        outlined: {
          borderColor: IA.espresso,
          color: IA.espresso,
          backgroundColor: 'transparent',
          '&:hover': { backgroundColor: IA.espresso, borderColor: IA.espresso, color: IA.ivory },
        },
        outlinedError: {
          borderColor: IA.error,
          color: IA.error,
          '&:hover': { backgroundColor: IA.error, borderColor: IA.error, color: IA.ivory },
        },
        text: {
          color: IA.espresso,
          '&:hover': { backgroundColor: alpha(IA.espresso, 0.06) },
        },
        sizeSmall: { minHeight: 36, padding: '6px 14px' },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 2,
          color: IA.ink2,
          transition: `background-color 240ms ${EASE}, color 240ms ${EASE}`,
          '&:hover': { backgroundColor: alpha(IA.espresso, 0.06), color: IA.espresso },
          '&.Mui-focusVisible': ring(),
          '&.Mui-disabled': { color: IA.stone },
        },
        sizeSmall: { padding: 8 },
      },
    },

    // ---------- Fields ----------
    MuiFormLabel: {
      styleOverrides: {
        root: {
          fontFamily: SANS,
          color: IA.ink2,
          '&.Mui-focused': { color: IA.terracotta700 },
          '&.Mui-error': { color: IA.error },
        },
      },
    },

    // 16 px labels: shrunk into the outline (scale 0.75) they are 12 px, the
    // smallest text the admin sets. The notch is sized to match below.
    MuiInputLabel: {
      styleOverrides: {
        root: { fontSize: '1rem', fontWeight: 500 },
        shrink: { fontWeight: 600, letterSpacing: '0.01em' },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 2,
          backgroundColor: IA.paper,
          color: IA.espresso,
          fontSize: '0.875rem',
          transition: `border-color 240ms ${EASE}`,
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: IA.border,
            transition: `border-color 240ms ${EASE}`,
          },
          // The notch measures the shrunk label: 12 px, 600, as drawn.
          '& .MuiOutlinedInput-notchedOutline legend': {
            fontSize: '0.75rem',
            fontWeight: 600,
            letterSpacing: '0.01em',
          },
          '&:hover:not(.Mui-disabled):not(.Mui-focused) .MuiOutlinedInput-notchedOutline': {
            borderColor: IA.espresso,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: IA.terracotta700,
            borderWidth: 1,
          },
          '&.Mui-error .MuiOutlinedInput-notchedOutline': { borderColor: IA.error },
          // The ring sits on the box, never on the inner element; keyboard
          // focus only (a click that opens a select draws none).
          '&:has(:focus-visible)': ring(),
          '&.Mui-disabled': { backgroundColor: IA.stone },
          // 16 px where the on-screen keyboard is: iOS never zooms.
          '@media (max-width: 767px), (pointer: coarse)': { fontSize: '1rem' },
        },
        input: {
          '&::placeholder': { color: IA.ink3, opacity: 1 },
          '&:focus-visible': { outline: 'none' },
          '&:-webkit-autofill': {
            WebkitBoxShadow: `0 0 0 100px ${IA.paper} inset`,
            WebkitTextFillColor: IA.espresso,
          },
        },
        inputSizeSmall: { paddingTop: 10, paddingBottom: 10 },
      },
    },

    MuiInputAdornment: {
      styleOverrides: { root: { color: IA.ink3 } },
    },

    MuiSelect: {
      defaultProps: {
        IconComponent: ChevronDownIcon,
        MenuProps: { PaperProps: { sx: { maxHeight: 360 } } },
      },
      styleOverrides: {
        select: {
          '&:focus': { backgroundColor: 'transparent' },
          '&:focus-visible': { outline: 'none' },
        },
        icon: {
          right: 12,
          color: IA.espresso,
          top: 'calc(50% - 9px)',
          transition: `transform 240ms ${EASE}`,
        },
        iconOpen: { transform: 'rotate(180deg)' },
      },
    },

    // ---------- Overlays ----------
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
        rounded: { borderRadius: 2 },
      },
    },

    MuiPopover: {
      styleOverrides: {
        paper: {
          marginTop: 4,
          backgroundColor: IA.paper,
          border: `1px solid ${IA.hairline}`,
          boxShadow: OVERLAY_SHADOW,
        },
      },
    },

    MuiMenu: {
      styleOverrides: {
        list: { padding: '6px 0' },
      },
    },

    MuiMenuItem: {
      styleOverrides: {
        root: {
          fontFamily: SANS,
          fontSize: '0.875rem',
          minHeight: 44,
          padding: '10px 16px',
          gap: 10,
          color: IA.espresso,
          '&:hover': { backgroundColor: alpha(IA.espresso, 0.05) },
          '&.Mui-focusVisible': {
            backgroundColor: IA.sand,
            boxShadow: `inset 2px 0 0 ${IA.terracotta700}`,
          },
          '&.Mui-selected': {
            backgroundColor: alpha(IA.terracotta700, 0.08),
            fontWeight: 600,
            '&:hover': { backgroundColor: alpha(IA.terracotta700, 0.12) },
            '&.Mui-focusVisible': { backgroundColor: alpha(IA.terracotta700, 0.14) },
          },
        },
      },
    },

    MuiListItemIcon: {
      styleOverrides: { root: { minWidth: 0, color: 'inherit' } },
    },

    MuiTooltip: {
      defaultProps: { arrow: true, enterDelay: 300 },
      styleOverrides: {
        tooltip: {
          backgroundColor: IA.forest,
          color: IA.ivory,
          fontFamily: SANS,
          fontSize: '0.75rem',
          fontWeight: 500,
          lineHeight: 1.4,
          borderRadius: 2,
          padding: '6px 10px',
        },
        arrow: { color: IA.forest },
      },
    },

    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: alpha(IA.forest, 0.6),
          '&.MuiBackdrop-invisible': { backgroundColor: 'transparent' },
        },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 2,
          backgroundColor: IA.paper,
          border: `1px solid ${IA.hairline}`,
          boxShadow: OVERLAY_SHADOW,
          maxWidth: 480,
          width: 'calc(100% - 32px)',
          margin: 16,
        },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: {
          fontFamily: SERIF,
          fontWeight: 400,
          fontSize: '1.625rem',
          lineHeight: 1.15,
          letterSpacing: '-0.02em',
          color: IA.espresso,
          padding: '28px 28px 10px',
        },
      },
    },

    MuiDialogContent: {
      styleOverrides: { root: { padding: '4px 28px 8px' } },
    },

    MuiDialogContentText: {
      styleOverrides: {
        root: { color: IA.ink2, fontSize: '0.9375rem', lineHeight: 1.6 },
      },
    },

    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: '20px 28px 28px',
          gap: 8,
          '& > :not(style) ~ :not(style)': { marginLeft: 0 },
        },
      },
    },

    MuiSnackbar: {
      defaultProps: { autoHideDuration: 3000 },
    },

    MuiAlert: {
      defaultProps: {
        iconMapping: {
          success: <AdminIcon name="check" size={20} />,
          error: <AdminIcon name="alert" size={20} />,
          info: <AdminIcon name="info" size={20} />,
          warning: <AdminIcon name="alert" size={20} />,
        },
        slots: { closeIcon: AlertCloseIcon },
      },
      styleOverrides: {
        root: {
          borderRadius: 2,
          fontFamily: SANS,
          fontSize: '0.875rem',
          fontWeight: 500,
          lineHeight: 1.5,
          alignItems: 'center',
          padding: '8px 12px 8px 16px',
          minWidth: 280,
        },
        icon: { opacity: 1, padding: 0, marginRight: 12 },
        message: { padding: '6px 0' },
        action: { paddingTop: 0, marginRight: -4 },
        filledSuccess: {
          backgroundColor: IA.forest,
          color: IA.ivory,
          '& .MuiAlert-icon': { color: IA.successDark },
        },
        filledInfo: {
          backgroundColor: IA.forest,
          color: IA.ivory,
          '& .MuiAlert-icon': { color: IA.terracotta300 },
        },
        filledError: {
          backgroundColor: IA.error,
          color: IA.ivory,
          '& .MuiAlert-icon': { color: IA.ivory },
        },
        filledWarning: {
          backgroundColor: IA.forest,
          color: IA.ivory,
          '& .MuiAlert-icon': { color: IA.terracotta300 },
        },
      },
    },

    // ---------- Chips (filter chips) ----------
    MuiChip: {
      defaultProps: { deleteIcon: <ChipDeleteIcon /> },
      styleOverrides: {
        root: {
          height: 30,
          borderRadius: 2,
          fontFamily: SANS,
          fontSize: '0.8125rem',
          fontWeight: 500,
          color: IA.espresso,
          backgroundColor: IA.paper,
          border: `1px solid ${IA.hairline}`,
          '&.Mui-focusVisible': { ...ring(), backgroundColor: IA.paper },
        },
        label: { paddingLeft: 10, paddingRight: 10 },
        outlined: {
          borderColor: IA.border,
          backgroundColor: 'transparent',
        },
        clickable: {
          '&:hover': { backgroundColor: IA.espresso, color: IA.ivory, borderColor: IA.espresso },
        },
        deleteIcon: {
          color: IA.ink2,
          margin: '0 8px 0 -2px',
          '&:hover': { color: IA.terracotta700 },
        },
      },
    },

    // ---------- Selection ----------
    MuiCheckbox: {
      defaultProps: {
        disableRipple: true,
        icon: <CheckboxGlyph />,
        checkedIcon: <CheckboxGlyph checked />,
        indeterminateIcon: <CheckboxGlyph indeterminate />,
      },
      styleOverrides: {
        root: {
          color: IA.border,
          borderRadius: 2,
          '&:hover': { backgroundColor: 'transparent', color: IA.espresso },
          '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: IA.espresso },
          '&.Mui-focusVisible svg, &:has(:focus-visible) svg': ring(),
        },
      },
    },

    // ---------- Table ----------
    MuiTableCell: {
      styleOverrides: {
        root: {
          fontFamily: SANS,
          borderBottom: `1px solid ${IA.hairline}`,
          // A small table zeroes its checkbox's padding (MUI); keep the
          // checkbox's own 36 px target.
          '&.MuiTableCell-paddingCheckbox > .MuiCheckbox-root': { padding: 9 },
        },
        head: {
          fontSize: '0.75rem',
          fontWeight: 600,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          lineHeight: 1.4,
          color: IA.ink2,
          backgroundColor: IA.paper,
          whiteSpace: 'nowrap',
          padding: '14px 12px',
        },
        body: {
          fontSize: '0.875rem',
          color: IA.espresso,
          padding: '12px',
        },
        paddingCheckbox: { padding: '0 4px 0 12px', width: 48 },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: `background-color 150ms ${EASE}`,
          '&:last-of-type > td': { borderBottom: 0 },
        },
      },
    },

    MuiTableSortLabel: {
      defaultProps: { IconComponent: SortArrowIcon },
      styleOverrides: {
        root: {
          color: 'inherit',
          gap: 6,
          // A 44 px tall target on touch screens; the negative margin keeps
          // the header row the height of its text.
          padding: '13px 0',
          margin: '-13px 0',
          '&:hover': { color: IA.espresso },
          '&:hover .MuiTableSortLabel-icon': { opacity: 0.6 },
          '&.Mui-active': { color: IA.terracotta700 },
          '&.Mui-active .MuiTableSortLabel-icon': { color: IA.terracotta700, opacity: 1 },
          '&.Mui-focusVisible': ring(),
        },
        icon: { margin: 0, color: 'inherit' },
      },
    },

    MuiTablePagination: {
      defaultProps: {
        slots: { actions: { previousButtonIcon: PreviousPageIcon, nextButtonIcon: NextPageIcon } },
      },
      styleOverrides: {
        root: {
          fontFamily: SANS,
          color: IA.ink2,
          borderTop: `1px solid ${IA.hairline}`,
        },
        toolbar: { minHeight: 56, paddingLeft: 16, paddingRight: 8 },
        selectLabel: { fontSize: '0.8125rem', fontWeight: 500 },
        displayedRows: { fontSize: '0.8125rem', fontWeight: 600, color: IA.espresso, fontVariantNumeric: 'tabular-nums' },
        select: { fontSize: '0.8125rem', fontWeight: 600 },
        // The compact select reserves 24 px on the right: the chevron sits
        // inside it, not on the number.
        selectIcon: { color: IA.espresso, right: 4 },
        input: {
          marginRight: 24,
          border: `1px solid ${IA.border}`,
          borderRadius: 2,
          backgroundColor: IA.paper,
        },
        actions: {
          marginLeft: 12,
          gap: 4,
          '& .MuiIconButton-root': { border: `1px solid ${IA.hairline}`, color: IA.espresso },
          '& .MuiIconButton-root:hover': { backgroundColor: IA.espresso, color: IA.ivory, borderColor: IA.espresso },
          '& .MuiIconButton-root.Mui-disabled': { color: IA.stone, borderColor: IA.hairline },
        },
      },
    },

    MuiCircularProgress: {
      defaultProps: { color: 'secondary', thickness: 2.5 },
    },
  },
});

export default theme;
