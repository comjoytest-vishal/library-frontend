import api from "./axios";

// GET: Fetch allocated books for students in a particular class
export const getAllocations = (params = {}) => {
    return api.get("/allocations", { params });
};

// POST: Allocate a book to a student
export const createAllocation = (data) => {
    return api.post("/allocations", data);
};

// DELETE: Remove a book allocation
export const deleteAllocation = (data) => {
    return api.delete("/allocations", {
        data: data,
    });
};