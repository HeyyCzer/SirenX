/**
 * Formats a number as a plain decimal string, never using scientific notation.
 * e.g. 1e-11 -> "0.00000000001", 1.5e21 -> "1500000000000000000000"
 */
export const toPlainDecimal = (value: number | string): string => {
	const str = String(value);
	const match = /^(-?)(\d+)(?:\.(\d+))?e([+-]?\d+)$/i.exec(str);
	if (!match) return str;

	const [, sign, intPart, fracPart = "", expStr] = match;
	const exponent = Number(expStr);
	const digits = intPart + fracPart;
	const pointIndex = intPart.length + exponent;

	if (pointIndex <= 0) {
		return `${sign}0.${"0".repeat(-pointIndex)}${digits}`;
	}
	if (pointIndex >= digits.length) {
		return `${sign}${digits}${"0".repeat(pointIndex - digits.length)}`;
	}
	return `${sign}${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
};
