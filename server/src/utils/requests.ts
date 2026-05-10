import {
	getHistory,
	getStock,
	searchStocks as searchNepseStocks,
} from "../services/nepse/marketData.service";

export const fetchStockData = async (symbol: string): Promise<any> => {
	return getStock(symbol);
};

export const fetchHistoricalStockData = async (
	symbol: string,
	period: "1d" | "5d" | "1m" | "6m" | "YTD" | "1y" | "all" = "1d",
): Promise<any> => {
	return getHistory(symbol, period);
};

export const searchStocks = async (query: string): Promise<any> => {
	return searchNepseStocks(query);
};
