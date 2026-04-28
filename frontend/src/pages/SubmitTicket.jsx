import React, { useState } from "react";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { useTicketStore } from "../store/ticketStore";
import { CATEGORY_HIERARCHY, MAIN_CATEGORIES } from "../constants/ticketCategories";

const SubmitTicket = () => {
  const [title, setTitle] = useState("");
  const [mainCategory, setMainCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { createTicket } = useTicketStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !mainCategory || !subCategory || !description) {
      toast.error("Please fill all fields");
      return;
    }

    setLoading(true);
    try {
      await createTicket({
        title,
        mainCategory,
        subCategory,
        category: subCategory,
        description,
      });
      toast.success("Ticket submitted successfully!");
      setTitle("");
      setMainCategory("");
      setSubCategory("");
      setDescription("");
      navigate("/user/tickets");
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to submit ticket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-4">Submit Ticket</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="text" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border p-2 rounded" />
        <select
          value={mainCategory}
          onChange={(e) => {
            setMainCategory(e.target.value);
            setSubCategory("");
          }}
          className="w-full border p-2 rounded"
        >
          <option value="">Select Main Category</option>
          {MAIN_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        {mainCategory ? (
          <select
            value={subCategory}
            onChange={(e) => setSubCategory(e.target.value)}
            className="w-full border p-2 rounded"
          >
            <option value="">Select Subcategory</option>
            {(CATEGORY_HIERARCHY[mainCategory] || []).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        ) : null}
        <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border p-2 rounded"></textarea>
        <button type="submit" disabled={loading} className="bg-blue-600 text-white px-4 py-2 rounded">
          {loading ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>
    </div>
  );
};

export default SubmitTicket;
