import { useEffect, useMemo, useState } from "react";
import { Star, X } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { useTicketStore } from "../store/ticketStore";

const UserRatingModal = () => {
  const { user } = useAuthStore();
  const { tickets = [], fetchUserTickets, rateEngineer, isLoading } = useTicketStore();
  const [activeTicketId, setActiveTicketId] = useState("");
  const [selectedRating, setSelectedRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [dismissedTicketIds, setDismissedTicketIds] = useState([]);

  const isUserRole = ["user", "client_user"].includes(user?.role);

  useEffect(() => {
    if (!isUserRole) return;
    fetchUserTickets();
  }, [fetchUserTickets, isUserRole]);

  const pendingRatingTickets = useMemo(
    () =>
      tickets.filter((ticket) => {
        const status = String(ticket?.status || "").trim().toLowerCase();
        const existingRating = ticket?.satisfaction?.rating;

        return (
          status === "closed" &&
          ticket?.assignedTo &&
          existingRating == null &&
          !dismissedTicketIds.includes(ticket._id)
        );
      }),
    [dismissedTicketIds, tickets]
  );

  const activeTicket =
    pendingRatingTickets.find((ticket) => ticket._id === activeTicketId) || pendingRatingTickets[0] || null;

  useEffect(() => {
    if (!activeTicket) {
      setActiveTicketId("");
      setSelectedRating(0);
      setHoveredRating(0);
      return;
    }

    setActiveTicketId(activeTicket._id);
  }, [activeTicket]);

  const handleSubmit = async () => {
    if (!activeTicketId || !selectedRating) return;

    await rateEngineer(activeTicketId, selectedRating);
    setSelectedRating(0);
    setHoveredRating(0);
    await fetchUserTickets();
  };

  const handleDismiss = () => {
    if (!activeTicketId) return;
    setDismissedTicketIds((current) => [...current, activeTicketId]);
    setSelectedRating(0);
    setHoveredRating(0);
  };

  if (!isUserRole || !activeTicket) {
    return null;
  }

  return (
    <div className="fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f7f95]">
              Ticket Closed
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">Rate the Engineer</h2>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close rating popup"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-5">
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Ticket Title</p>
            <p className="mt-1 text-base font-semibold text-slate-900">{activeTicket.title || "Untitled ticket"}</p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Engineer Name</p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {activeTicket.assignedTo?.name || "Unassigned"}
            </p>
          </div>

          <div>
            <p className="mb-3 text-sm font-semibold text-slate-700">Star Rating</p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => {
                const shouldHighlight = star <= (hoveredRating || selectedRating);

                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setSelectedRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="rounded-full p-1 transition hover:scale-105"
                    aria-label={`Rate ${star} star`}
                  >
                    <Star
                      className={`h-8 w-8 ${
                        shouldHighlight ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedRating || isLoading}
            className="w-full rounded-xl bg-[#5f7f95] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#4f6d83] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Submitting..." : "Submit Rating"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UserRatingModal;
