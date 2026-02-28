import Foundation

enum NativeStorage {
    private static let fileName = "ashiana-state.json"

    private static var appDirectoryURL: URL {
        let base = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        return base.appendingPathComponent("AshianaMac", isDirectory: true)
    }

    private static var stateFileURL: URL {
        appDirectoryURL.appendingPathComponent(fileName)
    }

    static func load() throws -> AppSnapshot? {
        let fileURL = stateFileURL
        guard FileManager.default.fileExists(atPath: fileURL.path) else {
            return nil
        }

        let data = try Data(contentsOf: fileURL)
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .iso8601
        return try decoder.decode(AppSnapshot.self, from: data)
    }

    static func save(snapshot: AppSnapshot) throws {
        let dir = appDirectoryURL
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)

        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        encoder.dateEncodingStrategy = .iso8601

        let data = try encoder.encode(snapshot)
        try data.write(to: stateFileURL, options: .atomic)
    }
}
