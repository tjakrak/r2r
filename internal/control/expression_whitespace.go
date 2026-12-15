package control

import "strings"

// Go inserts semicolons at line breaks, but model expressions permit formatted
// function calls without Go's trailing-comma requirement. Keep quoted text intact.
func normalizeExpressionLineBreaks(expression string) string {
	var normalized strings.Builder
	normalized.Grow(len(expression))
	var quote byte
	escaped := false
	for i := 0; i < len(expression); i++ {
		char := expression[i]
		if quote != 0 {
			normalized.WriteByte(char)
			if escaped {
				escaped = false
			} else if char == '\\' {
				escaped = true
			} else if char == quote {
				quote = 0
			}
			continue
		}
		if char == '"' || char == '\'' || char == '`' {
			quote = char
			normalized.WriteByte(char)
		} else if char == '\n' || char == '\r' {
			normalized.WriteByte(' ')
		} else {
			normalized.WriteByte(char)
		}
	}
	return normalized.String()
}
