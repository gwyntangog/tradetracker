import "server-only";

export type SealedProduct = {
  id: string;
  name: string;
  set?: string;
  image?: string;
};

export type SealedSearchResult = {
  products: SealedProduct[];
  total: number;
  error?: string;
};

type TcgApiProduct = {
  id?: number | string;
  name?: string;
  set_name?: string;
  image_url?: string;
  product_type?: string;
};

type TcgApiSearchResponse = {
  data?: TcgApiProduct[];
  meta?: { total?: number };
  error?: { message?: string };
};

const SEARCH_LIMIT = 50;
const cache = new Map<string, { expires: number; result: SealedSearchResult }>();

export async function searchSealedProducts(
  query: string,
): Promise<SealedSearchResult> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return { products: [], total: 0 };

  const apiKey = process.env.TCGAPI_KEY?.trim();
  if (!apiKey) {
    return {
      products: [],
      total: 0,
      error: "Sealed product search is paused for now.",
    };
  }

  const cached = cache.get(trimmed.toLowerCase());
  if (cached && cached.expires > Date.now()) return cached.result;

  const url = new URL("https://api.tcgapi.dev/v1/search");
  url.searchParams.set("q", trimmed);
  url.searchParams.set("game", "pokemon");
  url.searchParams.set("type", "Sealed Products");
  url.searchParams.set("per_page", String(SEARCH_LIMIT));

  const response = await fetch(url, {
    headers: { "X-API-Key": apiKey },
    cache: "no-store",
  });

  if (response.status === 401 || response.status === 402) {
    return {
      products: [],
      total: 0,
      error: "The TCG API key was rejected. Check TCGAPI_KEY and try again.",
    };
  }

  if (response.status === 429) {
    return {
      products: [],
      total: 0,
      error: "Sealed product search hit today's request limit. Try again later.",
    };
  }

  if (!response.ok) {
    return {
      products: [],
      total: 0,
      error: "Could not search sealed products.",
    };
  }

  const payload = (await response.json()) as TcgApiSearchResponse;
  const products = (payload.data ?? [])
    .filter((product) => product.product_type === "Sealed Products" || !product.product_type)
    .map((product) => ({
      id: String(product.id ?? ""),
      name: product.name?.trim() || "Sealed product",
      set: product.set_name?.trim() || undefined,
      image: product.image_url?.trim() || undefined,
    }))
    .filter((product) => product.id);

  const result = {
    products,
    total: payload.meta?.total ?? products.length,
  };
  cache.set(trimmed.toLowerCase(), {
    expires: Date.now() + 5 * 60 * 1000,
    result,
  });
  return result;
}
