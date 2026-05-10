import axios from "axios";
import NodeCache from "node-cache";
import { getNepseMarketStatus } from "./marketStatus";
import {
	mockCompanyList,
	mockHealth,
	mockLiveMarket,
	mockNepseIndex,
	mockPriceVolume,
	mockSummary,
	mockTopGainers,
	mockTopLosers,
} from "./mockNepseData";
import { getKnownSector, getMockStock, mockNepseStocks } from "./mockStocks";
import {
	NepseHistoricalPoint,
	NepseInsight,
	NepseMarketStatus,
	NepseStock,
} from "./types";

export type NepseSourceStatus = "live" | "cached" | "fallback" | "unavailable";

export interface NepseServiceResult<T> {
	success: boolean;
	source: NepseSourceStatus;
	data: T;
	lastUpdated: string;
	error?: string;
}

const restBaseUrl = () =>
	(
		process.env.NEPSE_REST_BASE_URL ||
		process.env.NEPSE_API_URL ||
		"https://nepseapi.surajrimal.dev"
	).replace(/\/$/, "");

const cacheTtlSeconds = Number(
	process.env.NEPSE_CACHE_TTL_SECONDS || process.env.MARKET_CACHE_TTL_SECONDS || 30,
);
const requestTimeoutMs = Number(process.env.NEPSE_API_TIMEOUT_MS || 8000);
const cache = new NodeCache({ stdTTL: cacheTtlSeconds });
let lastApiAvailable: boolean | null = null;

export const getNepseApiAvailability = () => lastApiAvailable;

const forceMock = () =>
	(process.env.ENABLE_MOCK_NEPSE_DATA || "false").toLowerCase() === "true";

const asNumber = (value: unknown, fallback = 0): number => {
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string") {
		const parsed = Number(value.replace(/,/g, "").replace(/%/g, "").trim());
		if (Number.isFinite(parsed)) return parsed;
	}
	return fallback;
};

const firstDefined = (...values: unknown[]): unknown =>
	values.find((value) => value !== undefined && value !== null && value !== "");

const extractArray = (payload: any): any[] => {
	const candidates = [
		payload,
		payload?.data,
		payload?.data?.data,
		payload?.result,
		payload?.results,
		payload?.items,
		payload?.content,
		payload?.liveMarket,
		payload?.priceVolume,
		payload?.companyList,
		payload?.topGainers,
		payload?.topLosers,
		payload?.indices,
	];
	return candidates.find((candidate) => Array.isArray(candidate)) || [];
};

const buildUrl = (path: string) => `${restBaseUrl()}${path.startsWith("/") ? "" : "/"}${path}`;

const fallbackResult = <T>(
	data: T,
	source: NepseSourceStatus,
	error?: string,
): NepseServiceResult<T> => ({
	success: source !== "unavailable",
	source,
	data,
	lastUpdated: new Date().toISOString(),
	...(error ? { error } : {}),
});

const requestEndpoint = async <Raw, T>(
	key: string,
	path: string,
	fallbackData: T,
	normalize: (payload: Raw) => T,
): Promise<NepseServiceResult<T>> => {
	if (forceMock()) {
		return fallbackResult(fallbackData, "fallback");
	}

	const cached = cache.get<NepseServiceResult<T>>(key);

	try {
		const response = await axios.get<Raw>(buildUrl(path), {
			timeout: requestTimeoutMs,
			headers: { Accept: "application/json" },
		});
		const result: NepseServiceResult<T> = {
			success: true,
			source: "live",
			data: normalize(response.data),
			lastUpdated: new Date().toISOString(),
		};
		cache.set(key, result, cacheTtlSeconds);
		lastApiAvailable = true;
		return result;
	} catch (error: any) {
		lastApiAvailable = false;
		const message = error?.message || "NEPSE API request failed";
		if (cached) {
			return {
				...cached,
				source: "cached",
				error: message,
			};
		}
		return fallbackResult(fallbackData, "fallback", message);
	}
};

export const normalizeStock = (payload: any, fallbackSymbol?: string): NepseStock => {
	const symbol = String(
		firstDefined(
			payload?.symbol,
			payload?.securitySymbol,
			payload?.scrip,
			payload?.stockSymbol,
			payload?.id,
			fallbackSymbol,
		) || "",
	).toUpperCase();
	const fallback = getMockStock(symbol);
	const name = String(
		firstDefined(
			payload?.name,
			payload?.companyName,
			payload?.company_name,
			payload?.securityName,
			payload?.longName,
			fallback?.name,
			symbol,
		),
	);
	const previousClose = asNumber(
		firstDefined(
			payload?.previousClose,
			payload?.prevClose,
			payload?.previousClosePrice,
			payload?.regularMarketPreviousClose,
			payload?.previousClosing,
			payload?.yesterdayClosingPrice,
		),
		fallback?.previousClose || 0,
	);
	const ltp = asNumber(
		firstDefined(
			payload?.ltp,
			payload?.lastTradedPrice,
			payload?.lastTransactionPrice,
			payload?.currentPrice,
			payload?.price,
			payload?.regularMarketPrice,
			payload?.close,
		),
		fallback?.ltp || previousClose,
	);
	const open = asNumber(firstDefined(payload?.open, payload?.openPrice), fallback?.open || ltp);
	const high = asNumber(firstDefined(payload?.high, payload?.highPrice), fallback?.high || ltp);
	const low = asNumber(firstDefined(payload?.low, payload?.lowPrice), fallback?.low || ltp);
	const volume = asNumber(
		firstDefined(
			payload?.volume,
			payload?.totalTradeQuantity,
			payload?.tradedQuantity,
			payload?.totalTradedQuantity,
			payload?.sharesTraded,
			payload?.quantity,
		),
		fallback?.volume || 0,
	);
	const change = asNumber(
		firstDefined(payload?.change, payload?.pointChange, payload?.regularMarketChange),
		Number((ltp - previousClose).toFixed(2)),
	);
	const percentChange = asNumber(
		firstDefined(
			payload?.percentChange,
			payload?.percentageChange,
			payload?.changePercent,
			payload?.regularMarketChangePercent,
			payload?.perChange,
		),
		previousClose > 0 ? Number(((change / previousClose) * 100).toFixed(2)) : 0,
	);
	const sector = String(
		firstDefined(
			payload?.sector,
			payload?.sectorName,
			fallback?.sector,
			getKnownSector(symbol),
		),
	);

	return {
		symbol,
		name,
		longName: name,
		sector,
		ltp,
		open,
		high,
		low,
		volume,
		change,
		percentChange,
		previousClose,
		lastUpdated: String(
			firstDefined(
				payload?.lastUpdated,
				payload?.last_updated,
				payload?.businessDate,
				payload?.updatedAt,
				new Date().toISOString(),
			),
		),
		source: "nepseapi.surajrimal.dev",
		regularMarketPrice: ltp,
		regularMarketPreviousClose: previousClose,
		regularMarketChangePercent: percentChange,
	};
};

const fallbackStocks = (): NepseStock[] =>
	mockNepseStocks.map((item) => ({
		...item,
		lastUpdated: new Date().toISOString(),
		isFallback: true,
		source: "fallback",
	}));

const normalizeStocksPayload = (payload: any): NepseStock[] => {
	const companies = extractArray(payload);
	return companies
		.map((item) => normalizeStock(item))
		.filter((stock) => stock.symbol && stock.ltp > 0);
};

const normalizeCompaniesPayload = (payload: any) =>
	extractArray(payload).map((item: any) => ({
		id: item.id,
		symbol: String(item.symbol || item.securitySymbol || "").toUpperCase(),
		companyName: item.companyName || item.securityName || item.name || "",
		securityName: item.securityName || item.companyName || item.name || "",
		status: item.status || "",
		sectorName: item.sectorName || item.sector || "NEPSE Listed",
		instrumentType: item.instrumentType || "Equity",
		website: item.website || "",
		regulatoryBody: item.regulatoryBody || "",
	}));

export const getRawHealth = () =>
	requestEndpoint("nepse:health", "/health", mockHealth, (payload: any) => payload);

export const getRawSummary = () =>
	requestEndpoint("nepse:summary", "/Summary", mockSummary, (payload: any) => payload);

export const getRawLiveMarket = () =>
	requestEndpoint(
		"nepse:live",
		"/LiveMarket",
		fallbackStocks(),
		(payload: any) => {
			const normalized = normalizeStocksPayload(payload);
			return normalized.length ? normalized : fallbackStocks();
		},
	);

export const getRawPriceVolume = () =>
	requestEndpoint(
		"nepse:price-volume",
		"/PriceVolume",
		mockPriceVolume,
		(payload: any) => extractArray(payload).length ? extractArray(payload) : payload,
	);

export const getRawTopGainers = () =>
	requestEndpoint(
		"nepse:top-gainers",
		"/TopGainers",
		mockTopGainers.map((item) => normalizeStock(item)),
		(payload: any) => normalizeStocksPayload(payload),
	);

export const getRawTopLosers = () =>
	requestEndpoint(
		"nepse:top-losers",
		"/TopLosers",
		mockTopLosers.map((item) => normalizeStock(item)),
		(payload: any) => normalizeStocksPayload(payload),
	);

export const getRawCompanies = () =>
	requestEndpoint(
		"nepse:companies",
		"/CompanyList",
		normalizeCompaniesPayload(mockCompanyList),
		normalizeCompaniesPayload,
	);

export const getRawIndex = () =>
	requestEndpoint(
		"nepse:index",
		"/NepseIndex",
		mockNepseIndex,
		(payload: any) => extractArray(payload).length ? extractArray(payload) : payload,
	);

export const validateStock = async (symbolInput: string) => {
	const symbol = symbolInput.toUpperCase();
	const result = await requestEndpoint(
		`nepse:validate:${symbol}`,
		`/validate/stock/${encodeURIComponent(symbol)}`,
		{ valid: !!getMockStock(symbol), symbol },
		(payload: any) => payload,
	);
	const data: any = result.data;
	const valid =
		data === true ||
		data?.valid === true ||
		data?.isValid === true ||
		data?.symbol?.toUpperCase?.() === symbol ||
		!!getMockStock(symbol);
	return { ...result, data: { ...data, valid, symbol } };
};

export const getStockSuggestions = async (symbolInput: string) => {
	const symbol = symbolInput.toUpperCase();
	const fallback = mockNepseStocks
		.filter(
			(stock) =>
				stock.symbol.includes(symbol) ||
				stock.name.toUpperCase().includes(symbol),
		)
		.slice(0, 10)
		.map((stock) => ({
			symbol: stock.symbol,
			name: stock.name,
			companyName: stock.name,
			sectorName: stock.sector,
		}));

	return requestEndpoint(
		`nepse:suggestions:${symbol}`,
		`/validate/suggestions/stock/${encodeURIComponent(symbol)}`,
		fallback,
		(payload: any) => extractArray(payload).length ? extractArray(payload) : payload,
	);
};

export const getStocks = async (): Promise<NepseStock[]> => {
	const result = await getRawLiveMarket();
	return result.data;
};

export const getStock = async (symbolInput: string): Promise<NepseStock> => {
	const symbol = symbolInput.toUpperCase();
	const [live, companies] = await Promise.all([getRawLiveMarket(), getRawCompanies()]);
	const liveStock = live.data.find((stock) => stock.symbol === symbol);
	if (liveStock) {
		return {
			...liveStock,
			isFallback: live.source === "fallback",
			source: live.source,
		};
	}

	const company = (companies.data as any[]).find((item) => item.symbol === symbol);
	if (company) {
		return normalizeStock(
			{
				symbol: company.symbol,
				companyName: company.companyName,
				securityName: company.securityName,
				sectorName: company.sectorName,
			},
			symbol,
		);
	}

	const fallback = getMockStock(symbol);
	if (fallback) return { ...fallback, isFallback: true, source: "fallback" };
	throw new Error("Stock symbol not found");
};

const periodPointCount = (period: string): number => {
	if (period === "1d") return 18;
	if (period === "5d") return 5;
	if (period === "1m") return 22;
	if (period === "6m") return 126;
	if (period === "1y") return 252;
	if (period === "all") return 420;
	return 90;
};

export const getHistory = async (
	symbolInput: string,
	period = "1m",
): Promise<NepseHistoricalPoint[]> => {
	const stock = await getStock(symbolInput);
	const count = periodPointCount(period);
	const seed = stock.symbol
		.split("")
		.reduce((sum, char) => sum + char.charCodeAt(0), 0);
	const points: NepseHistoricalPoint[] = [];
	const end = Date.now();
	const intervalMs = period === "1d" ? 15 * 60 * 1000 : 24 * 60 * 60 * 1000;
	let close = Math.max(stock.ltp * (1 - count * 0.0015), stock.ltp * 0.72);

	for (let i = 0; i < count; i++) {
		const wave = Math.sin((seed + i) / 4) * 0.012;
		const drift = stock.percentChange / 100 / Math.max(count, 1);
		const open = close;
		close = Math.max(1, close * (1 + wave + drift));
		const high = Math.max(open, close) * (1 + Math.abs(wave) * 0.8);
		const low = Math.min(open, close) * (1 - Math.abs(wave) * 0.7);
		points.push({
			timestamp: end - (count - i - 1) * intervalMs,
			open: Number(open.toFixed(2)),
			high: Number(high.toFixed(2)),
			low: Number(low.toFixed(2)),
			close: Number(close.toFixed(2)),
			volume: Math.round(stock.volume * (0.45 + ((seed + i) % 9) / 10)),
			isFallback: true,
		});
	}

	if (points.length) {
		points[points.length - 1].close = stock.ltp;
		points[points.length - 1].high = Math.max(points[points.length - 1].high, stock.high);
		points[points.length - 1].low = Math.min(points[points.length - 1].low, stock.low);
	}

	return points;
};

export const getMarketStatus = async (): Promise<NepseMarketStatus> => {
	const marketStatus = getNepseMarketStatus();
	const apiStatus = await getRawHealth();
	return {
		...marketStatus,
		source: apiStatus.source,
		message:
			apiStatus.source === "live" || apiStatus.source === "cached"
				? marketStatus.message
				: "NEPSE API is unavailable; fallback market data is active.",
	};
};

export const searchStocks = async (query: string): Promise<any[]> => {
	const normalizedQuery = query.trim().toUpperCase();
	const [companies, live] = await Promise.all([getRawCompanies(), getRawLiveMarket()]);
	const bySymbol = new Map(live.data.map((stock) => [stock.symbol, stock]));
	const source = (companies.data as any[]).length ? (companies.data as any[]) : fallbackStocks();
	return source
		.filter((item: any) => {
			const symbol = String(item.symbol || "").toUpperCase();
			const name = String(item.companyName || item.securityName || item.name || "").toUpperCase();
			const sector = String(item.sectorName || item.sector || "").toUpperCase();
			return symbol.includes(normalizedQuery) || name.includes(normalizedQuery) || sector.includes(normalizedQuery);
		})
		.slice(0, 12)
		.map((item: any) => {
			const symbol = String(item.symbol || "").toUpperCase();
			const liveStock = bySymbol.get(symbol);
			return {
				symbol,
				longname: item.companyName || item.securityName || liveStock?.name || symbol,
				longName: item.companyName || item.securityName || liveStock?.name || symbol,
				name: item.companyName || item.securityName || liveStock?.name || symbol,
				sector: item.sectorName || liveStock?.sector || "NEPSE Listed",
				quoteType: "EQUITY",
			};
		});
};

export const getInsight = async (symbol: string): Promise<NepseInsight> => {
	const [stock, history, allStocks] = await Promise.all([
		getStock(symbol),
		getHistory(symbol, "6m"),
		getStocks(),
	]);
	const closes = history.map((point) => point.close).filter((close) => close > 0);
	const recent = closes.slice(-20);
	const prior = closes.slice(-40, -20);
	const recentAverage =
		recent.reduce((sum, close) => sum + close, 0) / Math.max(recent.length, 1);
	const priorAverage =
		prior.reduce((sum, close) => sum + close, 0) / Math.max(prior.length, 1);
	const priceTrendScore =
		priorAverage > 0 ? ((recentAverage - priorAverage) / priorAverage) * 100 : 0;
	const returns = recent
		.slice(1)
		.map((close, index) => ((close - recent[index]) / recent[index]) * 100);
	const averageReturn =
		returns.reduce((sum, value) => sum + value, 0) / Math.max(returns.length, 1);
	const volatility =
		returns.reduce((sum, value) => sum + Math.pow(value - averageReturn, 2), 0) /
		Math.max(returns.length, 1);
	const sectorStocks = allStocks.filter((item) => item.sector === stock.sector);
	const sectorMovement =
		sectorStocks.reduce((sum, item) => sum + item.percentChange, 0) /
		Math.max(sectorStocks.length, 1);
	const volumeTrendScore =
		stock.volume > 0 && history.length > 10
			? stock.volume /
				Math.max(
					history.slice(-10).reduce((sum, point) => sum + point.volume, 0) / 10,
					1,
				)
			: 1;
	const score = Number(
		Math.max(
			-100,
			Math.min(
				100,
				priceTrendScore * 8 + sectorMovement * 4 + (volumeTrendScore - 1) * 20,
			),
		).toFixed(1),
	);

	return {
		symbol: stock.symbol,
		overall: score > 12 ? "Bullish" : score < -12 ? "Bearish" : "Neutral",
		score,
		warning:
			"This prediction is for learning purposes only and is not financial advice.",
		factors: {
			priceTrend:
				priceTrendScore > 1
					? "Recent price trend is improving."
					: priceTrendScore < -1
						? "Recent price trend is weakening."
						: "Recent price trend is mostly sideways.",
			volumeTrend:
				volumeTrendScore > 1.15
					? "Volume is running above its recent average."
					: volumeTrendScore < 0.85
						? "Volume is below its recent average."
						: "Volume is near its recent average.",
			volatility:
				volatility > 6
					? "Volatility is elevated."
					: volatility > 2
						? "Volatility is moderate."
						: "Volatility is low.",
			sectorMovement:
				sectorMovement > 0.4
					? `${stock.sector} sector is positive today.`
					: sectorMovement < -0.4
						? `${stock.sector} sector is under pressure today.`
						: `${stock.sector} sector is flat today.`,
			newsSentiment:
				"News sentiment is neutral unless a configured news provider supplies sentiment.",
		},
		lastUpdated: new Date().toISOString(),
	};
};

export const clearMarketCache = () => cache.flushAll();
