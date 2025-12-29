import { fileURLToPath } from 'url';
import path from 'path';
import { execSync } from 'child_process';

import {
  aws_s3 as s3,
  aws_s3_deployment as s3deploy,
  aws_cloudfront as cloudfront,
  aws_cloudfront_origins as origins,
  aws_route53 as route53,
  aws_route53_targets as targets,
  aws_certificatemanager as certificatemanager,
  Duration,
  CfnOutput,
  RemovalPolicy,
  Stack,
  Stage,
} from 'aws-cdk-lib';
import type { StackProps } from 'aws-cdk-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class FrontendStack extends Stack {
  private stage: Stage;

  applyNamespace(resouceName: string): string {
    return `${this.stage.stageName}-${resouceName}`;
  }

  constructor(stage: Stage, id: string, props?: StackProps) {
    super(stage, id, props);

    this.stage = stage;

    const domainName = 'new.flashflood.info';
    const subDomain = this.stage.stageName !== 'prod' ? this.stage.stageName : '';
    const fullDomain = subDomain ? `${subDomain}.${domainName}` : domainName;
    const frontendPath = path.join(__dirname, '../');
    const envFilePath = path.join(__dirname, `env/.env.${this.stage.stageName}`);

    console.log('Building frontend...');
    let buildCommand = 'npm run build';
    if (this.stage.stageName !== 'dev') {
      buildCommand += ` -- --mode ${this.stage.stageName}`;
    }
    execSync(`cp ${envFilePath} ${frontendPath}/.env.${this.stage.stageName}`, {
      cwd: __dirname,
    });
    execSync(buildCommand, { cwd: frontendPath, stdio: 'inherit' });

    const siteBucket = new s3.Bucket(this, 'SiteBucket', {
      bucketName: this.applyNamespace(`aware-new-frontend`),
      websiteIndexDocument: 'index.html',
      websiteErrorDocument: 'index.html',
      publicReadAccess: false,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const hostedZone = route53.HostedZone.fromLookup(this, 'HostedZone', {
      domainName,
    });

    const certificate = new certificatemanager.DnsValidatedCertificate(this, 'Certificate', {
      domainName: fullDomain,
      hostedZone,
      region: 'us-east-1', // IMPORTANT for CloudFront
    });

    const distribution = new cloudfront.Distribution(this, 'SiteDistribution', {
      defaultRootObject: 'index.html',
      domainNames: [fullDomain],
      certificate,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(siteBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
      },
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: Duration.minutes(0),
        },
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: Duration.minutes(5),
        },
      ],
    });

    new s3deploy.BucketDeployment(this, 'DeployWithInvalidation', {
      sources: [s3deploy.Source.asset(path.join(frontendPath, 'dist'))],
      destinationBucket: siteBucket,
      distribution,
      distributionPaths: ['/*'],
    });

    new route53.ARecord(this, 'AliasRecord', {
      zone: hostedZone,
      recordName: fullDomain,
      target: route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution)),
    });

    new CfnOutput(this, 'CloudFrontURL', {
      value: `https://${fullDomain}`,
    });
  }
}
