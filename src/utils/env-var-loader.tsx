type EnvVars = {
  region: string;
  userPoolId: string;
  userPoolWebClientId: string;
  apiEndpoint: string;
  imageUrl: string;
  esriClientId?: string;
  esriClientSecret?: string;
  debugMode?: boolean; // Just an example of "optional env var"
};

const requiredEnvVars = {
  region: import.meta.env.VITE_AWS_REGION,
  userPoolId: import.meta.env.VITE_AWS_USER_POOL_ID,
  userPoolWebClientId: import.meta.env.VITE_AWS_USER_POOL_WEB_CLIENT_ID,
  apiEndpoint: import.meta.env.VITE_API_ENDPOINT,
  imageUrl: import.meta.env.VITE_IMAGE_URL,
} as const;

const optionalEnvVars = {
  esriClientId: import.meta.env.VITE_ESRI_CLIENT_ID,
  esriClientSecret: import.meta.env.VITE_ESRI_CLIENT_SECRET,
  debugMode: import.meta.env.VITE_DEBUG_MODE === 'true',
} as const;

const missingVars = Object.entries(requiredEnvVars)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingVars.length > 0) {
  throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
}

/**
 * Loads and validates the presence of required environment variables for the application.
 */
export const envVarsLoader = (): EnvVars =>
  ({
    ...requiredEnvVars,
    ...optionalEnvVars,
  } as EnvVars);
