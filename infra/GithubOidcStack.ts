import { aws_iam as iam, ArnFormat, CfnOutput, Duration, Stack, type StackProps } from 'aws-cdk-lib';
import { Construct } from 'constructs';

const githubConfig = {
  owner: 'AwareMSI',
  repo: 'Frontend',
  branch: 'stage',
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

    const githubOwner = githubConfig.owner;
    const githubRepo = githubConfig.repo;
    const githubBranch = githubConfig.branch;
    const githubTag = githubConfig.tag;

    const conditions: iam.Conditions = {
      StringLike: {
        'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
        'token.actions.githubusercontent.com:sub': [
          `repo:${githubOwner}/${githubRepo}:ref:refs/heads/${githubBranch}`,
          `repo:${githubOwner}/${githubRepo}:ref:refs/tags/${githubTag}`,
        ],
      },
    };

    const role = new iam.Role(this, 'GitHubDeployRole', {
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
                  resourceName: 'dev/aware',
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
      roleName: 'githubActionsDeployRole',
      description: 'This role is used via GitHub Actions to deploy with AWS CDK on the target AWS account',
      maxSessionDuration: Duration.hours(12),
    });

    new CfnOutput(this, 'GithubActionOidcIamRoleArn', {
      value: role.roleArn,
      description: 'Arn for AWS IAM role with Github oidc auth',
      exportName: 'GithubActionOidcIamRoleArn',
    });
  }
}
