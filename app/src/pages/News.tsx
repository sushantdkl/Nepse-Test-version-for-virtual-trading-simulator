import React from "react";
import { Box, Heading, Text } from "@chakra-ui/react";
import Newsfeed from "../components/Newsfeed";

export default function News() {
	return (
		<Box>
			<Heading size="lg">NEPSE News</Heading>
			<Text color="gray.500" mb={5}>
				Financial headlines for Nepal market learning and research
			</Text>
			<Newsfeed symbol="" />
		</Box>
	);
}
