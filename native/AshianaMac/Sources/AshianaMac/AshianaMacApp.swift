import SwiftUI

@main
struct AshianaMacApp: App {
    @StateObject private var store = AppStateStore()

    var body: some Scene {
        WindowGroup {
            RootView()
                .environmentObject(store)
                .preferredColorScheme(.dark)
                .frame(minWidth: 1300, minHeight: 860)
        }
        .windowResizability(.contentSize)
        .commands {
            CommandGroup(replacing: .newItem) {}
            CommandMenu("Ashiana") {
                Button("Save") {
                    store.persist()
                }
                .keyboardShortcut("s", modifiers: [.command])
            }
        }
    }
}
