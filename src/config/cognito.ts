import { Amplify } from 'aws-amplify';
import type { CognitoConfig } from '../types/auth';
import { envVarsLoader } from '../utils/env-var-loader';

const requiredEnvVars = envVarsLoader();

// Type assertion after validation - we know these are defined
export const cognitoConfig: CognitoConfig = {
  region: requiredEnvVars.region!,
  userPoolId: requiredEnvVars.userPoolId!,
  userPoolWebClientId: requiredEnvVars.userPoolWebClientId!,
};

const configureAmplify = () => {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: cognitoConfig.userPoolId,
        userPoolClientId: cognitoConfig.userPoolWebClientId,
        loginWith: {
          email: true,
        },
      },
    },
  });
};

configureAmplify();
