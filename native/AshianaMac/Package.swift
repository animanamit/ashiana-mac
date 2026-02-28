// swift-tools-version: 5.10

import PackageDescription

let package = Package(
    name: "AshianaMac",
    platforms: [
        .macOS(.v13)
    ],
    products: [
        .executable(
            name: "AshianaMac",
            targets: ["AshianaMac"]
        )
    ],
    targets: [
        .executableTarget(
            name: "AshianaMac",
            path: "Sources/AshianaMac"
        )
    ]
)
