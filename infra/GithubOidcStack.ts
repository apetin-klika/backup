import { aws_iam as iam, ArnFormat, CfnOutput, Duration, Stack, type StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';

interface GithubConfig {
  owner: string;
  repo: string;
  branch: string;
  tag: string;
}

const githubDevConfig: GithubConfig = {
  owner: 'AwareMSI',
  repo: 'Frontend',
  branch: 'main',
  tag: '*',
};

const githubStageConfig: GithubConfig = {
  owner: 'AwareMSI',
  repo: 'Frontend',
  branch: 'stage',
  tag: '*',
};

const githubProdConfig: GithubConfig = {
  owner: 'AwareMSI',
  repo: 'Frontend',
  branch: 'prod',
  tag: '*',
};

export class GithubOidcStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const githubDomain = 'https://token.actions.githubusercontent.com';

    const githubProvider = new iam.OpenIdConnectProvider(this, 'GithubActionsProvider', {
      url: githubDomain,
      clientIds: ['sts.amazonaws.com'],
    });

    const createGitHubDeployRole = (config: GithubConfig, stage: 'dev' | 'stage' | 'prod') => {
      const githubOwner = config.owner;
      const githubRepo = config.repo;
      const githubBranch = config.branch;
      const githubTag = config.tag;

      const conditions: iam.Conditions = {
        StringLike: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': [
            `repo:${githubOwner}/${githubRepo}:ref:refs/heads/${githubBranch}`,
            `repo:${githubOwner}/${githubRepo}:ref:refs/tags/${githubTag}`,
          ],
        },
      };

      const roleSuffix = stage === 'dev' ? 'Dev' : stage === 'stage' ? 'Stage' : 'Prod';

      const role = new iam.Role(this, `GitHubDeploy${roleSuffix}Role`, {
        assumedBy: new iam.WebIdentityPrincipal(githubProvider.openIdConnectProviderArn, conditions),
        inlinePolicies: {
          cdk: new iam.PolicyDocument({
            statements: [
              new iam.PolicyStatement({
                actions: ['sts:AssumeRole'],
                resources: [`arn:aws:iam::${this.account}:role/cdk-*`],
              }),
            ],
          }),
          secrets: new iam.PolicyDocument({
            statements: [
              new iam.PolicyStatement({
                actions: ['secretsmanager:GetSecretValue'],
                resources: [
                  Stack.of(this).formatArn({
                    service: 'secretsmanager',
                    resource: 'secret',
                    resourceName: `${stage}/aware*`,
                    arnFormat: ArnFormat.COLON_RESOURCE_NAME,
                  }),
                ],
              }),
              new iam.PolicyStatement({
                actions: ['secretsmanager:ListSecrets'],
                resources: [
                  Stack.of(this).formatArn({
                    service: 'secretsmanager',
                    resource: '*',
                  }),
                ],
              }),
            ],
          }),
        },
        roleName: `githubActionsDeploy${roleSuffix}Role`,
        description: `This role is used via GitHub Actions to deploy with AWS CDK on the target AWS account for ${roleSuffix.toUpperCase()} environment`,
        maxSessionDuration: Duration.hours(12),
      });

      return role;
    };

    const devRole = createGitHubDeployRole(githubDevConfig, 'dev');
    const stageRole = createGitHubDeployRole(githubStageConfig, 'stage');
    const prodRole = createGitHubDeployRole(githubProdConfig, 'prod');

    new CfnOutput(this, 'GithubActionOidcIamDevRoleArn', {
      value: devRole.roleArn,
      description: 'Arn for AWS IAM role with Github oidc auth for DEV environment',
      exportName: 'GithubActionOidcIamDevRoleArn',
    });

    new CfnOutput(this, 'GithubActionOidcIamStageRoleArn', {
      value: stageRole.roleArn,
      description: 'Arn for AWS IAM role with Github oidc auth for STAGE environment',
      exportName: 'GithubActionOidcIamStageRoleArn',
    });

    new CfnOutput(this, 'GithubActionOidcIamProdRoleArn', {
      value: prodRole.roleArn,
      description: 'Arn for AWS IAM role with Github oidc auth for PROD environment',
      exportName: 'GithubActionOidcIamProdRoleArn',
    });

    new CfnOutput(this, 'GithubOpenIdConnectProviderArn', {
      value: githubProvider.openIdConnectProviderArn,
      description: 'Arn for AWS IAM OpenID Connect Provider for Github Actions',
      exportName: 'GithubOpenIdConnectProviderArn',
    });
  }
}
