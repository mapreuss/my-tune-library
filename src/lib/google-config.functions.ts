import { createServerFn } from "@tanstack/react-start";

export const getGoogleClientId = createServerFn({ method: "GET" }).handler(async () => {
  return { clientId: process.env.GOOGLE_OAUTH_CLIENT_ID ?? "" };
});

export const getGooglePickerConfig = createServerFn({ method: "GET" }).handler(async () => {
  return {
    apiKey: process.env.GOOGLE_PICKER_API_KEY ?? "",
    appId: process.env.GOOGLE_CLOUD_PROJECT_NUMBER ?? "",
  };
});
