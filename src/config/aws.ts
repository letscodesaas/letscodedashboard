import AWS from 'aws-sdk';

// Checked when an email is sent, not when this module is imported: throwing
// here broke `next build` in any environment without the AWS variables
// (for example the CI Build Check).
export const hasAwsCredentials = Boolean(
  process.env.ACCESSKEYID && process.env.SCERTKEYID
);

AWS.config.update({
  region: 'ap-south-1',
  ...(hasAwsCredentials
    ? {
        credentials: {
          accessKeyId: process.env.ACCESSKEYID!,
          secretAccessKey: process.env.SCERTKEYID!,
        },
      }
    : {}),
});

if (!hasAwsCredentials) {
  console.warn(
    'AWS credentials are not set; sending email will fail until ACCESSKEYID and SCERTKEYID are configured'
  );
}

export const ses = new AWS.SES();
