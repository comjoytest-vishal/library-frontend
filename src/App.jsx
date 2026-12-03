
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import BookEntry from "./components/BookEntry";
import StudentEntry from "./components/StudentEntry";
import BookRecords from "./components/BookRecords";
import BookStock from "./components/BookStock";
import StudentRecords from "./components/StudentRecords";
import BookDistribution from "./components/BookDistribution";

import ProtectedRoute from "./components/ProtectedRoute";
import GuestRoute from "./components/GuestRoute";

function App() {
  return (
    <BrowserRouter basename="/library">
      <Routes>

        {/* Default route */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Guest-only routes */}
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
        </Route>

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>

          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/book-entry" element={<BookEntry />} />
          <Route path="/student-entry" element={<StudentEntry />} />
          <Route path="/student-records" element={<StudentRecords />} />
          <Route path="/book-records" element={<BookRecords />} />
          <Route path="/book-stock" element={<BookStock />} />
          <Route path="/book-distribution" element={<BookDistribution />} />

        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
