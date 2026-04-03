/**
 * Extract a JSON object from LLM text that may contain markdown fences or prose.
 * Returns the parsed JSON object, or null if extraction fails.
 */
export function extractJSON<T = unknown>(text: string): T | null {
	const raw = extractJSONString(text);
	if (!raw) {
		return null;
	}
	try {
		return JSON.parse(raw) as T;
	} catch {
		return null;
	}
}

function extractJSONString(text: string): string | null {
	try {
		JSON.parse(text);
		return text;
	} catch {
		// continue
	}

	const fenceMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/);
	if (fenceMatch) {
		try {
			JSON.parse(fenceMatch[1]);
			return fenceMatch[1];
		} catch {
			// continue
		}
	}

	const start = text.indexOf('{');
	const end = text.lastIndexOf('}');
	if (start !== -1 && end > start) {
		const candidate = text.slice(start, end + 1);
		try {
			JSON.parse(candidate);
			return candidate;
		} catch {
			// give up
		}
	}

	return null;
}
