import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector'; // Optional: Detect browser language

// Import translation files
import enTranslation from './locales/en.json';
import esTranslation from './locales/es.json';

// --- Type definition for resources (optional but recommended) ---
// Helps ensure your translation files have a consistent structure.
// You might define a more complex type based on your JSON structure.
interface TranslationResource {
  [key: string]: string | TranslationResource;
}

const resources: { [lang: string]: { translation: TranslationResource } } = {
  en: {
    translation: enTranslation,
  },
  es: {
    translation: esTranslation,
  },
};

i18n
  // Detect user language (optional)
  // Learn more: https://github.com/i18next/i18next-browser-languageDetector
  .use(LanguageDetector)
  // Pass the i18n instance to react-i18next.
  .use(initReactI18next)
  // Initialize i18next
  // For options documentation, see: https://www.i18next.com/overview/configuration-options
  .init({
    resources,
    fallbackLng: 'en', // Use English if detected language is not available
    lng: 'en', // Default language if detection fails or is disabled
    debug: process.env.NODE_ENV === 'development', // Enable debug logs in development

    interpolation: {
      escapeValue: false, // React already protects from XSS
    },

    // Configuration for LanguageDetector (optional)
    detection: {
      // Order and from where user language should be detected
      order: ['querystring', 'cookie', 'localStorage', 'sessionStorage', 'navigator', 'htmlTag', 'path', 'subdomain'],

      // Keys or params to lookup language from
      lookupQuerystring: 'lng',
      lookupCookie: 'i18next',
      lookupLocalStorage: 'i18nextLng',
      lookupSessionStorage: 'i18nextLng',
      lookupFromPathIndex: 0,
      lookupFromSubdomainIndex: 0,

      // Caches results in localStorage or cookie
      caches: ['localStorage', 'cookie'],
      excludeCacheFor: ['cimode'], // Languages to not persist (e.g., 'cimode' for debugging)

      // Optional expire and domain for set cookie
      cookieMinutes: 10,
      cookieDomain: 'myDomain',

      // Optional htmlTag compatibility settings
      htmlTag: typeof document !== 'undefined' ? document.documentElement : null,

      // Optional set cookie options, see https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Set-Cookie#Attributes
      cookieOptions: { path: '/', sameSite: 'strict' }
    }
  });

export default i18n;
