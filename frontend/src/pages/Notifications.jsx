import { useEffect } from "react";
import { useNotificationStore } from "../store/notificationStore";
import { Link } from "react-router-dom";

const Notifications = () => {
  const {
    notifications,
    unreadCount,
    isLoading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotificationStore();

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const getNotificationIcon = (type) => {
    switch (type) {
      case "ticket_assigned":
        return "📝";
      case "status_changed":
        return "🔄";
      case "proof_uploaded":
        return "📎";
      case "comment_added":
        return "💬";
      case "ticket_resolved":
        return "✅";
      case "ticket_closed":
        return "🔒";
      default:
        return "📢";
    }
  };

  const getNotificationLink = (notification) => {
    const userRole = notification.user?.role;
    
    switch (userRole) {
      case "user":
        return `/tickets/${notification.ticket?._id}`;
      case "engineer":
      case "sp_engineer":
        return `/engineer/tickets/${notification.ticket?._id}`;
      case "boss":
      case "admin":
      case "sp_admin":
      case "sp_manager":
        return `/tickets/${notification.ticket?._id}`;
      default:
        return `/tickets/${notification.ticket?._id}`;
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <div className="flex gap-3">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              Mark all as read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <p>Loading...</p>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No notifications yet</p>
          <p className="text-gray-400 text-sm mt-2">
            You will receive notifications when tickets are updated
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => (
            <div
              key={notification._id}
              className={`border rounded-lg p-4 transition-colors ${
                notification.isRead ? "bg-white" : "bg-blue-50 border-blue-200"
              }`}
            >
              <div className="flex gap-4">
                <div className="text-2xl">{getNotificationIcon(notification.type)}</div>
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold">{notification.title}</h3>
                      <p className="text-gray-600 mt-1">{notification.message}</p>
                      <p className="text-sm text-gray-400 mt-2">
                        {new Date(notification.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {!notification.isRead && (
                        <button
                          onClick={() => markAsRead(notification._id)}
                          className="text-blue-600 hover:text-blue-800 text-sm"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotification(notification._id)}
                        className="text-red-600 hover:text-red-800 text-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  {notification.ticket && (
                    <Link
                      to={getNotificationLink(notification)}
                      className="inline-block mt-3 text-blue-600 hover:underline text-sm"
                    >
                      View Ticket →
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
