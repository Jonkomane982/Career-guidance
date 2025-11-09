import React, { useState, useEffect } from 'react';
import { notificationAPI } from '../../services/api';
import { useApi } from '../../hooks/useApi';
import './NotificationBell.css';

const NotificationBell = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { data: notifications, execute: fetchNotifications } = useApi(
    () => notificationAPI.getNotifications(10, true),
    [],
    false
  );
  const { data: unreadCount } = useApi(notificationAPI.getUnreadCount, 0);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const handleMarkAsRead = async (notificationId) => {
    await notificationAPI.markAsRead(notificationId);
    fetchNotifications();
  };

  const handleMarkAllAsRead = async () => {
    await notificationAPI.markAllAsRead();
    fetchNotifications();
  };

  return (
    <div className="notification-bell">
      <button 
        className="bell-icon" 
        onClick={() => setIsOpen(!isOpen)}
        data-count={unreadCount > 0 ? unreadCount : null}
      >
        🔔
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <h3>Notifications</h3>
            {unreadCount > 0 && (
              <button className="mark-all-btn" onClick={handleMarkAllAsRead}>
                Mark all as read
              </button>
            )}
          </div>

          <div className="notification-list">
            {notifications?.length > 0 ? (
              notifications.map(notification => (
                <div 
                  key={notification.id} 
                  className={`notification-item ${notification.read ? 'read' : 'unread'}`}
                >
                  <div className="notification-content">
                    <strong>{notification.title}</strong>
                    <p>{notification.message}</p>
                    <small>{new Date(notification.createdAt).toLocaleDateString()}</small>
                  </div>
                  {!notification.read && (
                    <button 
                      className="mark-read-btn"
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="no-notifications">
                No new notifications
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;