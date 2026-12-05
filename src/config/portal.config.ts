/**
 * Public, build-time configuration for the official portal.
 *
 * Replace the two Supabase placeholders with the project's Project URL and
 * anon/publishable key from Supabase Settings → API. These values are public.
 * NEVER place the service_role/secret key in this file.
 */
export const PORTAL_CONFIG = {
  identity: {
    title: "حركة الصادقون - مجموعة المركز",
    subtitle: "البوابة الإلكترونية الرسمية",
    locale: "ar-IQ",
    direction: "rtl" as const,
  },
  theme: {
    emerald: "#042f2e",
    emeraldLight: "#064e3b",
    gold: "#d4af37",
    amber: "#f59e0b",
    ivory: "#fffdf5",
  },
  supabase: {
    url: "https://zahnylphtewnbxtzbcwe.supabase.co",
    anonKey: "sb_publishable_3DYyJoKdDnwG6rmlUnee0A_QVKmuEyq",
  },
  google: {
    membersSheetUrl: "",
    appsScriptUrl: "",
  },
} as const;
