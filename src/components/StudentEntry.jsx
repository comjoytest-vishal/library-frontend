import React, { useState } from "react";
import {
  UserRound,
  GraduationCap,
  Hash,
  Phone,
  MapPin,
  ChevronDown,
  Loader2,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { createStudent } from "../api/studentApi";


function StudentEntry() {
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    class_id: "",
    roll: "",
    phone: "",
    address: "",
  });

  // Submit states
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Available classes
  const classes = [
    { id: 1, name: "Class 1" },
    { id: 2, name: "Class 2" },
    { id: 3, name: "Class 3" },
    { id: 4, name: "Class 4" },
    { id: 5, name: "Class 5" },
    { id: 6, name: "Class 6" },
    { id: 7, name: "Class 7" },
    { id: 8, name: "Class 8" },
    { id: 9, name: "NUR" },
    { id: 10, name: "LKG" },
    { id: 11, name: "UKG" },
  ];

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setMessage("");
    setError("");
  };

  // Submit student data
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    // Validate phone number
    if (!/^[0-9]{10}$/.test(formData.phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    try {
      setLoading(true);

      // Prepare data for backend
      const studentData = {
        name: formData.name.trim(),
        class_id: Number(formData.class_id),
        roll: Number(formData.roll),
        phone: formData.phone,
        address: formData.address.trim(),
      };

      // API call
      const response = await createStudent(studentData);

      // Check API response
      if (response.data?.status === false) {
        throw new Error(
          response.data.message || "Failed to register student."
        );
      }

      // Success
      setMessage("Student registered successfully!");

      // Reset form
      setFormData({
        name: "",
        class_id: "",
        roll: "",
        phone: "",
        address: "",
      });

    } catch (err) {
      console.error("Student entry error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-4 py-8 bg-[#faf9f5]">

      {/* Main Card */}
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-xl px-5 py-7 sm:px-7 sm:py-6">

        {/* Back Button (top-left inside card) */}
        <div className="mb-3 -ml-2">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-[#064b38] font-semibold text-sm sm:text-base hover:bg-green-50 transition-colors"
          >
            <ArrowLeft size={20} />
            Back to Dashboard
          </button>
        </div>

        {/* Header */}
        <div className="text-center mb-7">

          <div className="w-12 h-12 rounded-full bg-green-50 text-[#064b38] flex items-center justify-center mx-auto mb-3">
            <GraduationCap size={27} />
          </div>

          <h1 className="text-2xl sm:text-[28px] font-bold text-[#064b38] mb-1">
            Add New Student Entry
          </h1>

          <p className="text-sm sm:text-base text-gray-600">
            Fill in the details below to register a new student
          </p>

        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Student Name */}
          <div>

            <label
              htmlFor="studentName"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Student Name
            </label>

            <div className="relative">

              <UserRound
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                id="studentName"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter student's full name"
                required
                className="w-full h-11 pl-10 pr-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>
          </div>

          {/* Class */}
          <div>

            <label
              htmlFor="studentClass"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Class
            </label>

            <div className="relative">

              <GraduationCap
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
              />

              <select
                id="studentClass"
                name="class_id"
                value={formData.class_id}
                onChange={handleChange}
                required
                className="w-full h-11 appearance-none pl-10 pr-10 border border-gray-300 rounded-lg bg-white text-sm sm:text-base text-gray-600 outline-none cursor-pointer focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              >

                <option value="" disabled>
                  Select Class / Grade
                </option>

                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name}
                  </option>
                ))}

              </select>

              <ChevronDown
                size={19}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
              />

            </div>
          </div>

          {/* Roll Number */}
          <div>

            <label
              htmlFor="rollNumber"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Roll Number
            </label>

            <div className="relative">

              <Hash
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="number"
                id="rollNumber"
                name="roll"
                value={formData.roll}
                onChange={handleChange}
                placeholder="Enter student's roll number"
                min="1"
                required
                className="w-full h-11 pl-10 pr-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>
          </div>

          {/* Phone */}
          <div>

            <label
              htmlFor="studentPhone"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Phone Number
            </label>

            <div className="relative">

              <Phone
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="tel"
                id="studentPhone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter 10-digit phone number"
                pattern="[0-9]{10}"
                maxLength={10}
                required
                className="w-full h-11 pl-10 pr-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>
          </div>

          {/* Address */}
          <div>

            <label
              htmlFor="studentAddress"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Address
            </label>

            <div className="relative">

              <MapPin
                size={19}
                className="absolute left-3 top-4 text-gray-400"
              />

              <textarea
                id="studentAddress"
                name="address"
                value={formData.address}
                onChange={handleChange}
                rows={3}
                placeholder="Enter student's full address"
                required
                className="w-full min-h-[90px] resize-y pl-10 pr-3 py-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>
          </div>

          {/* Success Message */}
          {message && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 text-green-700 text-sm">
              <CheckCircle size={19} />
              <span>{message}</span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
              <AlertCircle size={19} />
              <span>{error}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">

            <button
  type="submit"
  disabled={loading}
  className="w-full sm:w-auto sm:flex-1 h-11 rounded-lg bg-[#07543e] hover:bg-[#063e2f] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2"
>

              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                "Submit Student Entry"
              )}

            </button>

           <button
  type="button"
  onClick={() => window.history.back()}
  disabled={loading}
  className="w-full sm:w-auto h-11 px-5 rounded-lg border border-gray-300 bg-white hover:bg-gray-100 text-gray-900 font-semibold text-sm sm:text-base transition-colors"
>
  Cancel
</button>

          </div>

        </form>
      </div>
    </div>
  );
}

export default StudentEntry;