import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export type DealCategory = 'Tecnología' | 'Moda' | 'Hogar' | 'Deportes' | 'Belleza' | 'General';

export type DailyDealItem = {
  id: string;
  title: string;
  store: string;
  storeBadgeColor: string;
  category: DealCategory;
  priceText: string;
  originalPriceText?: string;
  discountBadge?: string;
  imageUrl?: string;
  url: string;
  publishedAtIso: string;
  estimatedWeightLb: number;
  source: 'live' | 'curated';
};

const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hora
let dealsCache: { payload: { success: true; updatedAtIso: string; isLive: boolean; deals: DailyDealItem[] }; expiresAt: number } | null = null;

type StoreRule = {
  name: string;
  color: string;
  patterns: RegExp[];
};

const RECOGNIZED_STORES: StoreRule[] = [
  { name: 'Amazon', color: '#FF9900', patterns: [/\bamazon\b/i] },
  { name: 'Walmart', color: '#0071CE', patterns: [/\bwalmart\b/i] },
  { name: 'Best Buy', color: '#0046BE', patterns: [/\bbest\s*buy\b/i] },
  { name: 'Target', color: '#CC0000', patterns: [/\btarget\b/i] },
  { name: 'Nike', color: '#111827', patterns: [/\bnike\b/i] },
  { name: 'Adidas', color: '#0F172A', patterns: [/\badidas\b/i] },
  { name: 'Apple', color: '#334155', patterns: [/\bapple\b/i, /\bairpods\b/i, /\bipad\b/i, /\bmacbook\b/i] },
  { name: 'Home Depot', color: '#F96302', patterns: [/\bhome\s*depot\b/i] },
  { name: "Lowe's", color: '#004990', patterns: [/\blowe'?s\b/i] },
  { name: "Macy's", color: '#E21A2C', patterns: [/\bmacy'?s\b/i] },
  { name: 'Sephora', color: '#18181B', patterns: [/\bsephora\b/i] },
  { name: 'Ulta', color: '#EC4899', patterns: [/\bulta\b/i] },
  { name: 'eBay', color: '#0064D2', patterns: [/\bebay\b/i] },
  { name: 'Newegg', color: '#F59E0B', patterns: [/\bnewegg\b/i] },
  { name: 'B&H Photo', color: '#0B2737', patterns: [/\bb&h\b/i, /\bbhphotovideo\b/i] },
  { name: 'Costco', color: '#E31837', patterns: [/\bcostco\b/i] },
  { name: 'Nordstrom', color: '#1E293B', patterns: [/\bnordstrom\b/i] },
  { name: 'Coach Outlet', color: '#7C2D12', patterns: [/\bcoach\b/i] },
  { name: 'Under Armour', color: '#111827', patterns: [/\bunder\s*armour\b/i] },
  { name: 'Puma', color: '#111827', patterns: [/\bpuma\b/i] },
  { name: 'Samsung', color: '#1428A0', patterns: [/\bsamsung\b/i] },
  { name: 'Sony', color: '#0F172A', patterns: [/\bsony\b/i] },
  { name: 'Dell', color: '#007DB8', patterns: [/\bdell\b/i] },
  { name: 'Lenovo', color: '#E2231A', patterns: [/\blenovo\b/i] },
  { name: 'Gap / Old Navy', color: '#1E3A8A', patterns: [/\bold\s*navy\b/i, /\bgap\b/i] },
];

const EXCLUDED_PATTERN =
  /\b(ymmv|in[-\s]?store\s*only|local\s*pickup\s*only|pickup\s*only|gift\s*card|egift|subscription|streaming|hulu|peacock|paramount\+|siriusxm|insurance|credit\s*card|bank\s*bonus|restaurant|burger|pizza|taco|starbucks|doordash|ubereats|grubhub|instacart|airline|hotel|flight|tire\s*installation|oil\s*change|grocery\s*delivery)\b/i;

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectStore(text: string): StoreRule | null {
  for (const rule of RECOGNIZED_STORES) {
    if (rule.patterns.some(rx => rx.test(text))) {
      return rule;
    }
  }
  return null;
}

function detectCategoryAndWeight(text: string): { category: DealCategory; weightLb: number } {
  const lower = text.toLowerCase();
  if (
    /\b(laptop|macbook|ipad|tablet|iphone|galaxy|pixel|headphone|earbud|airpods|ssd|nvme|monitor|tv|oled|router|keyboard|mouse|speaker|camera|playstation|ps5|xbox|nintendo|switch|watch|garmin|charger|power\s*bank|usb|gpu|rtx|cpu|intel|ryzen|bluetooth)\b/.test(
      lower
    )
  ) {
    const heavy = /\b(tv|oled|monitor|desktop|printer|playstation|ps5|xbox)\b/.test(lower);
    const medium = /\b(laptop|macbook|tablet|ipad|speaker|camera)\b/.test(lower);
    return { category: 'Tecnología', weightLb: heavy ? 8 : medium ? 3 : 1 };
  }
  if (
    /\b(shoe|sneaker|boot|hoodie|jacket|shirt|t-shirt|jeans|pants|dress|sock|backpack|bag|wallet|sunglass|hat|cap|apparel|nike|adidas|puma|under armour|levi|coach|polo|crocs|sandal)\b/.test(
      lower
    )
  ) {
    const shoes = /\b(shoe|sneaker|boot|jacket|backpack)\b/.test(lower);
    return { category: 'Moda', weightLb: shoes ? 2 : 1 };
  }
  if (
    /\b(serum|perfume|cologne|makeup|lipstick|shampoo|skincare|cream|lotion|sephora|ulta|fragrance|hair\s*dryer|dyson\s*airwrap|razor|toothbrush)\b/.test(
      lower
    )
  ) {
    return { category: 'Belleza', weightLb: 1 };
  }
  if (
    /\b(dumbbell|treadmill|bike|golf|tent|camping|cooler|yeti|stanley|tumbler|bottle|fitness|yoga|protein|creatine|running|soccer|basketball|kayak)\b/.test(
      lower
    )
  ) {
    return { category: 'Deportes', weightLb: 2 };
  }
  if (
    /\b(vacuum|air\s*fryer|coffee|espresso|blender|kitchen|cookware|pan|knife|pillow|sheet|blanket|towel|drill|dewalt|milwaukee|makita|tool|lamp|chair|desk|storage|organizer|lego|toy)\b/.test(
      lower
    )
  ) {
    const heavy = /\b(vacuum|air\s*fryer|espresso|cookware|chair|desk)\b/.test(lower);
    return { category: 'Hogar', weightLb: heavy ? 6 : 2 };
  }
  return { category: 'General', weightLb: 2 };
}

function extractPriceInfo(title: string): { priceText: string; originalPriceText?: string; discountBadge?: string } {
  const prices = title.match(/\$\d[\d,]*(?:\.\d{1,2})?/g) || [];
  const pctMatch = title.match(/\b(\d{1,2})%\s*off\b/i);
  const priceText = prices[0] || 'Oferta del día';
  const originalPriceText = prices.length >= 2 && prices[1] !== prices[0] ? prices[1] : undefined;
  const discountBadge = pctMatch ? `-${pctMatch[1]}% OFF` : undefined;
  return { priceText, originalPriceText, discountBadge };
}

function extractImageFromItem(rawItemXml: string): string | undefined {
  const patterns = [
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["']/i,
    /<img[^>]+src=["']([^"']+)["']/i,
    /src=&quot;(https?:\/\/[^&]+)&quot;/i,
  ];
  for (const rx of patterns) {
    const m = rawItemXml.match(rx);
    if (m && m[1]) {
      const candidate = m[1].replace(/&amp;/g, '&').trim();
      if (
        /^https?:\/\//i.test(candidate) &&
        !/pixel|tracker|1x1|doubleclick|feedburner|avatar|spacer/i.test(candidate)
      ) {
        return candidate;
      }
    }
  }
  return undefined;
}

function parseRssFeed(xml: string, prefix: string): DailyDealItem[] {
  const items: DailyDealItem[] = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];

  for (let i = 0; i < itemMatches.length; i++) {
    const raw = itemMatches[i];
    const titleMatch = raw.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = raw.match(/<link>([\s\S]*?)<\/link>/i);
    const pubDateMatch = raw.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
    const descMatch = raw.match(/<description>([\s\S]*?)<\/description>/i);

    const title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : '';
    const url = linkMatch ? decodeHtmlEntities(linkMatch[1]) : '';
    const descText = descMatch ? decodeHtmlEntities(descMatch[1]) : '';

    if (!title || title.length < 8 || !/^https?:\/\//i.test(url)) continue;

    const combined = `${title} ${descText}`;
    if (EXCLUDED_PATTERN.test(combined)) continue;

    const store = detectStore(combined);
    if (!store) continue;

    const { category, weightLb } = detectCategoryAndWeight(title);
    const { priceText, originalPriceText, discountBadge } = extractPriceInfo(title);
    const imageUrl = extractImageFromItem(raw);

    let publishedAtIso = new Date().toISOString();
    if (pubDateMatch && pubDateMatch[1]) {
      const parsedMs = Date.parse(decodeHtmlEntities(pubDateMatch[1]));
      if (!Number.isNaN(parsedMs)) {
        publishedAtIso = new Date(parsedMs).toISOString();
      }
    }

    // Limpiar título si es muy largo
    const cleanTitle = title.length > 110 ? `${title.slice(0, 107).trim()}...` : title;

    items.push({
      id: `${prefix}-${i}-${url.slice(-10).replace(/[^a-zA-Z0-9]/g, '')}`,
      title: cleanTitle,
      store: store.name,
      storeBadgeColor: store.color,
      category,
      priceText,
      originalPriceText,
      discountBadge,
      imageUrl,
      url,
      publishedAtIso,
      estimatedWeightLb: weightLb,
      source: 'live',
    });

    if (items.length >= 16) break;
  }

  return items;
}

async function fetchFeedWithTimeout(url: string, timeoutMs = 6500): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; JRSCargoDealsBot/1.0; +https://www.jrscargocr.com)',
        Accept: 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8',
      },
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function getCuratedFallbackDeals(): DailyDealItem[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: 'curated-amazon',
      title: "Amazon Today's Deals — Tecnología, hogar y ofertas relámpago con envío a Miami",
      store: 'Amazon',
      storeBadgeColor: '#FF9900',
      category: 'Tecnología',
      priceText: 'Hasta -50%',
      discountBadge: 'HOY',
      url: 'https://www.amazon.com/gp/goldbox',
      publishedAtIso: nowIso,
      estimatedWeightLb: 2,
      source: 'curated',
    },
    {
      id: 'curated-bestbuy',
      title: 'Best Buy Deal of the Day — Laptops, audífonos, accesorios Apple y gaming',
      store: 'Best Buy',
      storeBadgeColor: '#0046BE',
      category: 'Tecnología',
      priceText: 'Ofertas 24h',
      discountBadge: 'SOLO HOY',
      url: 'https://www.bestbuy.com/site/misc/deal-of-the-day/pcmcat248000050016.c?id=pcmcat248000050016',
      publishedAtIso: nowIso,
      estimatedWeightLb: 2,
      source: 'curated',
    },
    {
      id: 'curated-nike',
      title: 'Nike Sale USA — Tenis, ropa deportiva y lanzamientos con descuento',
      store: 'Nike',
      storeBadgeColor: '#111827',
      category: 'Moda',
      priceText: 'Hasta -40%',
      discountBadge: 'SALE',
      url: 'https://www.nike.com/w/sale-3yaep',
      publishedAtIso: nowIso,
      estimatedWeightLb: 2,
      source: 'curated',
    },
    {
      id: 'curated-walmart',
      title: 'Walmart Flash Deals — Hogar, juguetes, electrónica y herramientas',
      store: 'Walmart',
      storeBadgeColor: '#0071CE',
      category: 'Hogar',
      priceText: 'Flash Deals',
      discountBadge: 'FLASH',
      url: 'https://www.walmart.com/shop/deals/flash-deals',
      publishedAtIso: nowIso,
      estimatedWeightLb: 3,
      source: 'curated',
    },
    {
      id: 'curated-sephora',
      title: 'Sephora Beauty Offers — Perfumes, skincare y maquillaje original de EE. UU.',
      store: 'Sephora',
      storeBadgeColor: '#18181B',
      category: 'Belleza',
      priceText: 'Ofertas VIP',
      discountBadge: 'BELLEZA',
      url: 'https://www.sephora.com/sale',
      publishedAtIso: nowIso,
      estimatedWeightLb: 1,
      source: 'curated',
    },
    {
      id: 'curated-target',
      title: 'Target Top Deals — Artículos de hogar, cocina, moda y bebé',
      store: 'Target',
      storeBadgeColor: '#CC0000',
      category: 'Hogar',
      priceText: 'Top Deals',
      discountBadge: 'HOY',
      url: 'https://www.target.com/c/top-deals/-/N-4xw74',
      publishedAtIso: nowIso,
      estimatedWeightLb: 2,
      source: 'curated',
    },
  ];
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const force = searchParams.get('refresh') === '1';

    if (!force && dealsCache && dealsCache.expiresAt > Date.now()) {
      return NextResponse.json(dealsCache.payload, {
        headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
      });
    }

    const [slickXml, dealNewsXml] = await Promise.all([
      fetchFeedWithTimeout(
        'https://slickdeals.net/newsearch.php?mode=frontpage&searcharea=deals&searchin=first&rss=1'
      ),
      fetchFeedWithTimeout('https://www.dealnews.com/rss/'),
    ]);

    const slickDeals = slickXml ? parseRssFeed(slickXml, 'sd') : [];
    const dnDeals = dealNewsXml ? parseRssFeed(dealNewsXml, 'dn') : [];

    // Combinar y deduplicar por título normalizado
    const seen = new Set<string>();
    const combined: DailyDealItem[] = [];
    for (const item of [...slickDeals, ...dnDeals]) {
      const key = item.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 42);
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(item);
      if (combined.length >= 12) break;
    }

    const isLive = combined.length >= 4;
    const deals = isLive ? combined : [...combined, ...getCuratedFallbackDeals()].slice(0, 8);

    const payload = {
      success: true as const,
      updatedAtIso: new Date().toISOString(),
      isLive,
      deals,
    };

    dealsCache = {
      payload,
      expiresAt: Date.now() + CACHE_TTL_MS,
    };

    return NextResponse.json(payload, {
      headers: { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' },
    });
  } catch (err) {
    console.error('GET /api/daily-deals error:', err);
    return NextResponse.json({
      success: true,
      updatedAtIso: new Date().toISOString(),
      isLive: false,
      deals: getCuratedFallbackDeals(),
    });
  }
}
