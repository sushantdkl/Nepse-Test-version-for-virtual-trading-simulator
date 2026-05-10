import axios from "axios";
import NodeCache from "node-cache";
import { NepseNewsItem } from "./types";

const cache = new NodeCache({ stdTTL: Number(process.env.NEWS_CACHE_TTL_SECONDS || 900) });

const fallbackNews = (symbol = ""): NepseNewsItem[] => {
	const tag = symbol ? `${symbol.toUpperCase()} ` : "";
	const now = new Date();
	const items = [
		{
			title: `${tag}NEPSE market watch: investors track liquidity, sector rotation, and quarterly earnings`,
			description:
				"Use live provider data and company disclosures to validate any trading idea before placing a simulated order.",
			source: "NEPSE Rocket Desk",
			sourceUrl: "https://www.nepalstock.com.np",
			symbols: symbol ? [symbol.toUpperCase()] : ["NEPSE"],
		},
		{
			title: "Hydropower, banking, insurance, and manufacturing sectors remain key watch areas",
			description:
				"The fallback news module is active. Configure NEWS_API_URL or your MDP news endpoint for live financial news.",
			source: "NEPSE Rocket Desk",
			sourceUrl: "https://www.nepalstock.com.np",
			symbols: symbol ? [symbol.toUpperCase()] : ["NABIL", "UPPER", "NRIC"],
		},
		{
			title: "Educational reminder: prediction signals are not financial advice",
			description:
				"Backtest ideas, study volume and volatility, and treat simulator results as learning material only.",
			source: "NEPSE Rocket Desk",
			sourceUrl: "https://www.sebon.gov.np",
			symbols: [],
		},
	];

	return items.map((item, index) => ({
		...item,
		publishedAt: new Date(now.getTime() - index * 60 * 60 * 1000).toISOString(),
		isFallback: true,
	}));
};

const normalizeNews = (payload: any, symbol = ""): NepseNewsItem[] => {
	const candidates = [
		payload,
		payload?.data,
		payload?.data?.data,
		payload?.articles,
		payload?.news,
		payload?.items,
		payload?.results,
	];
	const list = candidates.find((candidate) => Array.isArray(candidate)) || [];

	return list.map((item: any) => ({
		title: String(item.title || item.headline || item.name || "NEPSE update"),
		description: String(item.description || item.summary || item.content || ""),
		publishedAt: String(
			item.publishedAt || item.published_at || item.date || item.createdAt || new Date().toISOString(),
		),
		source: String(item.source?.name || item.source || item.publisher || "NEPSE News"),
		sourceUrl: String(item.sourceUrl || item.url || item.link || "https://www.nepalstock.com.np"),
		symbols: Array.isArray(item.symbols)
			? item.symbols
			: symbol
				? [symbol.toUpperCase()]
				: [],
	}));
};

export const getNepseNews = async (symbol = ""): Promise<NepseNewsItem[]> => {
	const normalizedSymbol = symbol.toUpperCase();
	const cacheKey = `news:${normalizedSymbol || "market"}`;
	if (cache.has(cacheKey)) return cache.get(cacheKey) as NepseNewsItem[];

	try {
		if (!process.env.NEWS_API_URL) throw new Error("NEWS_API_URL is not configured");
		const url = process.env.NEWS_API_URL.replace(
			"{symbol}",
			encodeURIComponent(normalizedSymbol),
		);
		const response = await axios.get(url, {
			timeout: Number(process.env.NEWS_API_TIMEOUT_MS || 8000),
			headers: {
				"Content-Type": "application/json",
				...(process.env.NEWS_API_KEY ? { ApiKey: process.env.NEWS_API_KEY } : {}),
				...(process.env.NEWS_API_SECRET
					? { ApiSecret: process.env.NEWS_API_SECRET }
					: {}),
			},
		});
		const news = normalizeNews(response.data, normalizedSymbol);
		if (news.length === 0) throw new Error("News provider returned no articles");
		cache.set(cacheKey, news);
		return news;
	} catch (error) {
		const news = fallbackNews(normalizedSymbol);
		cache.set(cacheKey, news, 300);
		return news;
	}
};
