import React, { useState } from "react";
import {
  BookOpen,
  IndianRupee,
  Hash,
  ImagePlus,
  ChevronDown,
  Loader2,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { createBook } from "../api/bookApi";

function BookEntry() {
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    quantity: "",
    class_id: "",
    image_link: "",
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

  // Submit book data
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (!formData.name.trim()) {
      setError("Please enter the book name.");
      return;
    }

    if (!formData.class_id) {
      setError("Please select a class.");
      return;
    }

    if (Number(formData.price) < 0 || formData.price === "") {
      setError("Please enter a valid book price.");
      return;
    }

    if (
      formData.quantity === "" ||
      !Number.isInteger(Number(formData.quantity)) ||
      Number(formData.quantity) < 0
    ) {
      setError("Please enter a valid book quantity.");
      return;
    }

    try {
      setLoading(true);

      // Prepare data for backend
      const bookData = {
        name: formData.name.trim(),
        class_id: Number(formData.class_id),
        price: Number(formData.price),
        quantity: Number(formData.quantity),
        image_link: formData.image_link.trim(),
      };

      // API call
      const response = await createBook(bookData);

      // Check API response
      if (response.data?.status === false) {
        throw new Error(
          response.data.message || "Failed to add book."
        );
      }

      // Success
      setMessage("Book added successfully!");

      // Reset form
      setFormData({
        name: "",
        price: "",
        quantity: "",
        class_id: "",
        image_link: "",
      });

    } catch (err) {
      console.error("Book entry error:", err);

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
            <BookOpen size={27} />
          </div>

          <h1 className="text-2xl sm:text-[28px] font-bold text-[#064b38] mb-1">
            Add New Book Entry
          </h1>

          <p className="text-sm sm:text-base text-gray-600">
            Fill in the details below to add a new book to the digital library
          </p>

        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Book Name */}
          <div>

            <label
              htmlFor="bookName"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Book Name
            </label>

            <div className="relative">

              <BookOpen
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="text"
                id="bookName"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter full book title"
                required
                className="w-full h-11 pl-10 pr-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>
          </div>

          {/* Book Price */}
          <div>

            <label
              htmlFor="bookPrice"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Book Price
            </label>

            <div className="flex h-11 border border-gray-300 rounded-lg overflow-hidden focus-within:border-[#086048] focus-within:ring-2 focus-within:ring-[#086048]/10">

              <span className="flex items-center px-3 bg-gray-100 border-r border-gray-300 text-sm sm:text-base whitespace-nowrap">
                ₹ / Rs.
              </span>

              <input
                type="number"
                id="bookPrice"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="Enter book price"
                min="0"
                step="0.01"
                required
                className="w-full min-w-0 px-3 text-sm sm:text-base outline-none"
              />

            </div>
          </div>

          {/* Book Quantity */}
          <div>

            <label
              htmlFor="bookQuantity"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Book Quantity
            </label>

            <div className="relative">

              <Hash
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="number"
                id="bookQuantity"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                placeholder="Enter available stock / quantity"
                min="0"
                step="1"
                required
                className="w-full h-11 pl-10 pr-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>
          </div>

          {/* Book Image URL - Optional */}
          <div>

            <label
              htmlFor="bookImage"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Book Image URL
              <span className="ml-2 text-sm font-normal text-gray-500">
                (Optional)
              </span>
            </label>

            <div className="relative">

              <ImagePlus
                size={19}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                type="url"
                id="bookImage"
                name="image_link"
                value={formData.image_link}
                onChange={handleChange}
                placeholder="Enter image URL (optional)"
                className="w-full h-11 pl-10 pr-3 border border-gray-300 rounded-lg text-sm sm:text-base outline-none focus:border-[#086048] focus:ring-2 focus:ring-[#086048]/10 transition"
              />

            </div>

            <p className="text-xs text-gray-500 mt-1">
              Leave empty if you don't have a book image.
            </p>

          </div>

          {/* Class */}
          <div>

            <label
              htmlFor="bookClass"
              className="block text-base font-semibold text-gray-900 mb-2"
            >
              Class
            </label>

            <div className="relative">

              <GraduationCapIcon />

              <select
                id="bookClass"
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
                "Submit Book Entry"
              )}

            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => window.history.back()}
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

// Class icon
function GraduationCapIcon() {
  return (
    <BookOpen
      size={19}
      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
    />
  );
}

export default BookEntry;