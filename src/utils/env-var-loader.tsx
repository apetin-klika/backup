type EnvVars = {
  region: string;
  userPoolId: string;
  userPoolWebClientId: string;
  apiEndpoint: string;
  imageUrl: string;
  esriApiKey?: string;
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
  esriApiKey: import.meta.env.VITE_ESRI_API_KEY,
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
  }) as EnvVars;
