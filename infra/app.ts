#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';

import { FrontendStack } from './FrontendStack.ts';
import { GithubOidcStack } from './GithubOidcStack.ts';

const app = new cdk.App();

const stageName = app.node.tryGetContext('stage') || 'dev';
const stage = new cdk.Stage(app, stageName);

new GithubOidcStack(stage, 'GithubOidcStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  tags: {
    Environment: stageName,
    Project: 'aware-frontend',
  },
});

new FrontendStack(stage, 'FrontendStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION,
  },
  tags: {
    Environment: stageName,
    Project: 'aware-frontend',
  },
});
