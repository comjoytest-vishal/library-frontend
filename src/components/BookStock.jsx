
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  Download,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";

import { getBooks } from "../api/bookApi";
import { getAllocations } from "../api/allocationApi";

/* ------------------------------ Constants ------------------------------ */

const PAGE_SIZE = 9;
const API_LIMIT = 50;

// Database class IDs and display names
const CLASSES = {
  1: "Class 1",
  2: "Class 2",
  3: "Class 3",
  4: "Class 4",
  5: "Class 5",
  6: "Class 6",
  7: "Class 7",
  8: "Class 8",
  9: "NUR",
  10: "LKG",
  11: "UKG",
};

/* ------------------------------ Helpers ------------------------------ */

// Calculate total stock quantity
const sumQty = (items) =>
  items.reduce((total, item) => total + item.qty, 0);

// Calculate allocated quantity
const sumAllocated = (items) =>
  items.reduce((total, item) => total + item.allocatedQty, 0);

// Calculate available quantity
const sumInHand = (items) =>
  items.reduce((total, item) => total + item.inHandQty, 0);

// Export stock report as CSV
const exportCsv = (classes) => {
  const rows = [
    [
      "Class",
      "Book / Subject",
      "Total Stock",
      "Allocated",
      "In Hand",
      "Status",
    ],
  ];

  classes.forEach((c) => {
    c.items.forEach((item) => {
      rows.push([
        c.className,
        `"${item.name.replace(/"/g, '""')}"`,
        item.qty,
        item.allocatedQty,
        item.inHandQty,
        item.inHandQty === 0 ? "Out of Stock" : "In Stock",
      ]);
    });
  });

  const blob = new Blob(
    [rows.map((row) => row.join(",")).join("\n")],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = "book-stock-report.csv";
  a.click();

  URL.revokeObjectURL(url);
};

/* ------------------------------ Component ------------------------------ */

export default function BookStock() {
  const navigate = useNavigate();

  // API data
  const [stockData, setStockData] = useState([]);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filter states
  const [classInput, setClassInput] = useState("all");
  const [searchInput, setSearchInput] = useState("");

  const [applied, setApplied] = useState({
    cls: "all",
    q: "",
  });

  // Frontend pagination
  const [page, setPage] = useState(1);

  /* ------------------------------ Fetch Books and Allocations ------------------------------ */

  useEffect(() => {
    let isMounted = true;

    const fetchAllBooks = async () => {
      try {
        setLoading(true);
        setError("");

        /* ---------- Step 1: Fetch first page of books ---------- */

        const firstResponse = await getBooks({
          page: 1,
          limit: API_LIMIT,
        });

        const firstResult = firstResponse.data;

        if (!firstResult.status) {
          throw new Error(
            firstResult.message || "Unable to fetch book records."
          );
        }

        let allBooks = firstResult.data || [];

        /* ---------- Step 2: Fetch remaining book pages ---------- */

        const totalPages = Number(
          firstResult.pagination?.total_pages || 1
        );

        for (
          let currentPage = 2;
          currentPage <= totalPages;
          currentPage++
        ) {
          const response = await getBooks({
            page: currentPage,
            limit: API_LIMIT,
          });

          const result = response.data;

          if (!result.status) {
            throw new Error(
              result.message ||
                `Unable to fetch book page ${currentPage}.`
            );
          }

          allBooks = [
            ...allBooks,
            ...(result.data || []),
          ];
        }

        /* ---------- Step 3: Format book records ---------- */

        const formattedBooks = allBooks
          .map((book) => ({
            id: book.id,
            name: book.name,
            qty: Number(book.quantity) || 0,
            classLevel: Number(book.class_id),
            allocatedQty: 0,
            inHandQty: 0,
          }))
          .filter(
            (book) =>
              book.name &&
              CLASSES[book.classLevel]
          );

        /* ---------- Step 4: Group books classwise ---------- */

        const groupedBooks = Object.entries(CLASSES)
          .map(([classId, className]) => {
            const classBooks = formattedBooks.filter(
              (book) =>
                book.classLevel === Number(classId)
            );

            return {
              classLevel: Number(classId),
              className,
              items: classBooks,
            };
          })
          .filter(
            (classItem) => classItem.items.length > 0
          );

        /* ---------- Step 5: Fetch allocations classwise ---------- */

        const allocationResults = await Promise.all(
          groupedBooks.map(async (classItem) => {
            const response = await getAllocations({
              class_id: classItem.classLevel,
            });

            const result = response.data;

            if (!result.status) {
              throw new Error(
                result.message ||
                  `Failed to fetch allocations for ${classItem.className}.`
              );
            }

            return {
              classLevel: classItem.classLevel,
              allocations: result.data || [],
            };
          })
        );

        /* ---------- Step 6: Count allocations bookwise ---------- */

        const allocationMap = {};

        allocationResults.forEach(
          ({ classLevel, allocations }) => {
            allocationMap[classLevel] = {};

            allocations.forEach((allocation) => {
              const bookId = allocation.book_id;

              allocationMap[classLevel][bookId] =
                (allocationMap[classLevel][bookId] || 0) + 1;
            });
          }
        );

        /* ---------- Step 7: Calculate in-hand stock ---------- */

        const finalStockData = groupedBooks.map(
          (classItem) => ({
            ...classItem,

            items: classItem.items.map((book) => {
              const allocatedQty =
                allocationMap[classItem.classLevel]?.[
                  book.id
                ] || 0;

              const inHandQty = Math.max(
                0,
                book.qty - allocatedQty
              );

              return {
                ...book,
                allocatedQty,
                inHandQty,
              };
            }),
          })
        );

        /* ---------- Step 8: Update React state ---------- */

        if (isMounted) {
          setStockData(finalStockData);
        }
      } catch (err) {
        console.error("Book stock API error:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Failed to load book stock."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAllBooks();

    return () => {
      isMounted = false;
    };
  }, []);

  /* ------------------------------ Filtering ------------------------------ */

  const filtered = useMemo(() => {
    const q = applied.q.trim().toLowerCase();

    return stockData
      .filter(
        (c) =>
          applied.cls === "all" ||
          c.classLevel === Number(applied.cls)
      )
      .map((c) => ({
        ...c,

        items: q
          ? c.items.filter((item) =>
              item.name.toLowerCase().includes(q)
            )
          : c.items,
      }))
      .filter((c) => c.items.length > 0);
  }, [stockData, applied]);

  /* ------------------------------ Overall Summary ------------------------------ */

  const totalStock = filtered.reduce(
    (total, c) => total + sumQty(c.items),
    0
  );

  const totalAllocated = filtered.reduce(
    (total, c) => total + sumAllocated(c.items),
    0
  );

  const totalInHand = filtered.reduce(
    (total, c) => total + sumInHand(c.items),
    0
  );

  const outOfStock = filtered.reduce(
    (total, c) =>
      total +
      c.items.filter(
        (item) => item.inHandQty === 0
      ).length,
    0
  );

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
    setApplied({
      cls: classInput,
      q: searchInput,
    });

    setPage(1);
  };

  const resetFilter = () => {
    setClassInput("all");
    setSearchInput("");

    setApplied({
      cls: "all",
      q: "",
    });

    setPage(1);
  };

  /* ------------------------------ UI ------------------------------ */

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* Header */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-emerald-900">
              Book Stock Inventory
            </h1>

            <p className="text-sm text-slate-500">
              Track total available book stock across all classes and subjects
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
              Add Stock
            </button>

            <button
              onClick={() => exportCsv(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Export Stock Report (Excel/PDF)
            </button>

          </div>
        </div>

        {/* Filter Bar */}

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">

          <div className="flex flex-col gap-4 xl:flex-row xl:items-center">

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">

              <span className="text-sm font-semibold text-slate-900 whitespace-nowrap">
                Filter Stock by Class:
              </span>

              {/* Class Dropdown */}

              <div className="relative w-full sm:w-44">

                <select
                  value={classInput}
                  onChange={(e) =>
                    setClassInput(e.target.value)
                  }
                  aria-label="Select Class"
                  className="w-full appearance-none rounded-md border border-slate-300 bg-white px-3 py-2 pr-9 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                >
                  <option value="all">
                    All Classes
                  </option>

                  {Object.entries(CLASSES).map(
                    ([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    )
                  )}

                </select>

                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />

              </div>

              {/* Search */}

              <div className="relative w-full sm:w-64">

                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) =>
                    setSearchInput(e.target.value)
                  }
                  onKeyDown={(e) =>
                    e.key === "Enter" && applyFilter()
                  }
                  placeholder="Search book or subject..."
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pl-3 pr-9 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />

                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              </div>

              {/* Filter Buttons */}

              <div className="flex gap-2">

                <button
                  onClick={applyFilter}
                  className="rounded-md bg-emerald-900 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition"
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

            {/* Summary Chips */}

            <div className="flex flex-wrap items-center gap-2 text-xs font-medium xl:ml-auto">

              <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                Total Classes: {filtered.length}
              </span>

              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">
                Total Stock:{" "}
                <b>{totalStock.toLocaleString("en-IN")}</b>
              </span>

              <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-800">
                Allocated:{" "}
                <b>{totalAllocated.toLocaleString("en-IN")}</b>
              </span>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-800">
                In Hand:{" "}
                <b>{totalInHand.toLocaleString("en-IN")}</b>
              </span>

              <span className="rounded-full bg-red-50 px-3 py-1 text-red-700">
                No Stock: {outOfStock} Books
              </span>

            </div>

          </div>

        </section>

        {/* Loading State */}

        {loading && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            Loading book stock and allocation records...
          </div>
        )}

        {/* Error State */}

        {!loading && error && (
          <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-6 text-center">

            <p className="font-medium text-red-700">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-3 rounded-md bg-emerald-900 px-4 py-2 text-sm text-white hover:bg-emerald-800"
            >
              Try Again
            </button>

          </div>
        )}

        {/* Class Cards */}

        {!loading && !error && (
          <>

            {visible.length === 0 ? (

              <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
                No stock found. Try a different class or search term.
              </div>

            ) : (

              <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">

                {visible.map((c) => (

                  <article
                    key={c.classLevel}
                    className="flex flex-col overflow-hidden rounded-lg border border-slate-200 border-t-4 border-t-emerald-800 bg-white shadow-sm hover:shadow-md transition"
                  >

                    {/* Card Header */}

                    <div className="border-b-2 border-amber-600 bg-emerald-50 px-4 py-3">

                      <div className="flex items-center justify-between">

                        <h3 className="text-base font-semibold text-slate-900">
                          {c.className}
                        </h3>

                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                          {c.items.length} Books
                        </span>

                      </div>

                      {/* Class Summary */}

                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">

                        <div>
                          <p className="text-xs text-slate-500">
                            Total Stock
                          </p>

                          <p className="font-bold text-emerald-900">
                            {sumQty(c.items)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            Allocated
                          </p>

                          <p className="font-bold text-amber-700">
                            {sumAllocated(c.items)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500">
                            In Hand
                          </p>

                          <p className="font-bold text-blue-700">
                            {sumInHand(c.items)}
                          </p>
                        </div>

                      </div>

                    </div>

                    {/* Bookwise Stock List */}

                    <ul className="flex-1 divide-y divide-slate-100 px-4">

                      {c.items.map((item) => (

                        <li
                          key={item.id}
                          className="py-3"
                        >

                          {/* Book Name */}

                          <p className="mb-2 text-sm font-medium text-slate-800">
                            {item.name}
                          </p>

                          {/* Quantity Details */}

                          <div className="grid grid-cols-3 gap-2 text-center">

                            {/* Total Stock */}

                            <div className="rounded-md bg-emerald-50 px-2 py-2">

                              <p className="text-[10px] text-emerald-700">
                                Total
                              </p>

                              <p className="text-sm font-bold text-emerald-900">
                                {item.qty}
                              </p>

                            </div>

                            {/* Allocated */}

                            <div className="rounded-md bg-amber-50 px-2 py-2">

                              <p className="text-[10px] text-amber-700">
                                Allocated
                              </p>

                              <p className="text-sm font-bold text-amber-900">
                                {item.allocatedQty}
                              </p>

                            </div>

                            {/* In Hand */}

                            <div
                              className={`rounded-md px-2 py-2 ${
                                item.inHandQty === 0
                                  ? "bg-red-50"
                                  : "bg-blue-50"
                              }`}
                            >

                              <p
                                className={`text-[10px] ${
                                  item.inHandQty === 0
                                    ? "text-red-700"
                                    : "text-blue-700"
                                }`}
                              >
                                In Hand
                              </p>

                              <p
                                className={`text-sm font-bold ${
                                  item.inHandQty === 0
                                    ? "text-red-700"
                                    : "text-blue-900"
                                }`}
                              >
                                {item.inHandQty}
                              </p>

                            </div>

                          </div>

                          {/* Availability Status */}

                          {item.inHandQty === 0 && (
                            <p className="mt-1 text-right text-[11px] font-medium text-red-600">
                              No Books Available in Hand
                            </p>
                          )}

                        </li>

                      ))}

                    </ul>

                  </article>

                ))}

              </div>

            )}

            {/* Pagination */}

            {filtered.length > 0 && (

              <div className="mt-6 flex flex-col items-center justify-center gap-3 text-sm text-slate-600 sm:flex-row sm:gap-4">

                <span>
                  Showing {visible[0].className} to{" "}
                  {visible[visible.length - 1].className} of{" "}
                  {filtered.length} Classes
                </span>

                <div className="flex items-center gap-1">

                  <button
                    onClick={() =>
                      setPage((p) => Math.max(1, p - 1))
                    }
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>

                  {Array.from(
                    { length: totalPages },
                    (_, i) => i + 1
                  ).map((n) => (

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

                  ))}

                  <button
                    onClick={() =>
                      setPage((p) =>
                        Math.min(totalPages, p + 1)
                      )
                    }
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
