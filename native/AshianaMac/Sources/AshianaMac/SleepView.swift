import SwiftUI
import Charts

struct SleepView: View {
    @EnvironmentObject private var store: AppStateStore

    @State private var showAddSleep = false

    private var nightEntries: [SleepEntry] {
        store.sleepEntries
            .filter { !$0.isNap }
            .sorted { $0.date > $1.date }
    }

    private var napEntries: [SleepEntry] {
        store.sleepEntries
            .filter { $0.isNap }
            .sorted { $0.date > $1.date }
    }

    private var last7: [SleepEntry] {
        let cutoff = Calendar.current.date(byAdding: .day, value: -7, to: .now) ?? .distantPast
        return nightEntries.filter { $0.date >= cutoff }
    }

    private var last30: [SleepEntry] {
        let cutoff = Calendar.current.date(byAdding: .day, value: -30, to: .now) ?? .distantPast
        return nightEntries.filter { $0.date >= cutoff }
    }

    var body: some View {
        PageShell {
            PageHeader(title: "Sleep", subtitle: "Track sleep architecture, readiness, and recovery trend.") {
                Button("Add Entry") {
                    showAddSleep = true
                }
                .buttonStyle(PrimaryPillButtonStyle())
            }

            HStack(spacing: 12) {
                MetricTile(
                    title: "Avg Sleep · 7d",
                    value: formatMinutes(averageMinutes(for: last7)),
                    subtitle: "Night sleep only",
                    accent: AshianaTheme.cyan
                )
                MetricTile(
                    title: "Avg Readiness",
                    value: averageReadiness(for: last7).map(String.init) ?? "--",
                    subtitle: "Across tracked nights",
                    accent: AshianaTheme.mint
                )
                MetricTile(
                    title: "Naps · 30d",
                    value: "\(napEntries.filter { $0.date >= Calendar.current.date(byAdding: .day, value: -30, to: .now) ?? .distantPast }.count)",
                    subtitle: "Logged separately",
                    accent: AshianaTheme.lavender
                )
            }

            GlassPanel(title: "Sleep Duration · 30 Days") {
                Chart(last30) { entry in
                    BarMark(
                        x: .value("Date", entry.date, unit: .day),
                        y: .value("Minutes", entry.totalSleepMinutes)
                    )
                    .foregroundStyle(
                        LinearGradient(
                            colors: [AshianaTheme.cyan.opacity(0.86), AshianaTheme.lavender.opacity(0.82)],
                            startPoint: .bottom,
                            endPoint: .top
                        )
                    )
                }
                .frame(height: 200)
            }

            GlassPanel(title: "Stage Breakdown · 7 Days") {
                Chart(last7) { entry in
                    BarMark(
                        x: .value("Date", entry.date, unit: .day),
                        y: .value("Deep", entry.deepMinutes)
                    )
                    .foregroundStyle(AshianaTheme.lavender)

                    BarMark(
                        x: .value("Date", entry.date, unit: .day),
                        y: .value("REM", entry.remMinutes)
                    )
                    .foregroundStyle(AshianaTheme.cyan)

                    BarMark(
                        x: .value("Date", entry.date, unit: .day),
                        y: .value("Light", entry.lightMinutes)
                    )
                    .foregroundStyle(AshianaTheme.mint)
                }
                .chartLegend(position: .bottom)
                .frame(height: 220)
            }

            HStack(alignment: .top, spacing: 14) {
                GlassPanel(title: "Recent Nights") {
                    if nightEntries.isEmpty {
                        PlaceholderView(title: "No Sleep Entries", systemImage: "bed.double", description: "Add your first night to start trend tracking.")
                            .frame(height: 250)
                    } else {
                        VStack(spacing: 8) {
                            ForEach(nightEntries.prefix(10)) { entry in
                                HStack {
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(entry.date.formatted(date: .abbreviated, time: .omitted))
                                            .font(.system(size: 13, weight: .semibold, design: .rounded))
                                        Text("Deep \(entry.deepMinutes)m · REM \(entry.remMinutes)m · Light \(entry.lightMinutes)m")
                                            .font(.system(size: 11, weight: .medium, design: .rounded))
                                            .foregroundStyle(AshianaTheme.textDim)
                                    }
                                    Spacer()
                                    Text(formatMinutes(entry.totalSleepMinutes))
                                        .font(.system(size: 12, weight: .bold, design: .rounded))
                                        .monospacedDigit()
                                }
                                .padding(10)
                                .background(
                                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .fill(AshianaTheme.panelStrong)
                                        .overlay(
                                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                                .stroke(AshianaTheme.border, lineWidth: 1)
                                        )
                                )
                            }
                        }
                    }
                }

                GlassPanel(title: "Naps") {
                    if napEntries.isEmpty {
                        PlaceholderView(title: "No Naps", systemImage: "moon.zzz", description: "Naps will appear here once logged.")
                            .frame(height: 250)
                    } else {
                        VStack(alignment: .leading, spacing: 8) {
                            ForEach(napEntries.prefix(10)) { nap in
                                HStack {
                                    Text(nap.date.formatted(date: .abbreviated, time: .shortened))
                                        .font(.system(size: 12, weight: .semibold, design: .rounded))
                                    Spacer()
                                    Text(formatMinutes(nap.totalSleepMinutes))
                                        .font(.system(size: 12, weight: .bold, design: .rounded))
                                        .monospacedDigit()
                                }
                                .padding(10)
                                .background(
                                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .fill(AshianaTheme.panelStrong)
                                        .overlay(
                                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                                .stroke(AshianaTheme.border, lineWidth: 1)
                                        )
                                )
                            }
                        }
                    }
                }
            }
        }
        .sheet(isPresented: $showAddSleep) {
            AddSleepEntrySheet { entry in
                store.addSleepEntry(entry)
            }
            .presentationDetents([.height(560)])
        }
    }

    private func averageMinutes(for entries: [SleepEntry]) -> Int {
        guard !entries.isEmpty else { return 0 }
        return entries.reduce(0) { $0 + $1.totalSleepMinutes } / entries.count
    }

    private func averageReadiness(for entries: [SleepEntry]) -> Int? {
        let scores = entries.compactMap(\.readinessScore)
        guard !scores.isEmpty else { return nil }
        return scores.reduce(0, +) / scores.count
    }

    private func formatMinutes(_ minutes: Int) -> String {
        guard minutes > 0 else { return "--" }
        return "\(minutes / 60)h \(minutes % 60)m"
    }
}

private struct AddSleepEntrySheet: View {
    @Environment(\.dismiss) private var dismiss

    @State private var date = Date()
    @State private var bedtime = Date()
    @State private var wakeTime = Calendar.current.date(byAdding: .hour, value: 7, to: Date()) ?? Date()
    @State private var deep = 90
    @State private var rem = 110
    @State private var light = 230
    @State private var awake = 25
    @State private var hrv = ""
    @State private var rhr = ""
    @State private var readiness = ""
    @State private var isNap = false

    let onSubmit: (SleepEntry) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Add Sleep Entry")
                .font(.system(size: 24, weight: .bold, design: .rounded))

            DatePicker("Date", selection: $date, displayedComponents: [.date])
            Toggle("Nap", isOn: $isNap)

            DatePicker("Bedtime", selection: $bedtime)
            DatePicker("Wake Time", selection: $wakeTime)

            Stepper("Deep: \(deep) min", value: $deep, in: 0...300, step: 5)
            Stepper("REM: \(rem) min", value: $rem, in: 0...300, step: 5)
            Stepper("Light: \(light) min", value: $light, in: 0...500, step: 5)
            Stepper("Awake: \(awake) min", value: $awake, in: 0...180, step: 5)

            HStack {
                TextField("HRV", text: $hrv)
                    .textFieldStyle(AshianaTextFieldStyle())
                TextField("Resting HR", text: $rhr)
                    .textFieldStyle(AshianaTextFieldStyle())
                TextField("Readiness", text: $readiness)
                    .textFieldStyle(AshianaTextFieldStyle())
            }

            HStack {
                Spacer()
                Button("Cancel") { dismiss() }
                    .buttonStyle(SecondaryPillButtonStyle())
                Button("Save") {
                    onSubmit(
                        SleepEntry(
                            date: date,
                            bedtime: bedtime,
                            wakeTime: wakeTime,
                            deepMinutes: deep,
                            remMinutes: rem,
                            lightMinutes: light,
                            awakeMinutes: awake,
                            hrv: Double(hrv),
                            restingHeartRate: Int(rhr),
                            readinessScore: Int(readiness),
                            isNap: isNap
                        )
                    )
                    dismiss()
                }
                .buttonStyle(PrimaryPillButtonStyle())
            }
        }
        .padding(20)
        .frame(width: 560)
        .background(Color.black.opacity(0.35))
    }
}
