import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import constraintsReducer from "./slices/constraintsSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    constraints: constraintsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
