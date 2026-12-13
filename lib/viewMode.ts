/**
 * Phone view on desktop: on a wide screen the app is shown inside a phone-sized frame
 * (like the Welcome screen), so it looks the same everywhere. The laptop layout is still
 * in the code. To go back to it, set NEXT_PUBLIC_PHONE_VIEW=0 (see .env.example), or add
 * ?view=laptop to the address to try it once.
 */
export const PHONE_VIEW = process.env.NEXT_PUBLIC_PHONE_VIEW !== "0";
