import { getNepseMarketStatus } from "./marketStatus";
import { mockNepseStocks } from "./mockStocks";

const now = () => new Date().toISOString();

export const mockSummary = {
	turnover: 1854300000,
	tradedShares: 4263000,
	totalTransactions: 48760,
	totalScripsTraded: 219,
	advancers: 104,
	decliners: 118,
	unchanged: 12,
	lastUpdated: now(),
};

export const mockLiveMarket = mockNepseStocks.map((stock) => ({
	symbol: stock.symbol,
	securityName: stock.name,
	companyName: stock.name,
	sectorName: stock.sector,
	ltp: stock.ltp,
	open: stock.open,
	high: stock.high,
	low: stock.low,
	previousClose: stock.previousClose,
	pointChange: stock.change,
	percentageChange: stock.percentChange,
	totalTradeQuantity: stock.volume,
	lastUpdated: now(),
}));

export const mockPriceVolume = mockNepseStocks.map((stock) => ({
	symbol: stock.symbol,
	securityName: stock.name,
	ltp: stock.ltp,
	volume: stock.volume,
	amount: Number((stock.ltp * stock.volume).toFixed(2)),
	lastUpdated: now(),
}));

export const mockTopGainers = [...mockLiveMarket]
	.sort((a, b) => b.percentageChange - a.percentageChange)
	.slice(0, 10);

export const mockTopLosers = [...mockLiveMarket]
	.sort((a, b) => a.percentageChange - b.percentageChange)
	.slice(0, 10);

export const mockCompanyList = mockNepseStocks.map((stock, index) => ({
	id: index + 1,
	companyName: stock.name,
	symbol: stock.symbol,
	securityName: stock.name,
	status: "A",
	companyEmail: "",
	website: "",
	sectorName: stock.sector,
	regulatoryBody: "",
	instrumentType: "Equity",
}));

export const mockNepseIndex = [
	{
		index: "NEPSE",
		indexName: "NEPSE Index",
		currentValue: 2197.84,
		change: 18.24,
		percentageChange: 0.84,
		lastUpdated: now(),
	},
	{
		index: "SENSIND",
		indexName: "Sensitive Index",
		currentValue: 382.51,
		change: 2.12,
		percentageChange: 0.56,
		lastUpdated: now(),
	},
];

export const mockHealth = {
	status: "fallback",
	message: "Using local mock NEPSE data.",
};

export const mockMarketStatus = getNepseMarketStatus();
