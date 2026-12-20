import type { Product } from './types';

function etsyHeader(): string {
  const key = process.env.ETSY_API_KEY;
  const secret = process.env.ETSY_SHARED_SECRET;
  if (key && secret) return key + ':' + secret;
  if (key && !secret && /^[^:]+:[^:]+$/.test(key)) return key;
  if (key || secret || process.platform !== 'darwin' || process.env.CI) {
    throw new Error('Incomplete Etsy credentials');
  }
  const read = (service: string) => {
    const value = process.getBuiltinModule('node:child_process')!.execFileSync(
      process.getBuiltinModule('node:os')!.homedir() + '/.local/bin/icloud-keychain',
      ['get', '--sync', '--raw', service, 'goose.gifts'],
      { encoding: 'utf8', timeout: 5000, maxBuffer: 8192, stdio: ['ignore', 'pipe', 'ignore'] },
    );
    if (!/^[!-~]{1,4096}$/.test(value) || value.includes(':')) throw new Error('Invalid Etsy item');
    return value;
  };
  return read('etsy.api-key') + ':' + read('etsy.shared-secret');
}

interface EtsySearchParams {
  keywords: string;
  minPrice: number;
  maxPrice: number;
}

interface EtsyListing {
  listing_id: number;
  title: string;
  description: string;
  price: {
    amount: number;
    divisor: number;
    currency_code: string;
  };
  url: string;
  images: Array<{
    url_570xN: string;
    url_fullxfull: string;
  }>;
}

export async function searchEtsyProducts(
  params: EtsySearchParams
): Promise<Product[]> {
  const searchParams = new URLSearchParams({
    keywords: params.keywords,
    sort_on: 'score',
    sort_order: 'down',
    limit: '50',
    offset: '0',
  });

  const url = `https://api.etsy.com/v3/application/listings/active?${searchParams}`;

  try {
    const response = await fetch(url, {
      headers: {
        'x-api-key': etsyHeader(),
      },
    });

    if (!response.ok) {
      console.error('Etsy API error:', response.status);
      return [];
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      return [];
    }

    // Generate affiliate links for products
    const products = await Promise.all(
      data.results.map(async (listing: EtsyListing) => {
        const affiliateUrl = await generateAwinAffiliateLink(listing.url);

        if (!affiliateUrl) {
          return null;
        }

        return {
          id: `etsy-${listing.listing_id}`,
          title: listing.title,
          price: listing.price.amount / listing.price.divisor,
          currency: listing.price.currency_code,
          imageUrl: listing.images?.[0]?.url_570xN || listing.images?.[0]?.url_fullxfull || '',
          affiliateUrl,
          source: 'etsy' as const,
        };
      })
    );

    return products.filter((product): product is Product => Boolean(product?.imageUrl && product.affiliateUrl));
  } catch {
    console.error('Etsy credentials or search unavailable');
    return [];
  }
}

export async function generateAwinAffiliateLink(
  etsyProductUrl: string
): Promise<string | null> {
  if (!process.env.AWIN_PUBLISHER_ID || !process.env.AWIN_API_TOKEN) {
    return null; // Return null if Awin not configured
  }

  const endpoint = `https://api.awin.com/publishers/${process.env.AWIN_PUBLISHER_ID}/linkbuilder/generate`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.AWIN_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        advertiserId: parseInt(process.env.AWIN_ADVERTISER_ID || '6220'),
        destinationUrl: etsyProductUrl,
        parameters: {
          campaign: 'funny_gifts',
          clickref: extractListingId(etsyProductUrl),
        },
      }),
    });

    if (!response.ok) {
      console.error('Awin API error:', response.status);
      return null;
    }

    const data = await response.json();
    return data.url || null;
  } catch (error) {
    console.error('Awin link generation error:', error);
    return null;
  }
}

function extractListingId(etsyUrl: string): string {
  const match = etsyUrl.match(/listing\/(\d+)/);
  return match ? match[1] : '';
}

// Search with multiple keyword strategies
export async function searchMultipleStrategiesEtsy(
  baseKeywords: string,
  minPrice: number,
  maxPrice: number
): Promise<Product[]> {
  const keywordStrategies = [
    `${baseKeywords} funny`,
    `${baseKeywords} personalized`,
    `${baseKeywords} quirky handmade`,
    `${baseKeywords} humorous custom`,
  ];

  const searchPromises = keywordStrategies.map(keywords =>
    searchEtsyProducts({ keywords, minPrice, maxPrice })
  );

  try {
    const results = await Promise.all(searchPromises);
    const allProducts = results.flat();

    // Remove duplicates by ID
    const uniqueProducts = Array.from(
      new Map(allProducts.map(p => [p.id, p])).values()
    );

    return scoreAndSortEtsyProducts(uniqueProducts);
  } catch (error) {
    console.error('Multi-strategy Etsy search error:', error);
    return [];
  }
}

function scoreAndSortEtsyProducts(products: Product[]): Product[] {
  const humorKeywords = [
    'funny', 'hilarious', 'humor', 'sarcastic', 'witty',
    'quirky', 'unique', 'weird', 'novelty', 'gag', 'silly'
  ];

  return products
    .map(product => {
      let score = 0;
      const title = product.title.toLowerCase();

      humorKeywords.forEach(keyword => {
        if (title.includes(keyword)) score += 3;
      });

      if (title.includes('handmade')) score += 2;
      if (title.includes('personalized') || title.includes('custom')) score += 2;

      return { ...product, score };
    })
    .sort((a, b) => (b as Product & { score: number }).score - (a as Product & { score: number }).score)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    .map(({ score: _score, ...product }) => product);
}
