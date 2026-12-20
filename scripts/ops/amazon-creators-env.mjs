import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';

export function isUsableCredentialValue(value) {
  return typeof value === 'string' && /^[!-~]{1,4096}$/.test(value)
    && !/^\[(?:encrypted|sensitive)\]$/i.test(value);
}

export function readAmazonField(field) {
  return execFileSync(join(homedir(), '.local/bin/icloud-keychain'),
    ['get', '--sync', '--raw', 'amazon-creators.' + field, 'shared-us'],
    { encoding: 'utf8', timeout: 5000, maxBuffer: 8192, stdio: ['ignore', 'pipe', 'ignore'] });
}

// Never combine an explicit credential with half of a synced pair.
export function hydrateLocalAmazonCreatorsEnv(env = process.env, read = readAmazonField) {
  const id = 'AMAZON_CREATORS_CREDENTIAL_ID';
  const secret = 'AMAZON_CREATORS_CREDENTIAL_SECRET';
  const version = 'AMAZON_CREATORS_CREDENTIAL_VERSION';
  if (isUsableCredentialValue(env[id]) || isUsableCredentialValue(env[secret])
      || env.STUPID_GIFTS_OPERATOR_MODE === 'hosted' || env.CI) return false;
  try {
    const values = {
      [id]: read('credential-id'),
      [secret]: read('credential-secret'),
      [version]: read('version'),
      AMAZON_ASSOCIATE_TAG: isUsableCredentialValue(env.AMAZON_ASSOCIATE_TAG)
        ? env.AMAZON_ASSOCIATE_TAG : read('associate-tag'),
    };
    if (!Object.values(values).every(isUsableCredentialValue)
        || !/^[23]\.[123]$/.test(values[version])
        || (isUsableCredentialValue(env[version]) && env[version] !== values[version])) return false;
    Object.assign(env, values);
    return true;
  } catch {
    return false;
  }
}
