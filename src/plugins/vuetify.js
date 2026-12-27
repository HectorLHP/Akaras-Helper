import { createVuetify } from 'vuetify';
import {
  VTextField,
  VAlert,
  VApp,
  VBtn,
  VContainer,
  VRow,
  VCol,
} from 'vuetify/components'; // Import components
import 'vuetify/styles'; // Import Vuetify styles

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'dark',
    themes: {
      dark: {
        dark: true,
        colors: {
          background: '#181511',
          surface: '#201d18',
          'on-surface': '#f0e4cf',
          primary: '#d4b476',
          'on-primary': '#20180d',
          secondary: '#e0c58e',
          'on-secondary': '#211a11',
          error: '#eaa28b',
          success: '#b8d39b',
          warning: '#e7c38d',
        },
      },
    },
  },
  components: {
    VTextField,
    VAlert,
    VApp, // Register components
    VBtn,
    VContainer,
    VRow,
    VCol,
  },
});

export default vuetify;
