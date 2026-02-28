import SwiftUI

struct CoursesView: View {
    @EnvironmentObject private var store: AppStateStore

    @State private var selectedCourseID: UUID?
    @State private var searchText = ""
    @State private var statusFilter: CourseStatus?
    @State private var priorityFilter: CoursePriority?
    @State private var showAddCourse = false
    @State private var showAddSession = false

    private var filteredCourses: [Course] {
        store.courses
            .filter { course in
                let matchesSearch = searchText.isEmpty ||
                    course.title.localizedCaseInsensitiveContains(searchText) ||
                    course.platform.localizedCaseInsensitiveContains(searchText) ||
                    course.tags.joined(separator: " ").localizedCaseInsensitiveContains(searchText)
                let matchesStatus = statusFilter == nil || course.status == statusFilter
                let matchesPriority = priorityFilter == nil || course.priority == priorityFilter
                return matchesSearch && matchesStatus && matchesPriority
            }
            .sorted { $0.createdAt > $1.createdAt }
    }

    private var selectedCourse: Course? {
        guard let selectedCourseID else { return nil }
        return store.courses.first(where: { $0.id == selectedCourseID })
    }

    var body: some View {
        PageShell {
            PageHeader(title: "Courses", subtitle: "Unify progress across platforms and sessions.") {
                Button("Add Course") {
                    showAddCourse = true
                }
                .buttonStyle(PrimaryPillButtonStyle())
            }

            GlassPanel {
                HStack(spacing: 10) {
                    TextField("Search title, platform, tags", text: $searchText)
                        .textFieldStyle(AshianaTextFieldStyle())

                    Picker("Status", selection: $statusFilter) {
                        Text("All").tag(Optional<CourseStatus>.none)
                        ForEach(CourseStatus.allCases) { status in
                            Text(status.title).tag(Optional(status))
                        }
                    }
                    .frame(width: 140)

                    Picker("Priority", selection: $priorityFilter) {
                        Text("All").tag(Optional<CoursePriority>.none)
                        ForEach(CoursePriority.allCases) { priority in
                            Text(priority.title).tag(Optional(priority))
                        }
                    }
                    .frame(width: 140)

                    Spacer(minLength: 0)
                    TagChip(text: "\(filteredCourses.count) courses", color: AshianaTheme.cyan)
                }
            }

            HStack(alignment: .top, spacing: 14) {
                GlassPanel(title: "Catalog") {
                    List(selection: $selectedCourseID) {
                        ForEach(filteredCourses) { course in
                            VStack(alignment: .leading, spacing: 5) {
                                HStack {
                                    Text(course.title)
                                        .font(.system(size: 13, weight: .semibold, design: .rounded))
                                    Spacer(minLength: 8)
                                    Text("\(Int(course.progress * 100))%")
                                        .font(.system(size: 11, weight: .bold, design: .rounded))
                                        .monospacedDigit()
                                        .foregroundStyle(AshianaTheme.cyan)
                                }
                                Text("\(course.platform) · \(course.status.title)")
                                    .font(.system(size: 11, weight: .medium, design: .rounded))
                                    .foregroundStyle(AshianaTheme.textDim)
                            }
                            .tag(course.id)
                            .padding(.vertical, 2)
                        }
                    }
                    .listStyle(.plain)
                    .scrollContentBackground(.hidden)
                    .frame(minWidth: 340, maxWidth: 390, minHeight: 520)
                }

                GlassPanel(title: "Detail") {
                    if let course = selectedCourse {
                        CourseDetailView(course: course) {
                            showAddSession = true
                        }
                    } else {
                        PlaceholderView(title: "Select a Course", systemImage: "books.vertical", description: "Pick a course to inspect progress and session history.")
                            .frame(minHeight: 520)
                    }
                }
                .frame(maxWidth: .infinity)
            }
        }
        .sheet(isPresented: $showAddCourse) {
            AddCourseSheet { title, platform, priority, tags in
                store.addCourse(title: title, platform: platform, priority: priority, tags: tags)
            }
            .presentationDetents([.height(320)])
        }
        .sheet(isPresented: $showAddSession) {
            if let selectedCourse {
                AddCourseSessionSheet(course: selectedCourse) { minutes, notes, date in
                    store.addCourseSession(courseID: selectedCourse.id, minutes: minutes, notes: notes, date: date)
                }
                .presentationDetents([.height(430)])
            }
        }
    }
}

private struct CourseDetailView: View {
    let course: Course
    let onAddSession: () -> Void

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(course.title)
                            .font(.system(size: 27, weight: .bold, design: .rounded))
                            .fixedSize(horizontal: false, vertical: true)
                        Text(course.platform)
                            .font(.system(size: 12, weight: .medium, design: .rounded))
                            .foregroundStyle(AshianaTheme.textDim)
                    }
                    Spacer()
                    Button("Add Session", action: onAddSession)
                        .buttonStyle(PrimaryPillButtonStyle())
                }

                HStack(spacing: 8) {
                    TagChip(text: course.status.title, color: AshianaTheme.cyan)
                    TagChip(text: course.priority.title, color: AshianaTheme.amber)
                    TagChip(text: "\(course.sessions.count) sessions", color: AshianaTheme.lavender)
                }

                ProgressView(value: course.progress)
                    .tint(AshianaTheme.mint)
                Text("\(Int(course.progress * 100))% complete")
                    .font(.system(size: 12, weight: .medium, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)

                if !course.tags.isEmpty {
                    HStack(spacing: 6) {
                        ForEach(course.tags, id: \.self) { tag in
                            TagChip(text: "#\(tag)", color: AshianaTheme.lavender)
                        }
                    }
                }

                Divider().overlay(AshianaTheme.border)
                Text("Session History")
                    .font(.system(size: 12, weight: .semibold, design: .rounded))
                    .foregroundStyle(AshianaTheme.textDim)
                    .textCase(.uppercase)
                    .tracking(1)

                if course.sessions.isEmpty {
                    PlaceholderView(title: "No Sessions", systemImage: "clock.badge.questionmark", description: "Log your first learning session to start the timeline.")
                        .frame(height: 160)
                } else {
                    ForEach(course.sessions.sorted { $0.date > $1.date }) { session in
                        VStack(alignment: .leading, spacing: 5) {
                            HStack {
                                Text(session.date.formatted(date: .abbreviated, time: .shortened))
                                    .font(.system(size: 12, weight: .semibold, design: .rounded))
                                Spacer()
                                Text("\(session.minutes) min")
                                    .font(.system(size: 12, weight: .bold, design: .rounded))
                                    .monospacedDigit()
                            }
                            if !session.notes.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                                Text(session.notes)
                                    .font(.system(size: 12, weight: .medium, design: .rounded))
                                    .foregroundStyle(AshianaTheme.textDim)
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
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(minHeight: 520)
    }
}

private struct AddCourseSheet: View {
    @Environment(\.dismiss) private var dismiss

    @State private var title = ""
    @State private var platform = ""
    @State private var priority: CoursePriority = .medium
    @State private var tags = ""

    let onSubmit: (String, String, CoursePriority, [String]) -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Add Course")
                .font(.system(size: 23, weight: .bold, design: .rounded))

            TextField("Title", text: $title)
                .textFieldStyle(AshianaTextFieldStyle())
            TextField("Platform", text: $platform)
                .textFieldStyle(AshianaTextFieldStyle())
            TextField("Tags (comma separated)", text: $tags)
                .textFieldStyle(AshianaTextFieldStyle())

            Picker("Priority", selection: $priority) {
                ForEach(CoursePriority.allCases) { item in
                    Text(item.title).tag(item)
                }
            }

            HStack {
                Spacer()
                Button("Cancel") { dismiss() }
                    .buttonStyle(SecondaryPillButtonStyle())
                Button("Add") {
                    let parsedTags = tags
                        .split(separator: ",")
                        .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
                        .filter { !$0.isEmpty }

                    onSubmit(title, platform, priority, parsedTags)
                    dismiss()
                }
                .buttonStyle(PrimaryPillButtonStyle())
                .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
        }
        .padding(20)
        .frame(width: 470)
        .background(Color.black.opacity(0.35))
    }
}

private struct AddCourseSessionSheet: View {
    @Environment(\.dismiss) private var dismiss

    let course: Course
    let onSubmit: (Int, String, Date) -> Void

    @State private var minutes = 60
    @State private var date = Date()
    @State private var notes = ""

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Add Session")
                .font(.system(size: 23, weight: .bold, design: .rounded))
            Text(course.title)
                .font(.system(size: 12, weight: .medium, design: .rounded))
                .foregroundStyle(AshianaTheme.textDim)

            DatePicker("Date", selection: $date)
            Stepper("Minutes: \(minutes)", value: $minutes, in: 5...600, step: 5)

            TextEditor(text: $notes)
                .font(.system(size: 13, weight: .medium, design: .rounded))
                .frame(minHeight: 130)
                .padding(6)
                .background(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .fill(AshianaTheme.panelStrong)
                        .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(AshianaTheme.border, lineWidth: 1))
                )

            HStack {
                Spacer()
                Button("Cancel") { dismiss() }
                    .buttonStyle(SecondaryPillButtonStyle())
                Button("Save") {
                    onSubmit(minutes, notes, date)
                    dismiss()
                }
                .buttonStyle(PrimaryPillButtonStyle())
            }
        }
        .padding(20)
        .frame(width: 500)
        .background(Color.black.opacity(0.35))
    }
}
