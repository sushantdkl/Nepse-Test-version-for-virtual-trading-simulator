import { NepseStock } from "./types";

const now = () => new Date().toISOString();

const stock = (
	symbol: string,
	name: string,
	sector: string,
	ltp: number,
	previousClose: number,
	open: number,
	high: number,
	low: number,
	volume: number,
): NepseStock => {
	const change = Number((ltp - previousClose).toFixed(2));
	const percentChange =
		previousClose > 0 ? Number(((change / previousClose) * 100).toFixed(2)) : 0;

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
		lastUpdated: now(),
		source: "mock-nepse",
		isFallback: true,
		regularMarketPrice: ltp,
		regularMarketPreviousClose: previousClose,
		regularMarketChangePercent: percentChange,
	};
};

export const mockNepseStocks: NepseStock[] = [
	stock("NABIL", "Nabil Bank Limited", "Commercial Bank", 612.4, 604.2, 606, 618, 600.1, 183420),
	stock("NICA", "NIC Asia Bank Limited", "Commercial Bank", 472.1, 481.6, 480, 485, 468, 148900),
	stock("GBIME", "Global IME Bank Limited", "Commercial Bank", 236.8, 232.5, 233, 239.4, 230, 216700),
	stock("NMB", "NMB Bank Limited", "Commercial Bank", 254.7, 251.2, 252, 258.5, 249.3, 113000),
	stock("ADBL", "Agricultural Development Bank Limited", "Commercial Bank", 297.3, 300.8, 302, 303.5, 294.1, 86410),
	stock("SANIMA", "Sanima Bank Limited", "Commercial Bank", 302.6, 298.5, 299.2, 306, 297, 72880),
	stock("EBL", "Everest Bank Limited", "Commercial Bank", 701.5, 690.1, 692, 708, 686.4, 52250),
	stock("SCB", "Standard Chartered Bank Nepal Limited", "Commercial Bank", 575.2, 570.4, 572, 581, 568.2, 32400),
	stock("NTC", "Nepal Doorsanchar Company Limited", "Others", 912.9, 925, 924, 929.5, 907.1, 45020),
	stock("NIFRA", "Nepal Infrastructure Bank Limited", "Investment", 235.4, 229.1, 230, 238.8, 227.5, 296000),
	stock("CIT", "Citizen Investment Trust", "Investment", 2210, 2175, 2188, 2235, 2162, 18760),
	stock("NRIC", "Nepal Reinsurance Company Limited", "Non-Life Insurance", 792.2, 780.4, 784, 800, 776.3, 98400),
	stock("NLIC", "Nepal Life Insurance Company Limited", "Life Insurance", 646.5, 655.7, 656, 660.2, 642, 47630),
	stock("SHIVM", "Shivam Cements Limited", "Manufacturing", 533.8, 520, 522, 540.5, 519, 152200),
	stock("HDL", "Himalayan Distillery Limited", "Manufacturing", 1510, 1488, 1496, 1532, 1475, 26720),
	stock("UPPER", "Upper Tamakoshi Hydropower Limited", "Hydropower", 194.6, 188.2, 189, 198.5, 186.3, 330500),
	stock("CHCL", "Chilime Hydropower Company Limited", "Hydropower", 448.1, 441.6, 443, 452.7, 439.5, 59500),
	stock("API", "Api Power Company Limited", "Hydropower", 243.3, 238.7, 239.1, 247.8, 236.9, 217300),
	stock("HIDCL", "Hydroelectricity Investment and Development Company Limited", "Hydropower", 208.4, 211, 210.2, 213, 205.5, 260400),
	stock("JBBL", "Jyoti Bikas Bank Limited", "Development Bank", 334.2, 328.1, 330, 338.5, 326.5, 101700),
];

export const getMockStock = (symbol: string): NepseStock | undefined =>
	mockNepseStocks.find((item) => item.symbol === symbol.toUpperCase());

export const getKnownSector = (symbol: string): string =>
	getMockStock(symbol)?.sector || "NEPSE Listed";
