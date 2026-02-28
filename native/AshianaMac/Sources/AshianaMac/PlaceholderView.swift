import SwiftUI

struct PlaceholderView: View {
    let title: String
    let systemImage: String
    var description: String?

    var body: some View {
        VStack(spacing: 12) {
            ZStack {
                Circle()
                    .fill(AshianaTheme.panelStrong)
                    .frame(width: 56, height: 56)
                    .overlay(Circle().stroke(AshianaTheme.border, lineWidth: 1))

                Image(systemName: systemImage)
                    .font(.system(size: 22, weight: .semibold))
                    .foregroundStyle(AshianaTheme.cyan)
            }

            Text(title)
                .font(.system(size: 16, weight: .bold, design: .rounded))

            if let description, !description.isEmpty {
                Text(description)
                    .font(.system(size: 12, weight: .medium, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: 390)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .padding(22)
    }
}
