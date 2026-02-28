import SwiftUI
import UniformTypeIdentifiers

struct LeetCodeView: View {
    @EnvironmentObject private var store: AppStateStore

    @State private var searchText = ""
    @State private var selectedProblemID: UUID?
    @State private var difficultyFilter: ProblemDifficulty?
    @State private var completionFilter: CompletionFilter = .all

    @State private var showAddProblem = false
    @State private var showImporter = false
    @State private var addNoteText = ""
    @State private var importMessage = ""

    private var filteredProblems: [LeetCodeProblem] {
        store.problems
            .filter { problem in
                let matchesSearch = searchText.isEmpty ||
                    problem.title.localizedCaseInsensitiveContains(searchText) ||
                    problem.category.localizedCaseInsensitiveContains(searchText)
                let matchesDifficulty = difficultyFilter == nil || problem.difficulty == difficultyFilter
                let matchesCompletion = completionFilter.matches(problem)
                return matchesSearch && matchesDifficulty && matchesCompletion
            }
            .sorted { lhs, rhs in
                if lhs.isCompleted != rhs.isCompleted {
                    return !lhs.isCompleted
                }
                return lhs.title.localizedCaseInsensitiveCompare(rhs.title) == .orderedAscending
            }
    }

    private var selectedProblem: LeetCodeProblem? {
        guard let selectedProblemID else { return nil }
        return store.problems.first(where: { $0.id == selectedProblemID })
    }

    var body: some View {
        PageShell {
            PageHeader(title: "LeetCode", subtitle: "Track execution, capture learnings, and maintain retention.") {
                Button("Import") {
                    showImporter = true
                }
                .buttonStyle(SecondaryPillButtonStyle())

                Button("Add Problem") {
                    showAddProblem = true
                }
                .buttonStyle(PrimaryPillButtonStyle())
            }

            GlassPanel {
                HStack(spacing: 10) {
                    TextField("Search by title or category", text: $searchText)
                        .textFieldStyle(AshianaTextFieldStyle())

                    Picker("Difficulty", selection: $difficultyFilter) {
                        Text("All").tag(Optional<ProblemDifficulty>.none)
                        ForEach(ProblemDifficulty.allCases) { difficulty in
                            Text(difficulty.title).tag(Optional(difficulty))
                        }
                    }
                    .frame(width: 130)

                    Picker("Status", selection: $completionFilter) {
                        ForEach(CompletionFilter.allCases, id: \.self) { filter in
                            Text(filter.title).tag(filter)
                        }
                    }
                    .frame(width: 150)

                    Spacer(minLength: 0)

                    TagChip(text: "\(filteredProblems.count) visible", color: AshianaTheme.cyan)
                }

                if !importMessage.isEmpty {
                    Text(importMessage)
                        .font(.system(size: 12, weight: .medium, design: .rounded))
                        .foregroundStyle(AshianaTheme.textDim)
                        .padding(.top, 2)
                }
            }

            HStack(alignment: .top, spacing: 14) {
                problemList
                problemDetail
            }
            .frame(maxHeight: .infinity)
            .padding(.bottom, 4)
        }
        .fileImporter(
            isPresented: $showImporter,
            allowedContentTypes: [.plainText, .commaSeparatedText, .text],
            allowsMultipleSelection: false
        ) { result in
            handleImport(result)
        }
        .sheet(isPresented: $showAddProblem) {
            AddProblemSheet { title, category, difficulty, url in
                store.addProblem(title: title, category: category, difficulty: difficulty, url: url)
            }
            .presentationDetents([.height(330)])
        }
    }

    private var problemList: some View {
        GlassPanel(title: "Problems") {
            List(selection: $selectedProblemID) {
                ForEach(filteredProblems) { problem in
                    HStack(spacing: 10) {
                        Circle()
                            .fill(color(for: problem.difficulty).opacity(problem.isCompleted ? 0.35 : 0.85))
                            .frame(width: 8, height: 8)

                        VStack(alignment: .leading, spacing: 2) {
                            Text(problem.title)
                                .font(.system(size: 13, weight: .semibold, design: .rounded))
                                .lineLimit(1)
                            Text("\(problem.category) · \(problem.difficulty.title)")
                                .font(.system(size: 11, weight: .medium, design: .rounded))
                                .foregroundStyle(AshianaTheme.textDim)
                        }

                        Spacer()

                        if problem.isCompleted {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundStyle(AshianaTheme.mint)
                        }
                    }
                    .padding(.vertical, 2)
                    .tag(problem.id)
                    .contextMenu {
                        Button(problem.isCompleted ? "Mark Incomplete" : "Mark Complete") {
                            store.toggleProblemCompletion(id: problem.id)
                        }
                    }
                }
            }
            .listStyle(.plain)
            .scrollContentBackground(.hidden)
            .frame(minWidth: 390, maxWidth: 430, minHeight: 520)
        }
    }

    private var problemDetail: some View {
        GlassPanel(title: "Detail") {
            if let problem = selectedProblem {
                VStack(alignment: .leading, spacing: 12) {
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 5) {
                            Text(problem.title)
                                .font(.system(size: 24, weight: .bold, design: .rounded))
                                .fixedSize(horizontal: false, vertical: true)

                            HStack(spacing: 8) {
                                TagChip(text: problem.difficulty.title, color: color(for: problem.difficulty))
                                TagChip(text: problem.category, color: AshianaTheme.lavender)
                            }
                        }

                        Spacer()
                        if problem.isCompleted {
                            Button("Mark Incomplete") {
                                store.toggleProblemCompletion(id: problem.id)
                            }
                            .buttonStyle(SecondaryPillButtonStyle())
                        } else {
                            Button("Mark Complete") {
                                store.toggleProblemCompletion(id: problem.id)
                            }
                            .buttonStyle(PrimaryPillButtonStyle())
                        }
                    }

                    if let dueDate = problem.review.dueDate {
                        Text("Next review: \(dueDate.formatted(date: .abbreviated, time: .omitted))")
                            .font(.system(size: 12, weight: .medium, design: .rounded))
                            .foregroundStyle(AshianaTheme.textDim)
                    }

                    Divider().overlay(AshianaTheme.border)

                    Text("Learning Notes")
                        .font(.system(size: 13, weight: .semibold, design: .rounded))
                        .foregroundStyle(AshianaTheme.textDim)
                        .textCase(.uppercase)
                        .tracking(1)

                    ScrollView {
                        VStack(alignment: .leading, spacing: 8) {
                            ForEach(problem.notes) { note in
                                NoteCard(note: note) {
                                    store.removeNote(problemID: problem.id, noteID: note.id)
                                }
                            }

                            if problem.notes.isEmpty {
                                PlaceholderView(
                                    title: "No Notes Yet",
                                    systemImage: "note.text",
                                    description: "Capture patterns, edge cases, and mistakes while they are fresh."
                                )
                                .frame(height: 110)
                            }
                        }
                    }
                    .frame(minHeight: 230)

                    Divider().overlay(AshianaTheme.border)

                    Text("Add Note")
                        .font(.system(size: 13, weight: .semibold, design: .rounded))
                        .foregroundStyle(AshianaTheme.textDim)
                        .textCase(.uppercase)
                        .tracking(1)

                    TextEditor(text: $addNoteText)
                        .font(.system(size: 13, weight: .medium, design: .rounded))
                        .frame(minHeight: 110)
                        .padding(6)
                        .background(
                            RoundedRectangle(cornerRadius: 12, style: .continuous)
                                .fill(AshianaTheme.panelStrong)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                                        .stroke(AshianaTheme.border, lineWidth: 1)
                                )
                        )

                    HStack {
                        Spacer()
                        Button("Save Note") {
                            store.addNote(problemID: problem.id, body: addNoteText)
                            addNoteText = ""
                        }
                        .buttonStyle(PrimaryPillButtonStyle())
                        .disabled(addNoteText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                    }
                }
            } else {
                PlaceholderView(
                    title: "Select a Problem",
                    systemImage: "chevron.left.slash.chevron.right",
                    description: "Choose a problem from the left to inspect details and notes."
                )
                .frame(minHeight: 520)
            }
        }
        .frame(maxWidth: .infinity)
    }

    private func color(for difficulty: ProblemDifficulty) -> Color {
        switch difficulty {
        case .easy: return AshianaTheme.mint
        case .medium: return AshianaTheme.amber
        case .hard: return AshianaTheme.coral
        }
    }

    private func handleImport(_ result: Result<[URL], Error>) {
        do {
            guard let url = try result.get().first else { return }
            let content = try String(contentsOf: url)
            let inserted = store.importProblems(rawText: content)
            importMessage = inserted == 0
                ? "No new problems were imported."
                : "Imported \(inserted) new problems."
        } catch {
            importMessage = "Import failed: \(error.localizedDescription)"
        }
    }
}

private struct NoteCard: View {
    let note: LearningNote
    let onDelete: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(note.body)
                .font(.system(size: 13, weight: .medium, design: .rounded))
                .textSelection(.enabled)

            HStack {
                Text(note.updatedAt.formatted(date: .abbreviated, time: .shortened))
                    .font(.system(size: 11, weight: .medium, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)
                Spacer()
                Button(role: .destructive, action: onDelete) {
                    Image(systemName: "trash")
                        .font(.system(size: 11, weight: .semibold))
                }
                .buttonStyle(.plain)
                .foregroundStyle(AshianaTheme.coral)
            }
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

private struct AddProblemSheet: View {
    @Environment(\.dismiss) private var dismiss

    @State private var title = ""
    @State private var category = ""
    @State private var url = ""
    @State private var difficulty: ProblemDifficulty = .medium

    let onSubmit: (String, String, ProblemDifficulty, String?) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Add LeetCode Problem")
                .font(.system(size: 24, weight: .bold, design: .rounded))

            TextField("Title", text: $title)
                .textFieldStyle(AshianaTextFieldStyle())
            TextField("Category", text: $category)
                .textFieldStyle(AshianaTextFieldStyle())
            TextField("URL (optional)", text: $url)
                .textFieldStyle(AshianaTextFieldStyle())

            Picker("Difficulty", selection: $difficulty) {
                ForEach(ProblemDifficulty.allCases) { item in
                    Text(item.title).tag(item)
                }
            }

            HStack {
                Spacer()
                Button("Cancel") { dismiss() }
                    .buttonStyle(SecondaryPillButtonStyle())
                Button("Add") {
                    onSubmit(title, category, difficulty, url.ifBlank(nil))
                    dismiss()
                }
                .buttonStyle(PrimaryPillButtonStyle())
                .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
        }
        .padding(20)
        .frame(width: 460)
        .background(Color.black.opacity(0.35))
    }
}

enum CompletionFilter: CaseIterable {
    case all
    case pending
    case completed

    var title: String {
        switch self {
        case .all: return "All"
        case .pending: return "Pending"
        case .completed: return "Completed"
        }
    }

    func matches(_ problem: LeetCodeProblem) -> Bool {
        switch self {
        case .all: return true
        case .pending: return !problem.isCompleted
        case .completed: return problem.isCompleted
        }
    }
}

private extension String {
    func ifBlank(_ fallback: String?) -> String? {
        let value = trimmingCharacters(in: .whitespacesAndNewlines)
        return value.isEmpty ? fallback : value
    }
}
