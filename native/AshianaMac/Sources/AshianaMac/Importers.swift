import Foundation

enum ProblemImportError: Error {
    case empty
}

enum ProblemImporter {
    static func parseProblems(from rawText: String) throws -> [LeetCodeProblem] {
        let text = rawText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { throw ProblemImportError.empty }

        if looksLikeCSV(text) {
            return parseCSV(text)
        }

        return parseLineBased(text)
    }

    private static func looksLikeCSV(_ text: String) -> Bool {
        let firstLine = text.split(whereSeparator: \.isNewline).first?.lowercased() ?? ""
        return firstLine.contains("title") && firstLine.contains(",")
    }

    private static func parseCSV(_ text: String) -> [LeetCodeProblem] {
        let rows = text.split(whereSeparator: \.isNewline).map(String.init)
        guard let header = rows.first else { return [] }

        let columns = header.split(separator: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines).lowercased() }
        let titleIndex = columns.firstIndex(of: "title") ?? 0
        let difficultyIndex = columns.firstIndex(of: "difficulty")
        let categoryIndex = columns.firstIndex(of: "category")
        let urlIndex = columns.firstIndex(of: "url")

        return rows.dropFirst().compactMap { row in
            let values = row.split(separator: ",", omittingEmptySubsequences: false).map { String($0).trimmingCharacters(in: .whitespacesAndNewlines) }
            guard titleIndex < values.count else { return nil }
            let title = values[titleIndex]
            guard !title.isEmpty else { return nil }

            let difficulty = difficultyIndex.flatMap { idx in
                idx < values.count ? parseDifficulty(values[idx]) : nil
            } ?? .medium

            let category = categoryIndex.flatMap { idx in
                idx < values.count ? values[idx] : nil
            }?.ifEmpty(nil) ?? "General"

            let url = urlIndex.flatMap { idx in
                idx < values.count ? values[idx].ifEmpty(nil) : nil
            }

            return LeetCodeProblem(title: title, category: category, url: url, difficulty: difficulty)
        }
    }

    private static func parseLineBased(_ text: String) -> [LeetCodeProblem] {
        text
            .split(whereSeparator: \.isNewline)
            .map { String($0).trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }
            .compactMap(parseLine)
    }

    private static func parseLine(_ line: String) -> LeetCodeProblem? {
        var source = line

        if source.hasPrefix("- [") {
            source = source
                .replacingOccurrences(of: "- [ ]", with: "")
                .replacingOccurrences(of: "- [x]", with: "")
                .replacingOccurrences(of: "- [X]", with: "")
                .trimmingCharacters(in: .whitespaces)
        }

        let parts = source.split(separator: "-").map { $0.trimmingCharacters(in: .whitespaces) }
        guard let title = parts.first, !title.isEmpty else { return nil }

        let difficulty = parts.dropFirst().compactMap(parseDifficulty).first ?? .medium
        let category = parts.dropFirst().first(where: { parseDifficulty($0) == nil })?.ifEmpty(nil) ?? "General"

        return LeetCodeProblem(title: title, category: category, difficulty: difficulty)
    }

    private static func parseDifficulty(_ raw: String) -> ProblemDifficulty? {
        switch raw.lowercased() {
        case "easy": return .easy
        case "medium": return .medium
        case "hard": return .hard
        default: return nil
        }
    }
}

extension String {
    fileprivate func ifEmpty(_ replacement: String?) -> String? {
        isEmpty ? replacement : self
    }
}
