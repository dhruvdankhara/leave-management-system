import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { ConstraintsType } from "@/types/api";
import { DEFAULT_CONSTRAINTS } from "@/types/constrains";

export interface ConstraintsState {
  data: ConstraintsType;
  isLoaded: boolean;
}

const initialState: ConstraintsState = {
  data: DEFAULT_CONSTRAINTS,
  isLoaded: false,
};

const constraintsSlice = createSlice({
  name: "constraints",
  initialState,
  reducers: {
    setConstraints: (state, action: PayloadAction<ConstraintsType>) => {
      state.data = action.payload;
      state.isLoaded = true;
    },
  },
});

export const { setConstraints } = constraintsSlice.actions;
export default constraintsSlice.reducer;
