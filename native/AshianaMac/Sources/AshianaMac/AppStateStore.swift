import Foundation
import SwiftUI

@MainActor
final class AppStateStore: ObservableObject {
    @Published var problems: [LeetCodeProblem]
    @Published var courses: [Course]
    @Published var sleepEntries: [SleepEntry]
    @Published var githubContributions: [GitHubDay]
    @Published var settings: AppSettings

    init() {
        if let snapshot = try? NativeStorage.load() {
            self.problems = snapshot.problems
            self.courses = snapshot.courses
            self.sleepEntries = snapshot.sleepEntries
            self.githubContributions = snapshot.githubContributions
            self.settings = snapshot.settings
        } else {
            let seed = AppStateStore.seedSnapshot()
            self.problems = seed.problems
            self.courses = seed.courses
            self.sleepEntries = seed.sleepEntries
            self.githubContributions = seed.githubContributions
            self.settings = seed.settings
            persist()
        }
    }

    func persist() {
        let snapshot = AppSnapshot(
            problems: problems,
            courses: courses,
            sleepEntries: sleepEntries,
            githubContributions: githubContributions,
            settings: settings
        )

        do {
            try NativeStorage.save(snapshot: snapshot)
        } catch {
            print("Failed to save snapshot: \(error)")
        }
    }

    // MARK: LeetCode

    func addProblem(title: String, category: String, difficulty: ProblemDifficulty, url: String?) {
        guard !title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }

        let normalizedTitle = normalizeTitle(title)
        guard !problems.contains(where: { normalizeTitle($0.title) == normalizedTitle }) else { return }

        problems.append(
            LeetCodeProblem(
                title: title.trimmingCharacters(in: .whitespacesAndNewlines),
                category: category.ifEmpty("General"),
                url: url?.trimmingCharacters(in: .whitespacesAndNewlines).ifEmpty(nil),
                difficulty: difficulty
            )
        )
        persist()
    }

    @discardableResult
    func importProblems(rawText: String) -> Int {
        guard let parsed = try? ProblemImporter.parseProblems(from: rawText) else {
            return 0
        }

        var inserted = 0
        for problem in parsed {
            let normalized = normalizeTitle(problem.title)
            if problems.contains(where: { normalizeTitle($0.title) == normalized }) {
                continue
            }
            problems.append(problem)
            inserted += 1
        }

        if inserted > 0 {
            persist()
        }

        return inserted
    }

    func toggleProblemCompletion(id: UUID) {
        guard let index = problems.firstIndex(where: { $0.id == id }) else { return }

        problems[index].isCompleted.toggle()
        if problems[index].isCompleted {
            problems[index].completedAt = .now
            problems[index].review.intervalDays = max(1, problems[index].review.intervalDays)
            problems[index].review.dueDate = Calendar.current.date(byAdding: .day, value: 1, to: .now)
        } else {
            problems[index].completedAt = nil
            problems[index].review.dueDate = nil
            problems[index].review.lastReviewedAt = nil
            problems[index].review.intervalDays = 1
        }

        persist()
    }

    func addNote(problemID: UUID, body: String) {
        guard let index = problems.firstIndex(where: { $0.id == problemID }) else { return }
        let cleaned = body.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleaned.isEmpty else { return }

        problems[index].notes.insert(LearningNote(body: cleaned), at: 0)
        persist()
    }

    func updateNote(problemID: UUID, noteID: UUID, body: String) {
        guard let problemIndex = problems.firstIndex(where: { $0.id == problemID }) else { return }
        guard let noteIndex = problems[problemIndex].notes.firstIndex(where: { $0.id == noteID }) else { return }

        problems[problemIndex].notes[noteIndex].body = body
        problems[problemIndex].notes[noteIndex].updatedAt = .now
        persist()
    }

    func removeNote(problemID: UUID, noteID: UUID) {
        guard let problemIndex = problems.firstIndex(where: { $0.id == problemID }) else { return }
        problems[problemIndex].notes.removeAll(where: { $0.id == noteID })
        persist()
    }

    var dueReviewProblems: [LeetCodeProblem] {
        let now = Date()
        return problems
            .filter { $0.isCompleted }
            .filter { ($0.review.dueDate ?? .distantFuture) <= now }
            .sorted { ($0.review.dueDate ?? .distantFuture) < ($1.review.dueDate ?? .distantFuture) }
    }

    func reviewProblem(problemID: UUID, rating: ReviewRating) {
        guard let index = problems.firstIndex(where: { $0.id == problemID }) else { return }

        var interval = max(1, problems[index].review.intervalDays)
        switch rating {
        case .again:
            interval = 1
        case .hard:
            interval = max(1, Int((Double(interval) * rating.multiplier).rounded()))
        case .good, .easy:
            interval = max(interval + 1, Int((Double(interval) * rating.multiplier).rounded()))
        }

        problems[index].review.intervalDays = interval
        problems[index].review.lastReviewedAt = .now
        problems[index].review.dueDate = Calendar.current.date(byAdding: .day, value: interval, to: .now)
        persist()
    }

    // MARK: Courses

    func addCourse(title: String, platform: String, priority: CoursePriority, tags: [String]) {
        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanTitle.isEmpty else { return }

        courses.append(
            Course(
                title: cleanTitle,
                platform: platform.trimmingCharacters(in: .whitespacesAndNewlines).ifEmpty("General"),
                priority: priority,
                tags: tags
            )
        )
        persist()
    }

    func updateCourse(_ course: Course) {
        guard let index = courses.firstIndex(where: { $0.id == course.id }) else { return }
        courses[index] = course
        persist()
    }

    func addCourseSession(courseID: UUID, minutes: Int, notes: String, date: Date) {
        guard let index = courses.firstIndex(where: { $0.id == courseID }) else { return }
        guard minutes > 0 else { return }

        courses[index].sessions.insert(CourseSession(date: date, minutes: minutes, notes: notes), at: 0)
        courses[index].status = .inProgress

        let learnedHours = courses[index].sessions.reduce(0) { $0 + $1.minutes } / 60
        let roughTargetHours = max(8, courses[index].sessions.count * 2)
        courses[index].progress = min(1.0, Double(learnedHours) / Double(roughTargetHours))

        if courses[index].progress >= 1.0 {
            courses[index].status = .completed
        }

        persist()
    }

    // MARK: Sleep

    func addSleepEntry(_ entry: SleepEntry) {
        sleepEntries.append(entry)
        sleepEntries.sort { $0.date > $1.date }
        persist()
    }

    // MARK: GitHub

    func fetchGitHubContributions() async {
        let token = settings.githubToken.trimmingCharacters(in: .whitespacesAndNewlines)
        let username = settings.githubUsername.trimmingCharacters(in: .whitespacesAndNewlines)

        guard !token.isEmpty, !username.isEmpty else { return }

        let now = Date()
        let start = Calendar.current.date(byAdding: .day, value: -120, to: now) ?? now

        let query = """
        query($login:String!, $from:DateTime!, $to:DateTime!) {
          user(login:$login) {
            contributionsCollection(from:$from, to:$to) {
              contributionCalendar {
                weeks {
                  contributionDays {
                    date
                    contributionCount
                  }
                }
              }
            }
          }
        }
        """

        let payload: [String: Any] = [
            "query": query,
            "variables": [
                "login": username,
                "from": ISO8601DateFormatter().string(from: start),
                "to": ISO8601DateFormatter().string(from: now)
            ]
        ]

        guard let body = try? JSONSerialization.data(withJSONObject: payload) else { return }
        guard let url = URL(string: "https://api.github.com/graphql") else { return }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.httpBody = body
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")

        do {
            let (data, response) = try await URLSession.shared.data(for: request)
            guard let http = response as? HTTPURLResponse, (200...299).contains(http.statusCode) else {
                return
            }

            let decoded = try JSONDecoder().decode(GitHubGraphQLResponse.self, from: data)
            let formatter = DateFormatter()
            formatter.calendar = Calendar(identifier: .gregorian)
            formatter.locale = Locale(identifier: "en_US_POSIX")
            formatter.dateFormat = "yyyy-MM-dd"

            let days = decoded
                .data
                .user
                .contributionsCollection
                .contributionCalendar
                .weeks
                .flatMap(\ .contributionDays)
                .compactMap { day -> GitHubDay? in
                    guard let date = formatter.date(from: day.date) else { return nil }
                    return GitHubDay(date: date, contributions: day.contributionCount)
                }

            githubContributions = days.sorted { $0.date < $1.date }
            persist()
        } catch {
            print("Failed to fetch GitHub contributions: \(error)")
        }
    }

    // MARK: Metrics

    var completionRate: Double {
        guard !problems.isEmpty else { return 0 }
        return Double(problems.filter(\ .isCompleted).count) / Double(problems.count)
    }

    var learningStreak: Int {
        let completedDays = Set(
            problems
                .compactMap(\ .completedAt)
                .map { Calendar.current.startOfDay(for: $0) }
        )

        var streak = 0
        var day = Calendar.current.startOfDay(for: .now)

        while completedDays.contains(day) {
            streak += 1
            guard let previous = Calendar.current.date(byAdding: .day, value: -1, to: day) else {
                break
            }
            day = previous
        }

        return streak
    }

    var averageSleepLast7Days: Double {
        let cutoff = Calendar.current.date(byAdding: .day, value: -7, to: .now) ?? .distantPast
        let samples = sleepEntries.filter { !$0.isNap && $0.date >= cutoff }
        guard !samples.isEmpty else { return 0 }
        let totalMinutes = samples.reduce(0) { $0 + $1.totalSleepMinutes }
        return Double(totalMinutes) / Double(samples.count)
    }

    // MARK: Helpers

    private func normalizeTitle(_ value: String) -> String {
        value.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    }

    private static func seedSnapshot() -> AppSnapshot {
        let calendar = Calendar.current
        let now = Date()

        let problemA = LeetCodeProblem(
            title: "Two Sum",
            category: "Arrays",
            difficulty: .easy,
            isCompleted: true,
            completedAt: calendar.date(byAdding: .day, value: -2, to: now),
            review: ReviewSchedule(
                intervalDays: 2,
                dueDate: calendar.date(byAdding: .day, value: -1, to: now),
                lastReviewedAt: calendar.date(byAdding: .day, value: -3, to: now)
            ),
            notes: [LearningNote(body: "Use a hash map to store complements for O(n) time.")]
        )

        let problemB = LeetCodeProblem(
            title: "Longest Substring Without Repeating Characters",
            category: "Sliding Window",
            difficulty: .medium,
            isCompleted: false
        )

        let course = Course(
            title: "System Design Fundamentals",
            platform: "Frontend Masters",
            progress: 0.35,
            status: .inProgress,
            priority: .high,
            tags: ["system-design", "backend"],
            sessions: [
                CourseSession(date: calendar.date(byAdding: .day, value: -2, to: now) ?? now, minutes: 90, notes: "Covered scalability trade-offs."),
                CourseSession(date: calendar.date(byAdding: .day, value: -1, to: now) ?? now, minutes: 60, notes: "CAP theorem and data modeling.")
            ]
        )

        var sleepEntries: [SleepEntry] = []
        for offset in 0..<10 {
            let day = calendar.date(byAdding: .day, value: -offset, to: now) ?? now
            let bedtime = calendar.date(bySettingHour: 23, minute: 30, second: 0, of: day) ?? day
            let wake = calendar.date(byAdding: .hour, value: 7, to: bedtime) ?? day
            sleepEntries.append(
                SleepEntry(
                    date: day,
                    bedtime: bedtime,
                    wakeTime: wake,
                    deepMinutes: 95 + Int.random(in: -15...10),
                    remMinutes: 110 + Int.random(in: -20...20),
                    lightMinutes: 220 + Int.random(in: -25...30),
                    awakeMinutes: 25 + Int.random(in: -8...8),
                    hrv: Double(35 + Int.random(in: 0...20)),
                    restingHeartRate: 56 + Int.random(in: -5...4),
                    readinessScore: 74 + Int.random(in: -8...10)
                )
            )
        }

        let githubDays: [GitHubDay] = (0..<42).compactMap { offset in
            guard let date = calendar.date(byAdding: .day, value: -offset, to: now) else { return nil }
            return GitHubDay(date: date, contributions: Int.random(in: 0...8))
        }

        return AppSnapshot(
            problems: [problemA, problemB],
            courses: [course],
            sleepEntries: sleepEntries,
            githubContributions: githubDays,
            settings: .default
        )
    }
}

private extension String {
    func ifEmpty(_ fallback: String) -> String {
        let trimmed = trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? fallback : trimmed
    }

    func ifEmpty(_ fallback: String?) -> String? {
        let trimmed = trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? fallback : trimmed
    }
}

private struct GitHubGraphQLResponse: Codable {
    struct DataNode: Codable {
        struct UserNode: Codable {
            struct CollectionNode: Codable {
                struct CalendarNode: Codable {
                    struct WeekNode: Codable {
                        struct DayNode: Codable {
                            let date: String
                            let contributionCount: Int
                        }

                        let contributionDays: [DayNode]
                    }

                    let weeks: [WeekNode]
                }

                let contributionCalendar: CalendarNode
            }

            let contributionsCollection: CollectionNode
        }

        let user: UserNode
    }

    let data: DataNode
}
