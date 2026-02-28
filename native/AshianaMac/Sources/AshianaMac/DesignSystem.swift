import SwiftUI

enum AshianaTheme {
    static let bgTop = Color(red: 0.09, green: 0.12, blue: 0.16)
    static let bgBottom = Color(red: 0.03, green: 0.04, blue: 0.07)

    static let panel = Color.white.opacity(0.05)
    static let panelStrong = Color.white.opacity(0.09)
    static let border = Color.white.opacity(0.14)
    static let textDim = Color.white.opacity(0.64)
    static let shadow = Color.black.opacity(0.36)

    static let cyan = Color(red: 0.36, green: 0.83, blue: 0.98)
    static let mint = Color(red: 0.43, green: 0.88, blue: 0.66)
    static let coral = Color(red: 0.98, green: 0.54, blue: 0.46)
    static let amber = Color(red: 0.98, green: 0.76, blue: 0.36)
    static let lavender = Color(red: 0.62, green: 0.62, blue: 0.98)
}

struct AppBackdrop: View {
    var body: some View {
        ZStack {
            LinearGradient(
                colors: [AshianaTheme.bgTop, AshianaTheme.bgBottom],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )

            Circle()
                .fill(
                    RadialGradient(
                        colors: [AshianaTheme.cyan.opacity(0.24), .clear],
                        center: .center,
                        startRadius: 12,
                        endRadius: 280
                    )
                )
                .frame(width: 440, height: 440)
                .offset(x: -340, y: -220)

            Circle()
                .fill(
                    RadialGradient(
                        colors: [AshianaTheme.lavender.opacity(0.21), .clear],
                        center: .center,
                        startRadius: 20,
                        endRadius: 250
                    )
                )
                .frame(width: 390, height: 390)
                .offset(x: 350, y: 300)

            Circle()
                .fill(
                    RadialGradient(
                        colors: [AshianaTheme.mint.opacity(0.14), .clear],
                        center: .center,
                        startRadius: 20,
                        endRadius: 220
                    )
                )
                .frame(width: 340, height: 340)
                .offset(x: 230, y: -280)

            LinearGradient(
                colors: [Color.clear, Color.black.opacity(0.28)],
                startPoint: .top,
                endPoint: .bottom
            )
        }
        .ignoresSafeArea()
    }
}

struct PageShell<Content: View>: View {
    let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                content
            }
            .padding(24)
            .padding(.bottom, 6)
        }
        .scrollIndicators(.hidden)
        .background(Color.clear)
    }
}

struct PageHeader<Actions: View>: View {
    let title: String
    let subtitle: String
    let actions: Actions

    init(title: String, subtitle: String, @ViewBuilder actions: () -> Actions = { EmptyView() }) {
        self.title = title
        self.subtitle = subtitle
        self.actions = actions()
    }

    var body: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                    .font(.system(size: 34, weight: .bold, design: .rounded))
                    .tracking(-0.6)
                Text(subtitle)
                    .font(.system(size: 13, weight: .medium, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)
            }

            Spacer(minLength: 16)

            HStack(spacing: 10) {
                actions
            }
        }
    }
}

struct GlassPanel<Content: View>: View {
    let title: String?
    let content: Content

    init(title: String? = nil, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if let title {
                Text(title)
                    .font(.system(size: 13, weight: .semibold, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)
                    .textCase(.uppercase)
                    .tracking(1)
            }

            content
        }
        .padding(16)
        .background(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .fill(.ultraThinMaterial)
                .overlay(
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .fill(AshianaTheme.panel)
                )
                .overlay(
                    RoundedRectangle(cornerRadius: 16, style: .continuous)
                        .stroke(AshianaTheme.border, lineWidth: 1)
                )
                .shadow(color: AshianaTheme.shadow, radius: 14, x: 0, y: 8)
        )
    }
}

struct MetricTile: View {
    let title: String
    let value: String
    let subtitle: String
    let accent: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title)
                .font(.system(size: 12, weight: .semibold, design: .rounded))
                .foregroundStyle(AshianaTheme.textDim)
                .textCase(.uppercase)
                .tracking(0.8)

            Text(value)
                .font(.system(size: 31, weight: .bold, design: .rounded))
                .monospacedDigit()

            Text(subtitle)
                .font(.system(size: 12, weight: .medium, design: .rounded))
                .foregroundStyle(AshianaTheme.textDim)
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(AshianaTheme.panelStrong)
                .overlay(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .stroke(accent.opacity(0.35), lineWidth: 1)
                )
                .shadow(color: AshianaTheme.shadow.opacity(0.75), radius: 9, x: 0, y: 5)
        )
    }
}

struct TagChip: View {
    let text: String
    let color: Color

    var body: some View {
        Text(text)
            .font(.system(size: 11, weight: .semibold, design: .rounded))
            .padding(.horizontal, 10)
            .padding(.vertical, 5)
            .background(color.opacity(0.16), in: Capsule())
            .overlay(Capsule().stroke(color.opacity(0.35), lineWidth: 1))
    }
}

struct PrimaryPillButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 13, weight: .semibold, design: .rounded))
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
            .background(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .fill(
                        LinearGradient(
                            colors: [
                                AshianaTheme.cyan.opacity(configuration.isPressed ? 0.70 : 0.95),
                                AshianaTheme.mint.opacity(configuration.isPressed ? 0.70 : 0.90)
                            ],
                            startPoint: .leading,
                            endPoint: .trailing
                        )
                    )
                    .shadow(color: AshianaTheme.cyan.opacity(0.24), radius: 8, x: 0, y: 3)
            )
            .foregroundStyle(Color.black.opacity(0.84))
            .scaleEffect(configuration.isPressed ? 0.99 : 1)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct SecondaryPillButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.system(size: 13, weight: .semibold, design: .rounded))
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .fill(AshianaTheme.panelStrong.opacity(configuration.isPressed ? 0.7 : 1.0))
                    .overlay(
                        RoundedRectangle(cornerRadius: 11, style: .continuous)
                            .stroke(AshianaTheme.border, lineWidth: 1)
                    )
            )
            .foregroundStyle(.white)
            .scaleEffect(configuration.isPressed ? 0.99 : 1)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

struct AshianaTextFieldStyle: TextFieldStyle {
    func _body(configuration: TextField<Self._Label>) -> some View {
        configuration
            .font(.system(size: 13, weight: .medium, design: .rounded))
            .padding(.horizontal, 12)
            .padding(.vertical, 10)
            .background(
                RoundedRectangle(cornerRadius: 11, style: .continuous)
                    .fill(AshianaTheme.panelStrong)
                    .overlay(
                        RoundedRectangle(cornerRadius: 11, style: .continuous)
                            .stroke(AshianaTheme.border, lineWidth: 1)
                    )
            )
    }
}
