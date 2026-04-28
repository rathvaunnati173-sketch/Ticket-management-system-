import Ticket from "../models/ticket.model.js";
import Invoice from "../models/invoice.model.js";
import { resolveMainCategoryForSubcategory } from "../utils/ticketCategories.js";


// ✅ Create a new ticket
export const createTicket = async (req, res) => {
  try {
    console.log("USER:", req.user);
    console.log("BODY:", req.body);

    const { title, category, mainCategory, subCategory, description, priority } = req.body;
    const effectiveSubCategory = subCategory || category;
    const effectiveMainCategory =
      mainCategory || resolveMainCategoryForSubcategory(effectiveSubCategory);

    if (!title || !effectiveSubCategory || !description) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized user" });
    }

    const ticket = await Ticket.create({
      title,
      category: effectiveSubCategory,
      mainCategory: effectiveMainCategory || null,
      subCategory: effectiveSubCategory,
      description,
      priority: priority || "low",   // ✅ default priority
      status: "Open",                // ✅ default status
      user: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Ticket created successfully",
      ticket,
    });

  } catch (error) {
    console.error("CREATE TICKET ERROR:", error);
    res.status(500).json({ success: false, message: "Ticket creation failed" });
  }
};


// ✅ Get user tickets
export const getUserTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find({
      user: req.user._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      tickets,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error fetching tickets",
    });
  }
};


// ✅ Get Single Ticket
export const getSingleTicket = async (req, res) => {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findById(req.params.id)
      .populate("user", "name email")
      .populate("assignedTo", "name email");

    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: "Ticket not found",
      });
    }

    res.status(200).json({
      success: true,
      ticket,
    });

  } catch (error) {
    console.error("GET SINGLE ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch ticket",
    });
  }
};


// ✅ Add comment
export const addComment = async (req, res) => {
  try {
    const { text } = req.body;
    const ticketId = req.params.id;

    if (!req.user)
      return res.status(401).json({ message: "Unauthorized user" });

    if (!text)
      return res.status(400).json({ message: "Comment text is required" });

    const ticket = await Ticket.findById(ticketId);

    if (!ticket)
      return res.status(404).json({ message: "Ticket not found" });

    ticket.comments.push({
      text,
      commentedBy: req.user.name,
      commentedAt: new Date(),
    });

    await ticket.save();

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      ticket,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Failed to add comment" });
  }
};

// ✅ Engineer Start Work
export const startWork = async (req, res) => {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findById(id);

    if (!ticket)
      return res.status(404).json({ message: "Ticket not found" });

    ticket.status = "In Progress";
    await ticket.save();

    res.status(200).json({
      success: true,
      message: "Work started successfully",
      ticket,
    });

  } catch (error) {
    console.error("START WORK ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to start work",
    });
  }
};
// ✅ User Acknowledge Ticket (Accept / Reject)
export const acknowledgeTicket = async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;

    const ticket = await Ticket.findById(id);

    if (!ticket)
      return res.status(404).json({ message: "Ticket not found" });

    if (ticket.user.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" });

    if (ticket.status !== "Closed")
      return res.status(400).json({ message: "Ticket not closed yet" });

    if (action === "accept") {

      ticket.status = "Completed";

      await Invoice.create({
        ticket: ticket._id,
        user: ticket.user,
        amount: 1000,
      });

    } else if (action === "reject") {

      ticket.status = "Reopened";

    } else {
      return res.status(400).json({ message: "Invalid action" });
    }

    await ticket.save();

    res.status(200).json({
      success: true,
      message: `Ticket ${ticket.status}`,
      ticket,
    });

  } catch (error) {
    console.error("ACKNOWLEDGE ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to acknowledge ticket",
    });
  }
};
 // ✅ Admin Close Ticket
export const closeTicket = async (req, res) => {
  try {
    const { id } = req.params;

    const ticket = await Ticket.findById(id);

    if (!ticket)
      return res.status(404).json({ message: "Ticket not found" });

    ticket.status = "Closed";
    await ticket.save();

    res.status(200).json({
      success: true,
      message: "Ticket closed successfully",
      ticket,
    });

  } catch (error) {
    console.error("CLOSE ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to close ticket",
    });
  }
};


// ✅ Delete Ticket
export const deleteTicket = async (req, res) => {
  try {
    const ticketId = req.params.id;

    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized user" });
    }

    const ticket = await Ticket.findOneAndDelete({
      _id: ticketId,
      user: req.user._id,
    });

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    res.status(200).json({
      success: true,
      message: "Ticket deleted successfully",
    });

  } catch (error) {
    console.error("DELETE ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete ticket",
    });
  }
};
