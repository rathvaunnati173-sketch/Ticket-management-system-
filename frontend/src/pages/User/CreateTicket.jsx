import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardLayout from "../../components/DashboardLayout";
import { CATEGORY_HIERARCHY, MAIN_CATEGORIES } from "../../constants/ticketCategories";
import { useTicketStore } from "../../store/ticketStore";

const CreateTicket = () => {
  const { createTicket } = useTicketStore();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: "",
    mainCategory: "",
    subCategory: "",
    priority: "Low",
    description: "",
  });

  const subcategories = useMemo(() => {
    if (!formData.mainCategory) return [];
    return CATEGORY_HIERARCHY[formData.mainCategory] || [];
  }, [formData.mainCategory]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      if (name === "mainCategory") {
        return { ...prev, mainCategory: value, subCategory: "" };
      }
      return { ...prev, [name]: value };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: formData.title,
        mainCategory: formData.mainCategory,
        subCategory: formData.subCategory,
        category: formData.subCategory,
        priority: formData.priority,
        description: formData.description,
      };

      const newTicket = await createTicket(payload);
      navigate(`/tickets/${newTicket._id}`);

      setFormData({
        title: "",
        mainCategory: "",
        subCategory: "",
        priority: "Low",
        description: "",
      });
    } catch (err) {
      console.error("Ticket creation failed", err);
    }
  };

  return (
    <DashboardLayout pageTitle={"Create Ticket"}>
      <div className="max-w-2xl mx-auto p-6 bg-white shadow rounded-lg mt-10">
        <h2 className="text-xl font-semibold text-gray-600 mb-1">Create Ticket</h2>
        <p className="text-sm text-gray-600 mb-6">
          Please provide detailed information about your issue so we can assist you better.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm text-gray-600 font-medium mb-1">
              Ticket Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="title"
              placeholder="Brief summary of your issue"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm 
             focus:outline-none 
             focus:ring-2 
             focus:ring-[#4e7c90] 
             focus:border-[#4e7c90]"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="flex gap-4">
            <div className="w-full">
              <label className="block text-gray-600 text-sm font-medium mb-1">
              Category <span className="text-red-500">*</span>
              </label>
              <select
                name="mainCategory"
                value={formData.mainCategory}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm 
             focus:outline-none 
             focus:ring-2 
             focus:ring-[#4e7c90] 
             focus:border-[#4e7c90]"
              >
                <option value="" disabled>
                  Select a category
                </option>
                {MAIN_CATEGORIES.map((mainCategory) => (
                  <option key={mainCategory} value={mainCategory}>
                    {mainCategory}
                  </option>
                ))}
              </select>
              {!formData.mainCategory ? (
                <p className="mt-1 text-xs text-slate-500">
                  Select a category to see its subcategories.
                </p>
              ) : null}
            </div>
          </div>

          {formData.mainCategory ? (
            <div>
              <label className="block text-gray-600 text-sm font-medium mb-1">
                Subcategory <span className="text-red-500">*</span>
              </label>
              <select
                name="subCategory"
                value={formData.subCategory}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm 
             focus:outline-none 
             focus:ring-2 
             focus:ring-[#4e7c90] 
             focus:border-[#4e7c90]"
              >
                <option value="" disabled>
                  Select a subcategory
                </option>
                {subcategories.map((subCategory) => (
                  <option key={subCategory} value={subCategory}>
                    {subCategory}
                  </option>
                ))}
              </select>
              {formData.mainCategory && formData.subCategory ? (
                <p className="mt-1 text-xs text-slate-500">
                  Selected: {formData.mainCategory} / {formData.subCategory}
                </p>
              ) : null}
            </div>
          ) : null}

          <div>
            <label className="block text-gray-600 text-sm font-medium mb-1">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              required
              placeholder="Please provide a detailed description of your issue..."
              rows="5"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm 
             focus:outline-none 
             focus:ring-2 
             focus:ring-[#4e7c90] 
             focus:border-[#4e7c90]"
            ></textarea>
          </div>

          <div className="flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate("/user/tickets")}
              className="px-4 font-semibold py-2 text-sm border rounded-md text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#4e7c90] rounded-md hover:bg-[#3f6677] /90"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreateTicket;
