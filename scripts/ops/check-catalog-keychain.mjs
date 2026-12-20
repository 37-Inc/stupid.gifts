import { pathToFileURL } from 'node:url';
import { hydrateLocalAmazonCreatorsEnv, readAmazonField } from './amazon-creators-env.mjs';

// Never mix existing environment values with Keychain entries or return a secret.
export function checkCatalogKeychain(args, read = readAmazonField) {
  if (args.length) throw new Error('Usage: npm run catalog:keychain');
  const fields = {};
  if (!hydrateLocalAmazonCreatorsEnv(fields, read)
      || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/.test(fields.AMAZON_ASSOCIATE_TAG)) {
    throw new Error('Amazon Creators Keychain configuration unavailable or invalid');
  }
  return { amazonCreators: 'readable', fields: 4 };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(JSON.stringify(checkCatalogKeychain(process.argv.slice(2)))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
