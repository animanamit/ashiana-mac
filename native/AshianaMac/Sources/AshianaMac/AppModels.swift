import Foundation

enum AppSection: String, CaseIterable, Identifiable {
    case dashboard
    case leetcode
    case reviewQueue
    case courses
    case sleep
    case settings

    var id: String { rawValue }

    var title: String {
        switch self {
        case .dashboard: return "Dashboard"
        case .leetcode: return "LeetCode"
        case .reviewQueue: return "Review Queue"
        case .courses: return "Courses"
        case .sleep: return "Sleep"
        case .settings: return "Settings"
        }
    }

    var systemImage: String {
        switch self {
        case .dashboard: return "square.grid.2x2"
        case .leetcode: return "chevron.left.slash.chevron.right"
        case .reviewQueue: return "clock.arrow.circlepath"
        case .courses: return "books.vertical"
        case .sleep: return "bed.double"
        case .settings: return "gearshape"
        }
    }
}

enum ProblemDifficulty: String, Codable, CaseIterable, Identifiable {
    case easy
    case medium
    case hard

    var id: String { rawValue }

    var title: String {
        rawValue.capitalized
    }
}

enum ReviewRating: String, Codable, CaseIterable, Identifiable {
    case again
    case hard
    case good
    case easy

    var id: String { rawValue }

    var multiplier: Double {
        switch self {
        case .again: return 1.0
        case .hard: return 1.2
        case .good: return 2.0
        case .easy: return 2.8
        }
    }
}

struct ReviewSchedule: Codable, Hashable {
    var intervalDays: Int
    var dueDate: Date?
    var lastReviewedAt: Date?

    static let initial = ReviewSchedule(intervalDays: 1, dueDate: nil, lastReviewedAt: nil)
}

struct LearningNote: Identifiable, Codable, Hashable {
    var id: UUID
    var body: String
    var createdAt: Date
    var updatedAt: Date

    init(id: UUID = UUID(), body: String, createdAt: Date = .now, updatedAt: Date = .now) {
        self.id = id
        self.body = body
        self.createdAt = createdAt
        self.updatedAt = updatedAt
    }
}

struct LeetCodeProblem: Identifiable, Codable, Hashable {
    var id: UUID
    var title: String
    var category: String
    var url: String?
    var difficulty: ProblemDifficulty
    var isCompleted: Bool
    var createdAt: Date
    var completedAt: Date?
    var review: ReviewSchedule
    var notes: [LearningNote]

    init(
        id: UUID = UUID(),
        title: String,
        category: String,
        url: String? = nil,
        difficulty: ProblemDifficulty,
        isCompleted: Bool = false,
        createdAt: Date = .now,
        completedAt: Date? = nil,
        review: ReviewSchedule = .initial,
        notes: [LearningNote] = []
    ) {
        self.id = id
        self.title = title
        self.category = category
        self.url = url
        self.difficulty = difficulty
        self.isCompleted = isCompleted
        self.createdAt = createdAt
        self.completedAt = completedAt
        self.review = review
        self.notes = notes
    }
}

enum CourseStatus: String, Codable, CaseIterable, Identifiable {
    case notStarted
    case inProgress
    case completed

    var id: String { rawValue }

    var title: String {
        switch self {
        case .notStarted: return "Not Started"
        case .inProgress: return "In Progress"
        case .completed: return "Completed"
        }
    }
}

enum CoursePriority: String, Codable, CaseIterable, Identifiable {
    case low
    case medium
    case high

    var id: String { rawValue }

    var title: String { rawValue.capitalized }
}

struct CourseSession: Identifiable, Codable, Hashable {
    var id: UUID
    var date: Date
    var minutes: Int
    var notes: String

    init(id: UUID = UUID(), date: Date = .now, minutes: Int, notes: String = "") {
        self.id = id
        self.date = date
        self.minutes = minutes
        self.notes = notes
    }
}

struct Course: Identifiable, Codable, Hashable {
    var id: UUID
    var title: String
    var platform: String
    var progress: Double
    var status: CourseStatus
    var priority: CoursePriority
    var tags: [String]
    var sessions: [CourseSession]
    var createdAt: Date

    init(
        id: UUID = UUID(),
        title: String,
        platform: String,
        progress: Double = 0,
        status: CourseStatus = .notStarted,
        priority: CoursePriority = .medium,
        tags: [String] = [],
        sessions: [CourseSession] = [],
        createdAt: Date = .now
    ) {
        self.id = id
        self.title = title
        self.platform = platform
        self.progress = progress
        self.status = status
        self.priority = priority
        self.tags = tags
        self.sessions = sessions
        self.createdAt = createdAt
    }
}

struct SleepEntry: Identifiable, Codable, Hashable {
    var id: UUID
    var date: Date
    var bedtime: Date
    var wakeTime: Date
    var deepMinutes: Int
    var remMinutes: Int
    var lightMinutes: Int
    var awakeMinutes: Int
    var hrv: Double?
    var restingHeartRate: Int?
    var readinessScore: Int?
    var isNap: Bool

    init(
        id: UUID = UUID(),
        date: Date,
        bedtime: Date,
        wakeTime: Date,
        deepMinutes: Int,
        remMinutes: Int,
        lightMinutes: Int,
        awakeMinutes: Int,
        hrv: Double? = nil,
        restingHeartRate: Int? = nil,
        readinessScore: Int? = nil,
        isNap: Bool = false
    ) {
        self.id = id
        self.date = date
        self.bedtime = bedtime
        self.wakeTime = wakeTime
        self.deepMinutes = deepMinutes
        self.remMinutes = remMinutes
        self.lightMinutes = lightMinutes
        self.awakeMinutes = awakeMinutes
        self.hrv = hrv
        self.restingHeartRate = restingHeartRate
        self.readinessScore = readinessScore
        self.isNap = isNap
    }

    var totalSleepMinutes: Int {
        deepMinutes + remMinutes + lightMinutes
    }
}

struct GitHubDay: Codable, Hashable, Identifiable {
    var id: String { date.ISO8601Format() }
    var date: Date
    var contributions: Int
}

struct AppSettings: Codable, Hashable {
    var backendBaseURL: String
    var githubUsername: String
    var githubToken: String

    static let `default` = AppSettings(
        backendBaseURL: "http://localhost:3000",
        githubUsername: "",
        githubToken: ""
    )
}

struct AppSnapshot: Codable {
    var problems: [LeetCodeProblem]
    var courses: [Course]
    var sleepEntries: [SleepEntry]
    var githubContributions: [GitHubDay]
    var settings: AppSettings
}
