import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var store: AppStateStore

    @State private var backendURL = ""
    @State private var githubUsername = ""
    @State private var githubToken = ""

    @State private var statusMessage = ""
    @State private var statusColor: Color = AshianaTheme.textDim

    var body: some View {
        PageShell {
            PageHeader(title: "Settings", subtitle: "Configure integrations and native sync behavior.") {
                Button("Save") {
                    saveSettings()
                    setStatus("Settings saved to local storage.", color: AshianaTheme.mint)
                }
                .buttonStyle(PrimaryPillButtonStyle())
            }

            HStack(alignment: .top, spacing: 14) {
                GlassPanel(title: "Integrations") {
                    VStack(alignment: .leading, spacing: 10) {
                        settingLabel("Backend Base URL")
                        TextField("https://api.example.com", text: $backendURL)
                            .textFieldStyle(AshianaTextFieldStyle())

                        Text("Used when native endpoints are enabled. Local-only mode works without it.")
                            .font(.system(size: 11, weight: .medium, design: .rounded))
                            .foregroundStyle(AshianaTheme.textDim)

                        Divider().overlay(AshianaTheme.border)

                        settingLabel("GitHub Username")
                        TextField("username", text: $githubUsername)
                            .textFieldStyle(AshianaTextFieldStyle())

                        settingLabel("GitHub Personal Access Token")
                        SecureField("ghp_...", text: $githubToken)
                            .textFieldStyle(AshianaTextFieldStyle())

                        Text("Only required for contribution sync and stored locally on this Mac.")
                            .font(.system(size: 11, weight: .medium, design: .rounded))
                            .foregroundStyle(AshianaTheme.textDim)

                        HStack(spacing: 10) {
                            Button("Fetch Contributions") {
                                saveSettings()
                                Task {
                                    await store.fetchGitHubContributions()
                                    setStatus(
                                        "Fetched contributions for \(store.settings.githubUsername.ifEmpty("your account")).",
                                        color: AshianaTheme.cyan
                                    )
                                }
                            }
                            .buttonStyle(SecondaryPillButtonStyle())

                            Button("Save Settings") {
                                saveSettings()
                                setStatus("Settings saved.", color: AshianaTheme.mint)
                            }
                            .buttonStyle(PrimaryPillButtonStyle())
                        }
                    }
                }
                .frame(minWidth: 430, maxWidth: 520)

                GlassPanel(title: "Workspace Snapshot") {
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                        snapshotTile(title: "Problems", value: "\(store.problems.count)", tint: AshianaTheme.cyan)
                        snapshotTile(title: "Courses", value: "\(store.courses.count)", tint: AshianaTheme.lavender)
                        snapshotTile(title: "Sleep Entries", value: "\(store.sleepEntries.count)", tint: AshianaTheme.mint)
                        snapshotTile(title: "GitHub Days", value: "\(store.githubContributions.count)", tint: AshianaTheme.amber)
                    }

                    Divider().overlay(AshianaTheme.border)

                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Persistence")
                                .font(.system(size: 12, weight: .semibold, design: .rounded))
                            Text("All data is saved locally in the native app snapshot.")
                                .font(.system(size: 11, weight: .medium, design: .rounded))
                                .foregroundStyle(AshianaTheme.textDim)
                        }
                        Spacer(minLength: 10)
                        Button("Persist Now") {
                            store.persist()
                            setStatus("Snapshot persisted.", color: AshianaTheme.mint)
                        }
                        .buttonStyle(SecondaryPillButtonStyle())
                    }
                }
                .frame(maxWidth: .infinity)
            }

            if !statusMessage.isEmpty {
                GlassPanel {
                    HStack(spacing: 8) {
                        Circle()
                            .fill(statusColor)
                            .frame(width: 7, height: 7)
                        Text(statusMessage)
                            .font(.system(size: 12, weight: .semibold, design: .rounded))
                            .foregroundStyle(statusColor)
                    }
                }
            }
        }
        .onAppear {
            backendURL = store.settings.backendBaseURL
            githubUsername = store.settings.githubUsername
            githubToken = store.settings.githubToken
        }
    }

    private func saveSettings() {
        store.settings.backendBaseURL = backendURL.trimmingCharacters(in: .whitespacesAndNewlines)
        store.settings.githubUsername = githubUsername.trimmingCharacters(in: .whitespacesAndNewlines)
        store.settings.githubToken = githubToken.trimmingCharacters(in: .whitespacesAndNewlines)
        store.persist()
    }

    private func setStatus(_ message: String, color: Color) {
        statusMessage = message
        statusColor = color
    }

    private func settingLabel(_ text: String) -> some View {
        Text(text)
            .font(.system(size: 12, weight: .semibold, design: .rounded))
            .foregroundStyle(AshianaTheme.textDim)
            .textCase(.uppercase)
            .tracking(0.8)
    }

    private func snapshotTile(title: String, value: String, tint: Color) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(.system(size: 11, weight: .semibold, design: .rounded))
                .foregroundStyle(AshianaTheme.textDim)
                .textCase(.uppercase)
                .tracking(0.8)
            Text(value)
                .font(.system(size: 24, weight: .bold, design: .rounded))
                .monospacedDigit()
        }
        .frame(maxWidth: .infinity, minHeight: 76, alignment: .leading)
        .padding(10)
        .background(
            RoundedRectangle(cornerRadius: 12, style: .continuous)
                .fill(AshianaTheme.panelStrong)
                .overlay(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(tint.opacity(0.36), lineWidth: 1)
                )
        )
    }
}

private extension String {
    func ifEmpty(_ fallback: String) -> String {
        trimmingCharacters(in: .whitespacesAndNewlines).isEmpty ? fallback : self
    }
}
