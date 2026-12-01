import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Plus,
    Download,
    Search,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Check,
    X,
    Loader2,
    BookOpen,
    AlertCircle,
    ArrowLeft,
} from "lucide-react";

import { getStudents } from "../api/studentApi";
import { getBooks } from "../api/bookApi";
import {
    getAllocations,
    createAllocation,
    deleteAllocation,
} from "../api/allocationApi";

/* ------------------------------ Constants ------------------------------ */

const CLASSES = [
    { id: 1, name: "1" },
    { id: 2, name: "2" },
    { id: 3, name: "3" },
    { id: 4, name: "4" },
    { id: 5, name: "5" },
    { id: 6, name: "6" },
    { id: 7, name: "7" },
    { id: 8, name: "8" },
    { id: 9, name: "NUR" },
    { id: 10, name: "LKG" },
    { id: 11, name: "UKG" },
];

const PAGE_SIZE = 9;

/* ------------------------------ Helpers ------------------------------ */

// Fetch all API pages
const fetchAllPages = async (apiFunction, classId) => {

    const firstResponse = await apiFunction({
        class_id: classId,
        page: 1,
        limit: 50,
    });

    const firstResult = firstResponse.data;

    if (!firstResult.status) {
        throw new Error(firstResult.message || "Failed to fetch data");
    }

    const firstData = firstResult.data || [];

    const totalPages = Number(
        firstResult.pagination?.total_pages || 1
    );

    if (totalPages <= 1) {
        return firstData;
    }

    const requests = Array.from(
        { length: totalPages - 1 },
        (_, index) =>
            apiFunction({
                class_id: classId,
                page: index + 2,
                limit: 50,
            })
    );

    const responses = await Promise.all(requests);

    const remainingData = responses.flatMap((response) => {

        const result = response.data;

        if (!result.status) {
            throw new Error(result.message || "Failed to fetch data");
        }

        return result.data || [];
    });

    return [...firstData, ...remainingData];
};


// Fetch saved allocations for a class (not paginated on the backend)
const fetchAllocations = async (classId) => {

    const response = await getAllocations({ class_id: classId });

    const result = response.data;

    if (!result.status) {
        throw new Error(result.message || "Failed to fetch allocations");
    }

    return result.data || [];
};


// Unique key for a student + book pair
const pairKey = (studentId, bookId) => `${studentId}-${bookId}`;


// True when current marks differ from what is saved in the database
const isDirty = (marks, savedMarks) =>
    marks.some((mark, i) => mark !== savedMarks[i]);


// Student book receiving status
const getStatus = (marks) => {

    if (marks.length === 0) {
        return {
            key: "none",
            label: "No Books",
            cls: "bg-slate-100 text-slate-600",
        };
    }

    if (marks.every(Boolean)) {
        return {
            key: "full",
            label: "Fully Received",
            cls: "bg-emerald-100 text-emerald-800",
        };
    }

    if (!marks.some(Boolean)) {
        return {
            key: "none",
            label: "Not Received",
            cls: "bg-red-100 text-red-700",
        };
    }

    return {
        key: "partial",
        label: "Partially Received",
        cls: "bg-amber-100 text-amber-800",
    };
};


const pad = (n) => String(n).padStart(2, "0");


// Pagination numbers
const pageList = (current, total) => {

    const pages = new Set([
        1,
        total,
        current - 1,
        current,
        current + 1,
    ]);

    const sorted = [...pages]
        .filter((p) => p >= 1 && p <= total)
        .sort((a, b) => a - b);

    const result = [];

    sorted.forEach((p, i) => {

        if (i > 0 && p - sorted[i - 1] > 1) {
            result.push("..." + p);
        }

        result.push(p);
    });

    return result;
};


// Export CSV
const exportCsv = (rows, books, classId) => {

    const escapeCsv = (value) =>
        `"${String(value ?? "").replace(/"/g, '""')}"`;

    const header = [
        "Class",
        "Roll",
        "Name",
        "Status",
        "Received",
        "Not Received",
    ];

    const lines = rows.map((student) => {

        const received = books.filter(
            (_, i) => student.marks[i]
        ).map((book) => book.name);

        const missing = books.filter(
            (_, i) => !student.marks[i]
        ).map((book) => book.name);

        return [
            classId,
            student.roll,
            student.name,
            getStatus(student.marks).label,
            received.join("; "),
            missing.join("; "),
        ].map(escapeCsv).join(",");
    });

    const blob = new Blob(
        ["\uFEFF" + [header.map(escapeCsv).join(","), ...lines].join("\n")],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");

    a.href = url;
    a.download = "book-distribution-report.csv";
    a.click();

    URL.revokeObjectURL(url);
};


/* ------------------------------ Component ------------------------------ */

export default function BookDistribution() {

    const navigate = useNavigate();

    // Class selection
    const [classInput, setClassInput] = useState("");

    // Search
    const [searchInput, setSearchInput] = useState("");
    const [applied, setApplied] = useState("");

    // API data
    const [students, setStudents] = useState([]);
    const [books, setBooks] = useState([]);

    // Loading and error
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Retry API request
    const [retryCount, setRetryCount] = useState(0);

    // Pagination
    const [page, setPage] = useState(1);

    // Request tracking
    const requestId = useRef(0);


    /* ------------------------------ API Fetch ------------------------------ */

    useEffect(() => {

        if (!classInput) {

            requestId.current++;

            setStudents([]);
            setBooks([]);
            setLoading(false);
            setError("");

            return;
        }

        const currentRequest = ++requestId.current;

        const loadData = async () => {

            setLoading(true);
            setError("");

            setStudents([]);
            setBooks([]);

            try {

                // Fetch students, books and saved allocations simultaneously
                const [studentData, bookData, allocationData] = await Promise.all([

                    fetchAllPages(getStudents, classInput),

                    fetchAllPages(getBooks, classInput),

                    fetchAllocations(classInput),

                ]);

                if (currentRequest !== requestId.current) {
                    return;
                }

                // Fast lookup of saved allocations
                const allocatedSet = new Set(
                    allocationData.map((item) =>
                        pairKey(item.student_id, item.book_id)
                    )
                );

                // Initialize marks from the database
                const initializedStudents = studentData.map((student) => {

                    const marks = bookData.map((book) =>
                        allocatedSet.has(pairKey(student.id, book.id))
                    );

                    return {
                        ...student,
                        marks,
                        savedMarks: [...marks], // last state saved in database
                        dirty: false,
                        saving: false,
                        rowError: "",
                        lastUpdated: "Not updated",
                    };
                });

                setStudents(initializedStudents);
                setBooks(bookData);

            } catch (err) {

                if (currentRequest !== requestId.current) {
                    return;
                }

                console.error("Book distribution error:", err);

                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load students and books."
                );

            } finally {

                if (currentRequest === requestId.current) {
                    setLoading(false);
                }
            }
        };

        loadData();

        setPage(1);

    }, [classInput, retryCount]);


    /* ------------------------------ Search ------------------------------ */

    const filtered = useMemo(() => {

        const q = applied.trim().toLowerCase();

        return students.filter((student) =>

            !q ||
            student.name?.toLowerCase().includes(q) ||
            String(student.roll ?? "").toLowerCase().includes(q)

        );

    }, [students, applied]);


    /* ------------------------------ Status Counts ------------------------------ */

    const counts = useMemo(() => {

        const c = {
            full: 0,
            partial: 0,
            none: 0,
        };

        filtered.forEach((student) => {

            if (student.marks.length === 0) {
                return;
            }

            c[getStatus(student.marks).key]++;

        });

        return c;

    }, [filtered]);


    /* ------------------------------ Pagination ------------------------------ */

    const totalPages = Math.max(
        1,
        Math.ceil(filtered.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const start = (currentPage - 1) * PAGE_SIZE;

    const visible = filtered.slice(
        start,
        start + PAGE_SIZE
    );


    /* ------------------------------ Filter Actions ------------------------------ */

    const applyFilter = () => {

        setApplied(searchInput);
        setPage(1);

    };


    const resetFilter = () => {

        setClassInput("");
        setSearchInput("");
        setApplied("");
        setPage(1);

    };


    /* ------------------------------ Mark Book ------------------------------ */

    const toggleSubject = (studentId, index) => {

        setStudents((prev) =>

            prev.map((student) => {

                if (student.id !== studentId || student.saving) {
                    return student;
                }

                const marks = student.marks.map((mark, i) =>
                    i === index ? !mark : mark
                );

                return {
                    ...student,
                    marks,

                    // Dirty only while different from the saved state
                    dirty: isDirty(marks, student.savedMarks),

                    rowError: "",
                };

            })

        );

    };


    /* ------------------------------ Update Status (save to API) ------------------------------ */

    const updateStatus = async (studentId) => {

        const student = students.find((s) => s.id === studentId);

        if (!student || student.saving || !student.dirty) {
            return;
        }

        // Snapshot at the moment of click
        const snapshotMarks = [...student.marks];
        const snapshotSaved = [...student.savedMarks];

        // Only send what actually changed
        const jobs = [];

        books.forEach((book, i) => {

            if (snapshotMarks[i] === snapshotSaved[i]) {
                return;
            }

            jobs.push({
                index: i,
                allocate: snapshotMarks[i],
                payload: {
                    student_id: studentId,
                    book_id: book.id,
                },
            });

        });

        if (jobs.length === 0) {
            return;
        }

        setStudents((prev) =>
            prev.map((s) =>
                s.id === studentId
                    ? { ...s, saving: true, rowError: "" }
                    : s
            )
        );

        const results = await Promise.allSettled(
            jobs.map((job) =>
                job.allocate
                    ? createAllocation(job.payload)
                    : deleteAllocation(job.payload)
            )
        );

        const newSaved = [...snapshotSaved];

        let failed = 0;
        let lastMessage = "";

        results.forEach((result, k) => {

            const job = jobs[k];

            // The backend can answer HTTP 200 with status:false, so read the body
            const body =
                result.status === "fulfilled"
                    ? result.value.data
                    : result.reason?.response?.data;

            const message = body?.message || "";

            const ok =
                body?.status === true ||
                // Already in the wanted state on the server
                (job.allocate && /already allocated/i.test(message)) ||
                (!job.allocate && /not found/i.test(message));

            if (ok) {
                newSaved[job.index] = job.allocate;
            } else {
                failed++;
                lastMessage =
                    message ||
                    result.reason?.message ||
                    "Request failed";
            }

        });

        setStudents((prev) =>

            prev.map((s) =>

                s.id === studentId

                    ? {
                        ...s,
                        savedMarks: newSaved,
                        dirty: isDirty(s.marks, newSaved),
                        saving: false,
                        rowError: failed
                            ? `${failed} change(s) failed: ${lastMessage}`
                            : "",
                        lastUpdated:
                            failed === jobs.length
                                ? s.lastUpdated
                                : "Today",
                    }

                    : s

            )

        );

    };


    /* ------------------------------ Export ------------------------------ */

    const handleExport = () => {

        exportCsv(filtered, books, classInput);

    };


    /* ------------------------------ UI ------------------------------ */

    return (

        <div className="min-h-screen bg-slate-50 flex flex-col">

            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

                {/* Header */}

                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

                    <div>

                        <h1 className="text-2xl sm:text-3xl font-bold text-emerald-900">
                            Student Book Distribution
                        </h1>

                        <p className="text-sm text-slate-500">
                            Mark and track received textbooks per student by class
                        </p>

                    </div>


                    <div className="flex flex-wrap gap-3">

                        <button
                            onClick={() => navigate("/dashboard")}
                            className="inline-flex items-center gap-2 rounded-md bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition"
                        >
                             <ArrowLeft size={20} />
      Back to Dashboard
                        </button>

<button
                            onClick={() => navigate("/book-entry")}
                            className="inline-flex items-center gap-2 rounded-md bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition"
                        >
                            <Plus className="h-4 w-4" />
                            Issue New Book
                        </button>

                        <button
                            onClick={handleExport}
                            disabled={!classInput || filtered.length === 0 || loading}
                            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition"
                        >
                            <Download className="h-4 w-4" />
                            Export Distribution Report (CSV)
                        </button>

                    </div>

                </div>


                {/* Filter Bar */}

                <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center">

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

                            <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                                Filter Records:
                            </span>


                            {/* Class Dropdown */}

                            <div className="relative w-full sm:w-40">

                                <span className="absolute -top-2 left-2 bg-white px-1 text-[10px] text-slate-500">
                                    Select Class
                                </span>

                                <select
                                    value={classInput}
                                    onChange={(e) => {
                                        setClassInput(e.target.value);
                                        setSearchInput("");
                                        setApplied("");
                                        setPage(1);
                                    }}
                                    className="w-full appearance-none rounded-md border border-slate-300 bg-white px-3 py-2 pr-9 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                                >
                                    <option value="">Select Class</option>

                                    {CLASSES.map((cls) => (
                                        <option key={cls.id} value={cls.id}>
                                            {cls.name}
                                        </option>
                                    ))}
                                </select>

                                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

                            </div>


                            {/* Search */}

                            <div className="relative w-full sm:w-64">

                                <input
                                    type="text"
                                    value={searchInput}
                                    onChange={(e) => setSearchInput(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && applyFilter()}
                                    placeholder="Search Student Name..."
                                    disabled={!classInput || loading}
                                    className="w-full rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700 disabled:bg-slate-100"
                                />

                                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                            </div>


                            {/* Filter Buttons */}

                            <div className="flex gap-2">

                                <button
                                    onClick={applyFilter}
                                    disabled={!classInput || loading}
                                    className="rounded-md bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50 transition"
                                >
                                    Apply Filter
                                </button>

                                <button
                                    onClick={resetFilter}
                                    className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
                                >
                                    Reset
                                </button>

                            </div>

                        </div>


                        {/* Summary */}

                        {classInput && !loading && !error && (

                            <p className="text-sm text-slate-700 xl:ml-auto">

                                Total Students:
                                <b className="text-emerald-800">
                                    {" "}{filtered.length}
                                </b>

                                <span className="mx-1.5">•</span>

                                Fully Received:
                                <b className="text-emerald-800">
                                    {" "}{counts.full}
                                </b>

                                <span className="mx-1.5">•</span>

                                Partially Received:
                                <b className="text-amber-700">
                                    {" "}{counts.partial}
                                </b>

                                <span className="mx-1.5">•</span>

                                Not Received:
                                <b className="text-red-700">
                                    {" "}{counts.none}
                                </b>

                            </p>

                        )}

                    </div>

                </section>


                {/* Initial State */}

                {!classInput && (

                    <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">

                        <BookOpen className="mx-auto h-12 w-12 text-emerald-800" />

                        <h3 className="mt-3 text-lg font-semibold text-slate-800">
                            Select a Class
                        </h3>

                        <p className="text-sm text-slate-500">
                            Select a class to view students and their textbooks.
                        </p>

                    </div>

                )}


                {/* Loading State */}

                {classInput && loading && (

                    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">

                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-800" />

                        <p className="mt-3 text-sm text-slate-600">
                            Loading students and books...
                        </p>

                    </div>

                )}


                {/* Error State */}

                {classInput && !loading && error && (

                    <div className="mt-6 rounded-xl border border-red-200 bg-white p-8 text-center">

                        <AlertCircle className="mx-auto h-8 w-8 text-red-600" />

                        <p className="mt-2 text-sm text-red-700">
                            {error}
                        </p>

                        <button
                            onClick={() => setRetryCount((prev) => prev + 1)}
                            className="mt-3 rounded-md bg-emerald-900 px-4 py-2 text-sm text-white hover:bg-emerald-800"
                        >
                            Retry
                        </button>

                    </div>

                )}


                {/* Student Cards */}

                {classInput && !loading && !error && (

                    <>

                        {visible.length === 0 ? (

                            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">

                                No students found. Try a different class or name.

                            </div>

                        ) : (

                            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                                {visible.map((student) => {

                                    const status = getStatus(student.marks);

                                    return (

                                        <article
                                            key={student.id}
                                            className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition"
                                        >

                                            {/* Student Information */}

                                            <div className="flex items-start justify-between gap-2">

                                                <div className="min-w-0">

                                                    <h3 className="truncate text-lg font-semibold text-slate-900">
                                                        {student.name}
                                                    </h3>

                                                    <p className="text-sm text-slate-500">
                                                        Class {CLASSES.find((cls) => cls.id === Number(classInput))?.name} • Roll: {pad(student.roll)}
                                                    </p>

                                                </div>

                                                <span
                                                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${status.cls}`}
                                                >
                                                    {status.label}
                                                </span>

                                            </div>


                                            {/* Book List */}

                                            <ul className="mt-2 space-y-1.5">

                                                {books.map((book, index) => {

                                                    const received = student.marks[index];

                                                    const inputId = `${student.id}-${book.id}`;

                                                    return (

                                                        <li key={book.id}>

                                                            <label
                                                                htmlFor={inputId}
                                                                className="flex cursor-pointer items-center gap-2 text-sm text-slate-800"
                                                            >

                                                                <input
                                                                    id={inputId}
                                                                    type="checkbox"
                                                                    checked={received}
                                                                    disabled={student.saving}
                                                                    onChange={() =>
                                                                        toggleSubject(student.id, index)
                                                                    }
                                                                    className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                                                                />

                                                                <span className="min-w-0 break-words">
                                                                    {book.name}
                                                                </span>

                                                                <span className="text-slate-400">
                                                                    —
                                                                </span>

                                                                {received ? (

                                                                    <span className="inline-flex shrink-0 items-center gap-1 text-green-700">

                                                                        <Check className="h-4 w-4" />

                                                                        <span className="text-slate-800">
                                                                            (Received)
                                                                        </span>

                                                                    </span>

                                                                ) : (

                                                                    <span className="inline-flex shrink-0 items-center gap-1 text-red-600">

                                                                        <X className="h-4 w-4" />

                                                                        <span className="text-slate-800">
                                                                            (Not Received)
                                                                        </span>

                                                                    </span>

                                                                )}

                                                            </label>

                                                        </li>

                                                    );

                                                })}

                                            </ul>


                                            {/* No Books */}

                                            {books.length === 0 && (

                                                <p className="mt-3 text-sm text-slate-500">
                                                    No books available for this class.
                                                </p>

                                            )}


                                            {/* Save error for this student */}

                                            {student.rowError && (

                                                <p className="mt-3 flex items-start gap-1.5 text-xs text-red-700">

                                                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />

                                                    <span>{student.rowError}</span>

                                                </p>

                                            )}


                                            {/* Update Status */}

                                            <div className="mt-auto flex items-center justify-between gap-2 pt-3">

                                                <button
                                                    onClick={() => updateStatus(student.id)}
                                                    disabled={!student.dirty || student.saving}
                                                    className="inline-flex items-center gap-1.5 rounded-md bg-emerald-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 transition"
                                                >
                                                    {student.saving && (
                                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                    )}

                                                    {student.saving ? "Saving..." : "Update Status"}
                                                </button>


                                                {student.dirty ? (

                                                    <span className="text-xs font-medium text-amber-700">
                                                        Unsaved changes
                                                    </span>

                                                ) : (

                                                    <span className="text-xs text-slate-500">
                                                        Last updated: {student.lastUpdated}
                                                    </span>

                                                )}

                                            </div>

                                        </article>

                                    );

                                })}

                            </div>

                        )}


                        {/* Pagination */}

                        {filtered.length > 0 && (

                            <div className="mt-6 flex flex-col items-center justify-center gap-3 text-sm text-slate-600 sm:flex-row sm:gap-4">

                                <span>
                                    Showing {start + 1}–
                                    {Math.min(start + PAGE_SIZE, filtered.length)}
                                    {" "}of {filtered.length} Students in Class {classInput}
                                </span>


                                <div className="flex flex-wrap items-center justify-center gap-1">

                                    <button
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                        Previous
                                    </button>


                                    {pageList(currentPage, totalPages).map((n) =>

                                        typeof n === "string" ? (

                                            <span key={n} className="px-1 text-slate-400">
                                                …
                                            </span>

                                        ) : (

                                            <button
                                                key={n}
                                                onClick={() => setPage(n)}
                                                className={`h-8 w-8 rounded text-sm font-medium transition ${
                                                    n === currentPage
                                                        ? "bg-emerald-900 text-white"
                                                        : "text-slate-700 hover:bg-slate-200"
                                                }`}
                                            >
                                                {n}
                                            </button>

                                        )

                                    )}


                                    <button
                                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        Next
                                        <ChevronRight className="h-4 w-4" />
                                    </button>

                                </div>

                            </div>

                        )}

                    </>

                )}

            </main>


          

            

        </div>

    );

}