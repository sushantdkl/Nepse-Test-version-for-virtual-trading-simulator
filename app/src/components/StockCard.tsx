import { Button, Card, CardBody, CardFooter } from "@chakra-ui/react";
import { Stat, StatLabel, StatNumber, StatHelpText } from "@chakra-ui/react";
import React from "react";
import { formatNpr } from "../utils/formatters";

export default function StockCard(props: any) {
	return (
		<Card className="StockCard">
			<CardBody>
				<Stat>
					<StatLabel>{props.symbol}</StatLabel>
					<StatNumber>{formatNpr(props.price)}</StatNumber>
					{props.count > 0 && (
						<StatHelpText>
							{props.count || 1} share{props.count > 1 ? "s" : ""} *{" "}
							{formatNpr(props.price)}
						</StatHelpText>
					)}
				</Stat>
			</CardBody>
			{props.showButtons && (
				<CardFooter>
					<Button size="sm" onClick={props.onBuy}>
						BUY
					</Button>
					<Button size="sm" onClick={props.onBuy}>
						SELL
					</Button>
				</CardFooter>
			)}
		</Card>
	);
}
