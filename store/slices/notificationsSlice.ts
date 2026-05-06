// store/slices/notificationsSlice.ts
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';

interface NotificationItem {
  id: string;
  title: string;
  shortMessage: string;
  detailedMessage: string | null;
  category: string;
  actionType: string;
  priority: string;
  isRead: boolean;
  createdAt: string;
  actionLink: string | null;
  actionLabel: string | null;
  relatedMissionId: string | null;
  relatedUserId: string | null;
  sentByUser?: { fullName: string } | null;
}

interface NotificationsState {
  items: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
}

const initialState: NotificationsState = {
  items: [],
  unreadCount: 0,
  isLoading: false,
};

export const fetchNotifications = createAsyncThunk(
  'notifications/fetch',
  async () => {
    const response = await fetch("/api/super-admin/notifications");
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return result.data;
  }
);

export const markAsRead = createAsyncThunk(
  'notifications/markAsRead',
  async (notificationId: string) => {
    const response = await fetch(`/api/super-admin/notifications/${notificationId}/read`, {
      method: "PATCH",
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return notificationId;
  }
);

export const markAllAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async () => {
    const response = await fetch("/api/super-admin/notifications/read-all", {
      method: "PATCH",
    });
    const result = await response.json();
    if (!result.success) throw new Error(result.error);
    return true;
  }
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    addNotification: (state, action: PayloadAction<NotificationItem>) => {
      state.items = [action.payload, ...state.items].slice(0, 30);
      state.unreadCount = state.items.filter(n => !n.isRead).length;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.items = action.payload;
        state.unreadCount = action.payload.filter((n: NotificationItem) => !n.isRead).length;
        state.isLoading = false;
      })
      .addCase(fetchNotifications.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(markAsRead.fulfilled, (state, action) => {
        const notification = state.items.find(n => n.id === action.payload);
        if (notification) {
          notification.isRead = true;
          state.unreadCount = state.items.filter(n => !n.isRead).length;
        }
      })
      .addCase(markAllAsRead.fulfilled, (state) => {
        state.items.forEach(n => n.isRead = true);
        state.unreadCount = 0;
      });
  },
});

export const { addNotification } = notificationsSlice.actions;
export default notificationsSlice.reducer;