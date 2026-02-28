import SwiftUI
import Charts

struct DashboardView: View {
    @EnvironmentObject private var store: AppStateStore

    private var solvedByDay: [DayPoint] {
        let calendar = Calendar.current
        let cutoff = calendar.date(byAdding: .day, value: -13, to: .now) ?? .now

        let grouped = Dictionary(grouping: store.problems.compactMap(\.completedAt)) {
            calendar.startOfDay(for: $0)
        }

        return (0..<14).compactMap { offset in
            guard let day = calendar.date(byAdding: .day, value: -offset, to: calendar.startOfDay(for: .now)) else {
                return nil
            }
            return DayPoint(date: day, value: grouped[day]?.count ?? 0)
        }
        .filter { $0.date >= cutoff }
        .sorted { $0.date < $1.date }
    }

    private var sleepByDay: [DayPoint] {
        let calendar = Calendar.current
        return (0..<7).compactMap { offset in
            guard let day = calendar.date(byAdding: .day, value: -offset, to: calendar.startOfDay(for: .now)) else {
                return nil
            }
            let minutes = store.sleepEntries
                .filter { !$0.isNap }
                .first(where: { calendar.isDate($0.date, inSameDayAs: day) })?
                .totalSleepMinutes ?? 0

            return DayPoint(date: day, value: minutes)
        }
        .sorted { $0.date < $1.date }
    }

    var body: some View {
        PageShell {
            PageHeader(title: "Dashboard", subtitle: "A single surface for progress, sleep, and consistency.") {
                TagChip(text: "\(store.dueReviewProblems.count) due", color: AshianaTheme.coral)
                TagChip(text: "\(Int(store.completionRate * 100))% complete", color: AshianaTheme.cyan)
            }

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 220), spacing: 12)], spacing: 12) {
                MetricTile(
                    title: "Problems Solved",
                    value: "\(store.problems.filter(\.isCompleted).count)/\(max(1, store.problems.count))",
                    subtitle: "Across your tracked set",
                    accent: AshianaTheme.cyan
                )
                MetricTile(
                    title: "Review Queue",
                    value: "\(store.dueReviewProblems.count)",
                    subtitle: "Need attention now",
                    accent: AshianaTheme.coral
                )
                MetricTile(
                    title: "Current Streak",
                    value: "\(store.learningStreak)d",
                    subtitle: "Consecutive active days",
                    accent: AshianaTheme.mint
                )
                MetricTile(
                    title: "Avg Sleep (7d)",
                    value: durationLabel(minutes: Int(store.averageSleepLast7Days)),
                    subtitle: "Night sleep only",
                    accent: AshianaTheme.lavender
                )
            }

            GlassPanel(title: "Learning Output · 14 Days") {
                Chart(solvedByDay) { point in
                    BarMark(
                        x: .value("Day", point.date, unit: .day),
                        y: .value("Solved", point.value)
                    )
                    .foregroundStyle(
                        LinearGradient(
                            colors: [AshianaTheme.cyan.opacity(0.88), AshianaTheme.lavender.opacity(0.82)],
                            startPoint: .bottom,
                            endPoint: .top
                        )
                    )
                    .cornerRadius(5)
                }
                .chartXAxis {
                    AxisMarks(values: .stride(by: .day, count: 2))
                }
                .chartYAxis {
                    AxisMarks(position: .leading)
                }
                .frame(height: 200)
            }

            GlassPanel(title: "Sleep Rhythm · Last 7 Nights") {
                Chart(sleepByDay) { point in
                    LineMark(
                        x: .value("Day", point.date, unit: .day),
                        y: .value("Minutes", point.value)
                    )
                    .interpolationMethod(.catmullRom)
                    .lineStyle(StrokeStyle(lineWidth: 2.5, lineCap: .round))
                    .foregroundStyle(AshianaTheme.mint)

                    AreaMark(
                        x: .value("Day", point.date, unit: .day),
                        y: .value("Minutes", point.value)
                    )
                    .foregroundStyle(
                        LinearGradient(
                            colors: [AshianaTheme.mint.opacity(0.30), AshianaTheme.mint.opacity(0.02)],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                }
                .chartXAxis {
                    AxisMarks(values: .stride(by: .day, count: 1))
                }
                .chartYAxis {
                    AxisMarks(position: .leading)
                }
                .frame(height: 200)
            }

            GlassPanel(title: "GitHub Heatmap") {
                if store.githubContributions.isEmpty {
                    PlaceholderView(
                        title: "No Contribution Data",
                        systemImage: "flame",
                        description: "Connect GitHub in Settings and fetch contributions."
                    )
                    .frame(height: 120)
                } else {
                    ContributionsHeatmap(days: store.githubContributions.suffix(84).map { $0 })
                }
            }
        }
    }

    private func durationLabel(minutes: Int) -> String {
        guard minutes > 0 else { return "--" }
        let hours = minutes / 60
        let rem = minutes % 60
        return "\(hours)h \(rem)m"
    }
}

private struct DayPoint: Identifiable {
    let id = UUID()
    let date: Date
    let value: Int
}

private struct ContributionsHeatmap: View {
    let days: [GitHubDay]

    var body: some View {
        let sortedDays = days.sorted { $0.date < $1.date }
        let chunks = stride(from: 0, to: sortedDays.count, by: 7).map {
            Array(sortedDays[$0..<min($0 + 7, sortedDays.count)])
        }

        ScrollView(.horizontal, showsIndicators: false) {
            HStack(alignment: .top, spacing: 5) {
                ForEach(0..<chunks.count, id: \.self) { idx in
                    VStack(spacing: 5) {
                        ForEach(chunks[idx], id: \.id) { day in
                            RoundedRectangle(cornerRadius: 3, style: .continuous)
                                .fill(color(for: day.contributions))
                                .frame(width: 12, height: 12)
                                .help("\(day.date.formatted(date: .abbreviated, time: .omitted)): \(day.contributions) contributions")
                        }
                    }
                }
            }
            .padding(.vertical, 4)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func color(for count: Int) -> Color {
        switch count {
        case 0: return Color.white.opacity(0.10)
        case 1...2: return AshianaTheme.mint.opacity(0.38)
        case 3...5: return AshianaTheme.mint.opacity(0.58)
        case 6...9: return AshianaTheme.cyan.opacity(0.76)
        default: return AshianaTheme.cyan
        }
    }
}
