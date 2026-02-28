import SwiftUI

struct RootView: View {
    @EnvironmentObject private var store: AppStateStore
    @State private var selection: AppSection = .dashboard

    var body: some View {
        ZStack {
            AppBackdrop()

            HStack(spacing: 16) {
                sidebar
                    .frame(width: 256)

                contentSurface
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
            .padding(16)
        }
    }

    private var sidebar: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 5) {
                HStack(spacing: 10) {
                    ZStack {
                        RoundedRectangle(cornerRadius: 10, style: .continuous)
                            .fill(
                                LinearGradient(
                                    colors: [AshianaTheme.cyan.opacity(0.92), AshianaTheme.mint.opacity(0.86)],
                                    startPoint: .topLeading,
                                    endPoint: .bottomTrailing
                                )
                            )

                        Image(systemName: "sparkles")
                            .font(.system(size: 14, weight: .bold))
                            .foregroundStyle(.black.opacity(0.85))
                    }
                    .frame(width: 28, height: 28)

                    Text("Ashiana")
                        .font(.system(size: 21, weight: .bold, design: .rounded))
                }

                Text("Productivity and wellness hub")
                    .font(.system(size: 12, weight: .medium, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)
            }
            .padding(.bottom, 6)

            ForEach(AppSection.allCases) { section in
                Button {
                    withAnimation(.easeInOut(duration: 0.18)) {
                        selection = section
                    }
                } label: {
                    HStack(spacing: 10) {
                        Image(systemName: section.systemImage)
                            .font(.system(size: 13, weight: .semibold))
                            .frame(width: 18)

                        Text(section.title)
                            .font(.system(size: 13, weight: .semibold, design: .rounded))

                        Spacer(minLength: 0)

                        if section == .reviewQueue {
                            Text("\(store.dueReviewProblems.count)")
                                .font(.system(size: 11, weight: .bold, design: .rounded))
                                .padding(.horizontal, 8)
                                .padding(.vertical, 4)
                                .background(AshianaTheme.coral.opacity(0.22), in: Capsule())
                                .overlay(Capsule().stroke(AshianaTheme.coral.opacity(0.34), lineWidth: 1))
                        }
                    }
                    .padding(.horizontal, 12)
                    .padding(.vertical, 10)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(rowBackground(for: section))
                }
                .buttonStyle(.plain)
            }

            Spacer(minLength: 12)

            GlassPanel(title: "Today") {
                VStack(alignment: .leading, spacing: 8) {
                    statsRow(label: "Solved", value: "\(store.problems.filter(\.isCompleted).count)")
                    statsRow(label: "Due", value: "\(store.dueReviewProblems.count)")
                    statsRow(label: "Sleep", value: formatSleep(store.averageSleepLast7Days))
                }
            }
        }
        .padding(14)
        .background(
            RoundedRectangle(cornerRadius: 20, style: .continuous)
                .fill(.ultraThinMaterial)
                .overlay(
                    RoundedRectangle(cornerRadius: 20, style: .continuous)
                        .fill(Color.black.opacity(0.18))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 20, style: .continuous)
                        .stroke(AshianaTheme.border, lineWidth: 1)
                )
                .shadow(color: AshianaTheme.shadow, radius: 14, x: 0, y: 8)
        )
    }

    private var contentSurface: some View {
        ZStack {
            switch selection {
            case .dashboard:
                DashboardView()
            case .leetcode:
                LeetCodeView()
            case .reviewQueue:
                ReviewQueueView()
            case .courses:
                CoursesView()
            case .sleep:
                SleepView()
            case .settings:
                SettingsView()
            }
        }
        .id(selection)
        .animation(.easeInOut(duration: 0.18), value: selection)
        .background(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .fill(.ultraThinMaterial)
                .overlay(
                    RoundedRectangle(cornerRadius: 22, style: .continuous)
                        .fill(Color.black.opacity(0.16))
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 22, style: .continuous)
                        .stroke(AshianaTheme.border, lineWidth: 1)
                )
                .shadow(color: AshianaTheme.shadow, radius: 16, x: 0, y: 10)
        )
    }

    private func rowBackground(for section: AppSection) -> some View {
        RoundedRectangle(cornerRadius: 12, style: .continuous)
            .fill(
                selection == section
                ? AnyShapeStyle(
                    LinearGradient(
                        colors: [AshianaTheme.cyan.opacity(0.26), AshianaTheme.lavender.opacity(0.22)],
                        startPoint: .leading,
                        endPoint: .trailing
                    )
                )
                : AnyShapeStyle(Color.clear)
            )
            .overlay(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .stroke(selection == section ? AshianaTheme.cyan.opacity(0.4) : Color.clear, lineWidth: 1)
            )
    }

    private func statsRow(label: String, value: String) -> some View {
        HStack {
            Text(label)
                .font(.system(size: 12, weight: .semibold, design: .rounded))
                .foregroundStyle(AshianaTheme.textDim)

            Spacer()

            Text(value)
                .font(.system(size: 12, weight: .bold, design: .rounded))
                .monospacedDigit()
        }
    }

    private func formatSleep(_ minutes: Double) -> String {
        guard minutes > 0 else { return "--" }
        let value = Int(minutes.rounded())
        return "\(value / 60)h \(value % 60)m"
    }
}
