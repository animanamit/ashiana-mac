import SwiftUI

struct ReviewQueueView: View {
    @EnvironmentObject private var store: AppStateStore

    @State private var selectedProblemID: UUID?

    private var dueProblems: [LeetCodeProblem] {
        store.dueReviewProblems
    }

    private var activeProblem: LeetCodeProblem? {
        if let selectedProblemID {
            return dueProblems.first(where: { $0.id == selectedProblemID })
        }
        return dueProblems.first
    }

    var body: some View {
        PageShell {
            PageHeader(title: "Review Queue", subtitle: "Spaced repetition for durable pattern recall.") {
                TagChip(text: "\(dueProblems.count) due", color: dueProblems.isEmpty ? AshianaTheme.mint : AshianaTheme.coral)
            }

            if dueProblems.isEmpty {
                GlassPanel {
                    PlaceholderView(
                        title: "No Reviews Due",
                        systemImage: "checkmark.circle",
                        description: "Great work. Your queue is clear for now."
                    )
                    .frame(height: 320)
                }
            } else {
                HStack(alignment: .top, spacing: 14) {
                    GlassPanel(title: "Due Now") {
                        List(selection: $selectedProblemID) {
                            ForEach(dueProblems) { problem in
                                VStack(alignment: .leading, spacing: 3) {
                                    Text(problem.title)
                                        .font(.system(size: 13, weight: .semibold, design: .rounded))
                                        .lineLimit(1)
                                    Text("Due \((problem.review.dueDate ?? .now).formatted(date: .abbreviated, time: .omitted))")
                                        .font(.system(size: 11, weight: .medium, design: .rounded))
                                        .foregroundStyle(AshianaTheme.textDim)
                                }
                                .tag(problem.id)
                            }
                        }
                        .listStyle(.plain)
                        .scrollContentBackground(.hidden)
                        .frame(minWidth: 330, maxWidth: 390, minHeight: 470)
                    }

                    GlassPanel(title: "Recall") {
                        if let problem = activeProblem {
                            VStack(alignment: .leading, spacing: 14) {
                                Text(problem.title)
                                    .font(.system(size: 28, weight: .bold, design: .rounded))
                                    .fixedSize(horizontal: false, vertical: true)

                                HStack(spacing: 8) {
                                    TagChip(text: problem.category, color: AshianaTheme.lavender)
                                    TagChip(text: "Interval \(problem.review.intervalDays)d", color: AshianaTheme.cyan)
                                }

                                Text("How well did you recall this problem?")
                                    .font(.system(size: 13, weight: .medium, design: .rounded))
                                    .foregroundStyle(AshianaTheme.textDim)

                                HStack(spacing: 10) {
                                    reviewButton(title: "Again", rating: .again, tint: AshianaTheme.coral)
                                    reviewButton(title: "Hard", rating: .hard, tint: AshianaTheme.amber)
                                    reviewButton(title: "Good", rating: .good, tint: AshianaTheme.cyan)
                                    reviewButton(title: "Easy", rating: .easy, tint: AshianaTheme.mint)
                                }

                                if let latest = problem.notes.first {
                                    Divider().overlay(AshianaTheme.border)
                                    Text("Latest Note")
                                        .font(.system(size: 12, weight: .semibold, design: .rounded))
                                        .foregroundStyle(AshianaTheme.textDim)
                                        .textCase(.uppercase)
                                        .tracking(1)
                                    Text(latest.body)
                                        .font(.system(size: 13, weight: .medium, design: .rounded))
                                        .foregroundStyle(.white.opacity(0.9))
                                }

                                Spacer(minLength: 0)
                            }
                            .frame(maxWidth: .infinity, minHeight: 470, alignment: .topLeading)
                        } else {
                            PlaceholderView(title: "Select a Problem", systemImage: "clock.arrow.circlepath", description: nil)
                                .frame(minHeight: 470)
                        }
                    }
                    .frame(maxWidth: .infinity)
                }
            }
        }
    }

    private func reviewButton(title: String, rating: ReviewRating, tint: Color) -> some View {
        Button(title) {
            guard let problem = activeProblem else { return }
            store.reviewProblem(problemID: problem.id, rating: rating)
            if selectedProblemID == problem.id {
                selectedProblemID = store.dueReviewProblems.first?.id
            }
        }
        .font(.system(size: 13, weight: .bold, design: .rounded))
        .padding(.horizontal, 14)
        .padding(.vertical, 9)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(tint.opacity(0.20))
                .overlay(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(tint.opacity(0.45), lineWidth: 1)
                )
        )
    }
}
